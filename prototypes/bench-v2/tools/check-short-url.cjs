// Look at the real addresses before and after a release of the short address (docs/proto-bench-v2/SHORT-URL-PLAN.md).
// Only opens pages: no sign-in, nothing is changed.
//   node tools/check-short-url.cjs before     today: /MCG is free, the old address serves the game
//   node tools/check-short-url.cjs release    after release A: /MCG serves the game, the old address still does too
//   node tools/check-short-url.cjs switched   after release B: the old address forwards
// "release" and "switched" compare with the build in dist-short/game: run tools/build-hosting.cjs on the released commit first.
'use strict';
const fs = require('fs'), path = require('path');
const filesIn = require('./hosting/files-in.cjs');
const stage = process.argv[2], SITE = (process.env.SITE || 'https://eightytwenty.nl').replace(/\/$/, ''), OLD = '/Mosjescardgame/prototypes/bench-v2/';
const FLAT = path.join(__dirname, '../dist-short/game');
let bad = 0;
const say = (ok, what, got) => { if (!ok) bad += 1; console.log((ok ? 'ok    ' : 'WRONG ') + what + (ok ? '' : '   got: ' + got)); };
/* Where an address ends, its status and whether it went through a permanent forward on our own paths. */
async function open(url) { const r = await fetch(url, { cache: 'no-store' }); await r.arrayBuffer(); return { status: r.status, url: r.url, cache: r.headers.get('cache-control') || '' }; }
async function ends(from, to) {
  const r = await open(from);
  say(r.status === 200 && r.url === to, from + ' → ' + to, r.status + ' ' + r.url);
}
async function hop(from, to) {
  const r = await fetch(from, { redirect: 'manual' }), at = r.headers.get('location');
  const cache = r.headers.get('cache-control') || '';
  say(r.status === 302 && !!at && new URL(at, from).href === to && /no-store/.test(cache), from + ' is a 302, not kept, to ' + to, r.status + ' ' + at + ' [' + cache + ']');
}

async function game() {
  const hosts = process.env.SITE ? [SITE] : [SITE, 'http://eightytwenty.nl', 'https://www.eightytwenty.nl'];
  for (const h of hosts) for (const p of ['/MCG', '/MCG/', '/mcg', '/mcg/', '/Mcg', '/MCG/index.html']) await ends(h + p + '?play=test', h.replace('http://eighty', 'https://eighty') + '/MCG/?play=test');
  const here = JSON.parse(fs.readFileSync(path.join(FLAT, 'version.json'), 'utf8')).v;
  const there = await (await fetch(SITE + '/MCG/version.json', { cache: 'no-store' })).text();
  say(there.includes(here), 'the game at /MCG/ is this build (' + here + ')', there.slice(0, 80));
  const files = filesIn(FLAT).filter((f) => path.basename(f) !== '.htaccess'), wrong = [];
  for (let i = 0; i < files.length; i += 12) await Promise.all(files.slice(i, i + 12).map(async (f) => {
    const r = await fetch(SITE + '/MCG/' + encodeURI(f) + '?check', { method: 'HEAD', redirect: 'manual' });
    const fresh = !/\.(html|js|css|json|webmanifest)$/.test(f) || /no-cache/.test(r.headers.get('cache-control') || '');
    if (f !== 'index.html' && (r.status !== 200 || !fresh)) wrong.push(f + ' ' + r.status + (fresh ? '' : ' (kept by browsers)'));
  }));
  say(!wrong.length, 'all ' + files.length + ' files are there', wrong.slice(0, 10).join(', '));
}

(async () => {
  if (!['before', 'release', 'switched'].includes(stage)) throw new Error('Use: before | release | switched');
  if (!process.env.SITE) say((await open(SITE + '/')).status === 200, 'the eightytwenty.nl home page opens');
  if (stage === 'before') {
    for (const p of ['/MCG/', '/mcg/', '/Mcg/', '/mcg-test/']) { const r = await open(SITE + p); say(r.status === 404, p + ' is free', r.status + ' ' + r.url); }
  } else await game();
  if (stage === 'release') await hop(SITE + '/mcg-test/prototypes/bench-v2/?play=test', SITE + '/MCG/?play=test');
  const rel = ['', 'index.html', 'version.json', 'js/app/save.js'];
  if (stage !== 'switched') for (const f of rel) await ends(SITE + OLD + f + '?play=test', SITE + OLD + f + '?play=test');
  else {
    for (const f of rel) await hop(SITE + OLD + f + '?play=test', SITE + '/MCG/' + f.replace('index.html', '') + '?play=test');
    await hop(SITE + '/Mosjescardgame/?play=test', SITE + '/MCG/?play=test');
    await hop(SITE + '/Mosjescardgame/assets/fonts/Sora-Variable.woff2', SITE + '/MCG/assets/fonts/Sora-Variable.woff2');
  }
  console.log(bad ? bad + ' thing(s) wrong.' : 'All good.');
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e.message || e); process.exitCode = 1; });
