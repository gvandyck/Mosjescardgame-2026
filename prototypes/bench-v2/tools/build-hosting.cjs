// Bench v2: build the folder Firebase Hosting serves (FIREBASE-PLAN.md F6).
// Run from the repo root:  node prototypes/bench-v2/tools/build-hosting.cjs
// Output: prototypes/bench-v2/dist/ with the repo layout kept (dist/prototypes/bench-v2/ + dist/assets/...),
// so every '../../assets/...' path in the game works unchanged. Only the assets the game names are copied
// (found by scanning its js/css/data/html for "assets/<file>"). The site root redirects to the game (firebase.json).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), BENCH = path.join(ROOT, 'prototypes/bench-v2'), DIST = path.join(BENCH, 'dist');
const SKIP = new Set(['dist', 'tools', 'firebase.json', '.firebaserc', 'firestore.rules', 'firebase-debug.log', '.firebase']);

fs.rmSync(DIST, { recursive: true, force: true });
function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else fs.copyFileSync(a, b);
  }
}
copyDir(BENCH, path.join(DIST, 'prototypes/bench-v2'));

/* Every assets/... file the game names. */
const RE = /assets\/[A-Za-z0-9 _.\/()'!-]+?\.(?:png|jpe?g|webp|svg|woff2|gif)/gi;
const found = new Set();
(function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name) && e.name !== 'img') scan(p); continue; }
    if (!/\.(js|css|json|html)$/.test(e.name)) continue;
    const text = fs.readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');   // a path named only in a comment isn't used
    for (const m of text.match(RE) || []) found.add(m);
  }
})(BENCH);
let bytes = 0, missing = [];
for (const rel of [...found].sort()) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { missing.push(rel); continue; }
  fs.mkdirSync(path.dirname(path.join(DIST, rel)), { recursive: true });
  fs.copyFileSync(src, path.join(DIST, rel));
  bytes += fs.statSync(src).size;
}
/* The site root forwards to the game (keeps the repo layout, so the game's own address stays /prototypes/bench-v2/).
   It carries the game page's own app-icon tags, so a bookmark of the root address gets the icon too. */
const ICONS = (fs.readFileSync(path.join(BENCH, 'index.html'), 'utf8')
  .match(/<(?:link rel="(?:icon|apple-touch-icon|manifest)"|meta name="apple-mobile-web-app-title")[^>]*>/g) || [])
  .join('').replace(/href="/g, 'href="prototypes/bench-v2/');
fs.writeFileSync(path.join(DIST, 'index.html'), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex">' +
  '<meta http-equiv="refresh" content="0; url=prototypes/bench-v2/"><title>MOSJES</title>' + ICONS + '<a href="prototypes/bench-v2/">MOSJES Bench</a>');
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

/* Fresh code on every visit (Gandalf, 5 Dec 2026: his phone kept week-old menu code, so pages looked different).
   eightytwenty.nl sent js/css with "keep 7 days": the .htaccess makes the browser check first (Firebase does this in
   firebase.json), and a build stamp on every script/style in index.html gets phones past copies they already hold. */
fs.writeFileSync(path.join(DIST, '.htaccess'), '<IfModule mod_headers.c>\n' +
  '  <FilesMatch "\\.(html|js|mjs|css|json|webmanifest)$">\n    Header set Cache-Control "no-cache"\n  </FilesMatch>\n</IfModule>\n' +
  '<IfModule mod_mime.c>\n  AddType application/manifest+json .webmanifest\n</IfModule>\n');
/* The game's version, in the page and in version.json: an open game compares the two and offers a reload
   (js/app/new-version.js). Made from what is in the build, not from the clock: a push that changes nothing asks nobody. */
const hash = require('crypto').createHash('sha1');
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else hash.update(path.relative(DIST, p).split(path.sep).join('/')).update(fs.readFileSync(p));
  }
})(DIST);
const VERSION = hash.digest('hex').slice(0, 12);
fs.writeFileSync(path.join(DIST, 'prototypes/bench-v2/version.json'), JSON.stringify({ v: VERSION }));
const STAMP = Date.now().toString(36), PAGE = path.join(DIST, 'prototypes/bench-v2/index.html');
const stamped = fs.readFileSync(PAGE, 'utf8').replace(/((?:src|href)="(?!https?:|\/\/)[^"?#]+\.(?:js|css))"/g, '$1?v=' + STAMP + '"');
fs.writeFileSync(PAGE, stamped.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="build" content="' + VERSION + '">'));
console.log('Bench hosting build: ' + found.size + ' assets (' + (bytes / 1048576).toFixed(1) + ' MB) → ' + path.relative(ROOT, DIST));
if (missing.length) { console.error('MISSING: ' + missing.join(', ')); process.exit(1); }
