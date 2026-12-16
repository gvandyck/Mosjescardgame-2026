// Stands in for eightytwenty.nl in the short-address specs: serves the built folders under their online names and follows the
// .htaccess files the build wrote (only what those use: RewriteCond on THE_REQUEST, RewriteRule with - or a 302).
// The real server (LiteSpeed) is checked with prototypes/bench-v2/tools/check-short-url.cjs.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const htaccess = createRequire(import.meta.url)('../../../prototypes/bench-v2/tools/hosting/htaccess.cjs');

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', mp3: 'audio/mpeg' };

/* → '-' (serve it), a new address, or null (no rule fits). */
function follow(htaccess, rel, request) {
  let cond = true;
  for (const line of htaccess.split('\n').map((l) => l.trim())) {
    const c = /^RewriteCond %\{THE_REQUEST\} (\S+)$/.exec(line), r = /^RewriteRule (\S+) (\S+) \[(R=302,)?L\]$/.exec(line);
    if (/^Rewrite(Cond|Rule)/.test(line) && !c && !r) throw new Error('This stand-in does not know: ' + line);
    if (c) cond = new RegExp(c[1]).test(request);
    if (!r) continue;
    const m = cond && new RegExp(r[1]).exec(rel);
    cond = true;
    if (m) return r[2] === '-' ? '-' : r[2].replace(/\$(\d)/g, (_, n) => encodeURI(m[n] || ''));
  }
  return null;
}

/* out: the folder the build wrote to. site.forward = true: the old address has the forward (release B). */
export function serve(out, port) {
  const site = { forward: false, missing: [] };
  const short = (d) => join(out, 'dist-short', d);
  const root = (name) => ({ MCG: [short('game')], mcg: [short('other-case')], Mcg: [short('other-case')], 'mcg-test': [short('rehearsal')],
    Mosjescardgame: [join(out, 'dist')] })[name];
  /* The old address as it was before the move, or with its forward, whatever the switch in short-url.json says now. */
  const rulesOf = (name, dir) => (name === 'Mosjescardgame' ? (site.forward ? htaccess.oldForward() : htaccess.old()) : readFileSync(join(dir, '.htaccess'), 'utf8'));
  const server = createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), [, name, rel] = /^\/([^/]*)(?:\/(.*))?$/.exec(decodeURIComponent(u.pathname));
    const go = (code, to) => { res.writeHead(code, { Location: to + u.search, 'Cache-Control': 'no-store' }); res.end(); };
    const none = () => { site.missing.push(req.url); res.writeHead(404); res.end(); };
    const dirs = root(name);
    if (!dirs) return none();
    if (rel === undefined) return go(301, '/' + name + '/');
    const to = follow(rulesOf(name, dirs[0]), rel, req.method + ' ' + req.url + ' HTTP/1.1');
    if (to && to !== '-') return go(302, to);
    let file = join(dirs[0], rel);
    if (existsSync(file) && statSync(file).isDirectory()) {
      if (rel && !rel.endsWith('/')) return go(301, '/' + name + '/' + rel + '/');
      file = join(file, 'index.html');
    }
    if (!existsSync(file)) return none();
    res.writeHead(200, { 'Content-Type': TYPES[file.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : readFileSync(file));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(Object.assign(site, { port: server.address().port, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) }))));
}
