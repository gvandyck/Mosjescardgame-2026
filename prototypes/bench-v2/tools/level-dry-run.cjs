/* Bench v2: dry run of the new level curve and the reward track on a COPY of the live players (22 Dec 2026, chat D).
   Reads players.json from a backup folder (node tools/firestore-backup.cjs backup <folder> --only=players) and changes nothing.
   The folder holds player data: keep it OUTSIDE the repo, never commit the output.

     node tools/level-dry-run.cjs <folder>                      (the curve in sinks-config.js, mats ready = the 9 Place mats)
     node tools/level-dry-run.cjs <folder> --skip=<uid-prefix>,<uid-prefix>   (leave these players out)
     node tools/level-dry-run.cjs <folder> --ready=mat-a,mat-b  (which mats have art; default: the 9 Place mats)
     node tools/level-dry-run.cjs <folder> --curve=72,0.9       (try another curve without editing sinks-config.js)

   Per player: level before (old curve, 100 × level^1.5) and after, and what the track would pay: free boosters, coins,
   Duure packs, playmats given now, playmats waiting for art. Runs the real browser files in a vm (like tests/proto-bench-v2). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const FILES = ['js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js',
  'js/app/level-reward.js', 'js/app/level.js'];
const PLACE = ['mat-daken', 'mat-zandvoort', 'mat-punto-banco', 'mat-natuur', 'mat-keuken', 'mat-youri', 'mat-gym', 'mat-cockpit', 'mat-silverstone'];

const args = process.argv.slice(2);
const folder = args.find((a) => !a.startsWith('--'));
const opt = (name) => { const a = args.find((x) => x.startsWith('--' + name + '=')); return a ? a.slice(name.length + 3) : null; };
if (!folder) { console.error('usage: node tools/level-dry-run.cjs <folder> [--skip=uid,uid] [--ready=mat,mat] [--curve=base,power]'); process.exit(1); }
const skip = new Set((opt('skip') || '').split(',').filter(Boolean));
const ready = new Set(opt('ready') ? opt('ready').split(',') : PLACE);

/* Firestore's typed values → plain JS. */
function plain(v) {
  if (v === undefined || v === null) return v;
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(plain);
  if ('mapValue' in v) { const o = {}; Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = plain(x); }); return o; }
  return undefined;
}
const docs = JSON.parse(fs.readFileSync(path.join(folder, 'players.json'), 'utf8'));
const players = docs.map((d) => {
  const o = {};
  Object.entries(d.fields || {}).forEach(([k, v]) => { o[k] = plain(v); });
  return { uid: d.name.split('/').pop(), doc: o };
});

/* The real files, in a vm, with the parts other chats build stubbed the way they will work. */
const store = {};
const ctx = vm.createContext({ console, Date, Math, JSON, Intl, location: { search: '' }, setTimeout });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
if (opt('curve')) { const [b, p] = opt('curve').split(',').map(Number); ctx.MosjesSinks.level.curve = { base: b, power: p }; }
ctx.MosjesPics = { matReady: (id) => ready.has(id), art: (id) => 'assets/mat-art/' + id + '.webp' };
ctx.MosjesFlexShop = {
  grant(p, id) { p.flex = p.flex || {}; p.flex.own = p.flex.own || {}; if (p.flex.own[id]) return false; p.flex.own[id] = 1; return true; }
};
const L = ctx.MosjesLevelRules;
/* The old curve, to say the level it was at (what the player sees today). */
const oldLevel = (t) => { let level = 1, into = t || 0; const need = (l) => Math.round((100 * Math.pow(l, 1.5)) / 100) * 100; while (into >= need(level)) { into -= need(level); level += 1; } return level; };

const pad = (s, n) => String(s).padEnd(n);
console.log(pad('name', 12) + pad('uid', 8) + pad('lvl now', 8) + pad('lvl new', 8) + pad('XP', 8) + pad('boost', 7) + pad('coins', 9) + pad('duure', 7) + pad('mats now', 10) + 'mats waiting');
const totals = { boost: 0, coins: 0, duure: 0, mats: 0 };
const left = [];
players.forEach(({ uid, doc }) => {
  if ([...skip].some((s) => uid.startsWith(s))) { left.push(uid.slice(0, 6) + " (skipped)"); return; }
  const p = Object.assign({ coins: 0, packs: {}, slabs: [], copies: {}, collection: {}, stats: {} }, doc);
  const before = { coins: p.coins || 0, obby: (p.packs || {})['obby-crew'] || 0, duure: (p.packs || {}).duure || 0 };
  const xp = doc.xp || null;
  const now = xp ? oldLevel(xp.total) : 1;
  const beforeMats = new Set(Object.keys(((p.flex || {}).own) || {}));
  /* The real settle (what a login does): starts the XP of an old save if needed, then pays what is due. */
  ctx.MosjesLevel.settle(p);
  const after = L.progress((p.xp || { total: 0 }).total).level;
  const boost = (p.packs['obby-crew'] || 0) - before.obby, coins = (p.coins || 0) - before.coins, duure = (p.packs.duure || 0) - before.duure;
  const mats = Object.keys((p.flex && p.flex.own) || {}).filter((id) => !beforeMats.has(id)).length;
  const due = ctx.MosjesLevelReward.due(p).mats.filter((m) => !m.ready).map((m) => m.mat.replace('mat-', ''));
  totals.boost += boost; totals.coins += coins; totals.duure += duure; totals.mats += mats;
  console.log(pad(doc.name || '-', 12) + pad(uid.slice(0, 6), 8) + pad(now, 8) + pad(after, 8) + pad(xp ? xp.total : 0, 8) + pad(boost, 7) +
    pad(coins, 9) + pad(duure, 7) + pad(mats, 10) + (due.join(', ') || '-'));
});
console.log('totals over these players: boosters ' + totals.boost + ', coins ' + totals.coins + ', Duure packs ' + totals.duure + ', playmats ' + totals.mats);
if (left.length) console.log('left out: ' + left.join(', '));
