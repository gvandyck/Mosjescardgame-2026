// The short address eightytwenty.nl/MCG (Gandalf, 16 Dec 2026): the build's copy for it is whole, says clearly what is missing,
// and nothing of it goes online while the switch is off. Plan: docs/proto-bench-v2/SHORT-URL-PLAN.md.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { serve } from './cloud/short-url-server.mjs';

const require = createRequire(import.meta.url), HOSTING = '../../prototypes/bench-v2/tools/hosting/';
const checkFlat = require(HOSTING + 'check-flat.cjs'), makeFlat = require(HOSTING + 'make-flat.cjs'), shortUrl = require(HOSTING + 'short-url.cjs');
const out = mkdtempSync(path.join(tmpdir(), 'bench-short-'));
const put = (dir: string, file: string, text = 'x') => { const p = path.join(dir, file); mkdirSync(path.dirname(p), { recursive: true }); writeFileSync(p, text); };

beforeAll(() => { execFileSync('node', ['prototypes/bench-v2/tools/build-hosting.cjs'], { env: { ...process.env, BENCH_OUT: out } }); }, 60000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

describe('the copy for /MCG/', () => {
  it('has the game at the top with its pictures, and nothing points out of it', () => {
    const game = path.join(out, 'dist-short/game');
    for (const f of ['index.html', '.htaccess', 'sw.js', 'manifest.webmanifest', 'version.json', 'assets/fonts/Sora-Variable.woff2']) expect(existsSync(path.join(game, f)), f).toBe(true);
    expect(checkFlat(game)).toEqual([]);
    expect(readFileSync(path.join(game, 'js/ui/util.js'), 'utf8')).toContain("UI.ART_BASE = '';");
  });
  it('has another version than the old address, so an open old tab offers Reload after the switch', () => {
    const v = (f: string) => JSON.parse(readFileSync(path.join(out, f), 'utf8')).v;
    expect(v('dist-short/game/version.json')).not.toBe(v('dist/prototypes/bench-v2/version.json'));
  });
});

describe('the build stops when the copy is not whole', () => {
  const build = (files: Record<string, string>) => {
    const d = mkdtempSync(path.join(out, 'case-')), dist = path.join(d, 'dist');
    put(dist, 'robots.txt'); put(dist, 'assets/there.png'); put(dist, 'assets/Big Name.png');
    put(dist, 'prototypes/bench-v2/index.html', '<script src="js/a.js"></script>'); put(dist, 'prototypes/bench-v2/js/a.js', "const ok = '../../' + c.art;");
    for (const [f, text] of Object.entries(files)) put(dist, 'prototypes/bench-v2/' + f, text);
    return () => makeFlat(dist, path.join(d, 'flat'));
  };
  it('lets the ways the game writes a picture through', () => {
    expect(build({ 'js/b.js': "a('../../assets/there.png'); b(\"assets/Big Name.png\"); // ../../../ in a comment", 'css/c.css': 'a{background:url("../../../assets/there.png")}',
      'data/deck.json': '{"art":"assets/there.png"}' })).not.toThrow();
  });
  it.each([
    ['a picture that is not there', { 'data/deck.json': '{\n"art":"assets/new/gone.jpg"}' }, /data\/deck\.json:2 names a file that is not there: assets\/new\/gone\.jpg/],
    ['a name with other capitals (the server minds, Windows does not)', { 'js/b.js': "x('assets/There.png')" }, /not there: assets\/There\.png/],
    ['a name the asset search can not read', { 'js/b.js': "x('assets/café & co.png')" }, /not there: assets\/café & co\.png/],
    ['a ../../ it does not know', { 'js/b.js': '\nx(`../../${dir}/a.png`)' }, /js\/b\.js:2 still has \.\.\/\.\.\//],
    ['a stylesheet that climbs out', { 'css/c.css': 'a{background:url(../../other/a.png)}' }, /css\/c\.css:1 points outside \/MCG\/: \.\.\/\.\.\/other\/a\.png/],
    ['a script the page asks for', { 'index.html': '<script src="js/gone.js"></script>' }, /not there: js\/gone\.js/]
  ])('%s', (_name, files, message) => { expect(build(files as unknown as Record<string, string>)).toThrow(message); });
});

describe('the switches', () => {
  it('the old folder gets the forward exactly when forwardOld is on', () => {
    expect(/RewriteRule/.test(readFileSync(path.join(out, 'dist/.htaccess'), 'utf8'))).toBe(shortUrl().forwardOld);
  });
  it('only take true or false, and never forward to a game that is not there', () => {
    expect(() => shortUrl({ release: 'false', forwardOld: false })).toThrow(/release must be/);
    expect(() => shortUrl({ release: false, forwardOld: true })).toThrow(/can not forward/);
    expect(shortUrl({ release: true, forwardOld: true })).toEqual({ release: true, forwardOld: true });
  });
  it('every upload for the short address in the deploy waits for "release"', () => {
    const all = readFileSync('.github/workflows/deploy-bench.yml', 'utf8').split(/\n {6}- /).filter((s) => s.includes('dist-short'));
    const steps = all.filter((s) => !s.startsWith('name: Sync to FTP'));
    expect(steps).toHaveLength(3);   // /MCG/, /mcg/, /Mcg/ (the /mcg-test/ rehearsal is no longer uploaded, 22 Dec 2026)
    for (const s of steps) expect(s).toContain("if: steps.short.outputs.release == 'true'");
    // The old folder (22 Dec 2026): only its forward files once forwardOld is on, the whole game before.
    const old = all.find((s) => s.startsWith('name: Sync to FTP'));
    expect(old).toContain("steps.short.outputs.forwardOld == 'true' && 'prototypes/bench-v2/dist-short/old/' || 'prototypes/bench-v2/dist/'");
  });
});

it('the look at the saves before the backup reads every page and gives only counts and times', async () => {
  const { look } = require('../../prototypes/bench-v2/tools/saves-quiet.cjs');
  const pages = [{ documents: [{ name: 'secret', updateTime: '2026-12-16T10:00:00Z', fields: { rev: {} } }], nextPageToken: 'b' }, { documents: [{ updateTime: '2026-12-16T11:00:00Z' }] }];
  const asked: unknown[] = [];
  const api = { get: async (_: string, o: { queryParams: Record<string, unknown> }) => { asked.push(o.queryParams.pageToken); return { body: pages[asked.length - 1] }; } };
  expect(await look(api)).toEqual({ players: 2, unstamped: 1, newest: ['2026-12-16T11:00:00Z', '2026-12-16T10:00:00Z'] });
  expect(asked).toEqual([undefined, 'b']);
});

describe('the forwards', () => {
  let site: Awaited<ReturnType<typeof serve>>;
  beforeAll(async () => { site = await serve(out, 0); });
  afterAll(() => site.close());
  const end = async (p: string) => { const r = await fetch('http://127.0.0.1:' + site.port + p); return [r.status, r.url.replace(/^http:\/\/[^/]+/, '')]; };
  const OLD = '/Mosjescardgame/prototypes/bench-v2/';

  it('/MCG in any spelling, and what comes behind it', async () => {
    for (const p of ['/MCG', '/MCG/', '/mcg', '/mcg/', '/Mcg', '/MCG/index.html', '/mcg/index.html']) expect(await end(p + '?play=abc'), p).toEqual([200, '/MCG/?play=abc']);
  });
  it('the old address is untouched before the switch, and forwards everything after it', async () => {
    site.forward = false;
    expect(await end(OLD + '?play=abc')).toEqual([200, OLD + '?play=abc']);
    site.forward = true;
    for (const p of ['/Mosjescardgame', '/Mosjescardgame/', '/Mosjescardgame/index.html', OLD, OLD.slice(0, -1), OLD + 'index.html']) expect(await end(p + '?play=abc'), p).toEqual([200, '/MCG/?play=abc']);
    expect(await end(OLD + 'version.json?t=1')).toEqual([200, '/MCG/version.json?t=1']);
    expect(await end('/Mosjescardgame/assets/fonts/Sora-Variable.woff2')).toEqual([200, '/MCG/assets/fonts/Sora-Variable.woff2']);
    expect(await end(OLD + 'sw.js')).toEqual([200, OLD + 'sw.js']);
    expect(await end('/mcg-test/prototypes/bench-v2/?play=abc')).toEqual([200, '/MCG/?play=abc']);
  });
});
