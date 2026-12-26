// Bench v2: build the folder Firebase Hosting serves (FIREBASE-PLAN.md F6).
// Run from the repo root:  node prototypes/bench-v2/tools/build-hosting.cjs
// Output: prototypes/bench-v2/dist/ with the repo layout kept (dist/prototypes/bench-v2/ + dist/assets/...),
// so every '../../assets/...' path in the game works unchanged. Only the assets the game names are copied
// (found by scanning its js/css/data/html for "assets/<file>"). The site root redirects to the game (firebase.json).
// Also: prototypes/bench-v2/dist-short/, the folders for the short address eightytwenty.nl/MCG (docs/proto-bench-v2/SHORT-URL-PLAN.md).
// They are always built and checked, but only uploaded once tools/hosting/short-url.json says so. BENCH_OUT=<folder> builds elsewhere.
// And prototypes/bench-v2/dist-domain/site/, the copy for mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md): always built, uploaded
// once tools/hosting/domain.json says "release": true; with "move": true the /MCG/ copy hands players over to it.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), BENCH = path.join(ROOT, 'prototypes/bench-v2'), OUT = process.env.BENCH_OUT ? path.resolve(process.env.BENCH_OUT) : BENCH;
const DIST = path.join(OUT, 'dist'), SHORT = path.join(OUT, 'dist-short'), DOMAIN = path.join(OUT, 'dist-domain');
const makeFlat = require('./hosting/make-flat.cjs'), htaccess = require('./hosting/htaccess.cjs'), stampVersion = require('./hosting/stamp-version.cjs');
const makeDomain = require('./hosting/make-domain.cjs'), domain = require('./hosting/domain.cjs')();
const { forwardOld } = require('./hosting/short-url.cjs')();
const SKIP = new Set(['dist', 'dist-short', 'dist-domain', 'tools', 'firebase.json', '.firebaserc', 'firestore.rules', 'firebase-debug.log', '.firebase']);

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
const RE = /assets\/[A-Za-z0-9 _.\/()'!-]+?\.(?:png|jpe?g|webp|avif|svg|woff2|gif)/gi;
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
/* What changed, for the owner's Changelist (js/app/me-admin.js), from the git history. Before the version stamp. */
fs.writeFileSync(path.join(DIST, 'prototypes/bench-v2/changelist.json'), JSON.stringify(require('./changelist/make.cjs')(ROOT)));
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
  '<meta http-equiv="refresh" content="0; url=prototypes/bench-v2/"><title>Mosjes Card Game</title>' + ICONS + '<a href="prototypes/bench-v2/">Mosjes Card Game</a>');
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

if (missing.length) { console.error('MISSING: ' + missing.join(', ')); process.exit(1); }

/* Fresh code on every visit (Gandalf, 5 Dec 2026: his phone kept week-old menu code, so pages looked different).
   eightytwenty.nl sent js/css with "keep 7 days": the .htaccess makes the browser check first (Firebase does this in
   firebase.json), and the build stamp (hosting/stamp-version.cjs) gets phones past copies they already hold. */
fs.writeFileSync(path.join(DIST, '.htaccess'), forwardOld ? htaccess.oldForward() : htaccess.old());

/* The short address. Folder names here differ from the ones online: Windows sees MCG, mcg and Mcg as one folder. */
fs.rmSync(SHORT, { recursive: true, force: true });
try { makeFlat(DIST, path.join(SHORT, 'game')); } catch (e) { console.error(e.message); process.exit(1); }
for (const [dir, text] of [['other-case', htaccess.otherCase()], ['rehearsal', htaccess.oldForward()]]) {
  fs.mkdirSync(path.join(SHORT, dir), { recursive: true });
  fs.writeFileSync(path.join(SHORT, dir, '.htaccess'), text);
}
/* The old folder once it forwards (Gandalf, 22 Dec 2026: free the space): only the files its .htaccess still serves itself.
   Every other address there goes on to /MCG/, so the 74 MB game copy is never read. The deploy uploads this instead of dist/. */
if (forwardOld) {
  const OLD = path.join(SHORT, 'old');
  fs.mkdirSync(path.join(OLD, 'prototypes/bench-v2'), { recursive: true });
  for (const f of ['.htaccess', 'index.html', 'robots.txt']) fs.copyFileSync(path.join(DIST, f), path.join(OLD, f));
  fs.copyFileSync(path.join(BENCH, 'sw.js'), path.join(OLD, 'prototypes/bench-v2/sw.js'));   // the one file not forwarded
}
/* mosjes.nl: made from the /MCG/ copy before that one gets its hand-over script. */
fs.rmSync(DOMAIN, { recursive: true, force: true });
makeDomain.site(path.join(SHORT, 'game'), path.join(DOMAIN, 'site'));
if (domain.move) makeDomain.handOver(path.join(SHORT, 'game'), domain);
stampVersion(DIST, path.join(DIST, 'prototypes/bench-v2'));
stampVersion(path.join(DOMAIN, 'site'), path.join(DOMAIN, 'site'));
stampVersion(path.join(SHORT, 'game'), path.join(SHORT, 'game'));
/* With "move" on, /MCG/ gets only the hand-over (dist-short/mcg/, 22 Dec 2026); the deploy uploads it instead of the game. */
if (domain.move) makeDomain.handOverOnly(path.join(SHORT, 'game'), path.join(SHORT, 'mcg'), domain);
console.log('Bench hosting build: ' + found.size + ' assets (' + (bytes / 1048576).toFixed(1) + ' MB) → ' + path.relative(ROOT, DIST));
