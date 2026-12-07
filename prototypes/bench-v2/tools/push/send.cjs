// "Track" a card: send the phone messages (Gandalf, 7 Dec 2026). Run by a scheduled GitHub job about every 15 minutes
// (.github/workflows/track-push.yml on main, which checks out bench-live). Needs two secrets:
//   FIREBASE_SERVICE_ACCOUNT (the whole key file) and VAPID_PRIVATE_KEY. Set up with tools/setup-push.cjs.
// THE REPO IS PUBLIC, so are these logs: print counts and error codes only. Never a name, id, card list or address.
// It reads as little as it can (free plan): only what was put up since last time, and loose cards somebody tracks.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const Push = require('./webpush.cjs');
const { open } = require('./firestore.cjs');
const { plan } = require('./plan.cjs');

const SUBJECT = 'https://eightytwenty.nl/Mosjescardgame/';
const HOUR = 3600000;

/* The game's own matching rule and names, straight from its files. */
function game() {
  const ctx = vm.createContext({ console });
  ctx.window = ctx;
  ['js/deck.js', 'js/app/recall.js', 'js/app/copies.js', 'js/market/track-match.js']
    .forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), ctx, { filename: f }));
  return ctx;
}

const plainJson = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

async function run({ db, privateKey, post, now, log }) {
  const g = game(), Match = g.MosjesTrackMatch, cards = new Map(g.MOSJES_DECK.cards.map((c) => [c.id, c]));
  /* The game reads the public half here; without it there is no "Notify my phone". */
  const pub = Push.publicKey(privateKey);
  if (((await db.get('site/push')) || {}).key !== pub) await db.set('site/push', { key: pub });
  if (((await db.get('site/status')) || {}).shut === true) return log('The game is closed: nothing sent.');

  const world = (await db.get('market/world')) || {};
  const marketNow = now + (world.offset || 0);
  const saved = await db.get('pushState/main');
  /* After a long gap, only take note again: a pile of old news helps nobody. */
  const state = saved && now - saved.at < 6 * HOUR ? plainJson(saved.state) : null;

  const players = [];
  for (const p of await db.list('benchPush')) {
    const subs = Object.entries(p.subs || {}).filter(([, s]) => s && s.keys && Push.trusted(s.endpoint));
    if (!subs.length) continue;
    const doc = await db.get('benchTracks/' + p.id);
    if (doc && doc.cards && Object.keys(doc.cards).length) players.push({ uid: p.id, doc, subs });
  }
  const save = (next) => db.set('pushState/main', { at: now, last: marketNow, state: JSON.stringify(next) });
  if (!players.length) { await save({ seen: {}, cards: [], sent: {} }); return log('Nobody to tell.'); }

  const since = Math.max(marketNow - 24 * HOUR, (saved && state ? saved.last : marketNow) - HOUR);
  const watched = Array.from(new Set([].concat(...players.map((p) => Object.keys(p.doc.cards))))).filter((id) => cards.has(id));
  const real = (list) => list.filter((x) => !g.MosjesRecall.about(x));
  const stock = real(await db.where('stock', 'inAt', 'GREATER_THAN', since));
  const listings = real(await db.where('listings', 'at', 'GREATER_THAN', since));
  const deals = real((await Promise.all((world.dealIds || []).map((id) => db.get('weeklyDeals/' + id)))).filter(Boolean));
  const loose = [];
  for (let i = 0; i < watched.length; i += 30) loose.push(...await db.where('loose', 'cardId', 'IN', watched.slice(i, i + 30)));
  /* Who put a slab on the shelf (never tell somebody about their own sale): only needed for new, tracked ones. */
  const by = {};
  for (const s of stock) {
    if (!state || state.seen['s:' + s.id] || watched.indexOf(s.cardId) < 0) continue;
    const sale = await db.get('sales/Q' + s.id);
    if (sale) by[s.id] = sale.seller;
  }

  const items = Match.items({ stock, listings, deals, loose: real(loose), soldBy: (id) => by[id] }, marketNow);
  const out = plan({ items, state, players, watched, now, match: Match,
    day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(now),
    cardName: (id) => { const c = cards.get(id); return c ? c.name + (c.epithet ? ' · ' + c.epithet : '') : id; },
    finishName: (f) => g.MosjesCopies.NAMES[f] || f });
  await save(out.state);   // first: a crash after this loses a message, it never sends one twice

  let sent = 0, failed = 0, gone = 0;
  for (const p of players) {
    const mine = out.messages.filter((m) => m.uid === p.uid);
    for (const [key, sub] of p.subs) {
      for (const m of mine) {
        let status = 0;
        try { status = await Push.send(sub, JSON.stringify({ title: m.title, body: m.body, card: m.cardId }), privateKey, SUBJECT, post); } catch (e) { status = 0; }
        if (status >= 200 && status < 300) { sent += 1; continue; }
        if (status === 404 || status === 410) { gone += 1; await db.remove('benchPush/' + p.uid, ['subs.`' + key.replace(/[`\\]/g, '') + '`']); break; }
        failed += 1;
      }
    }
  }
  log('Done. Sent ' + sent + ', failed ' + failed + ', old addresses removed ' + gone + '.');
}

async function main() {
  const key = process.env.FIREBASE_SERVICE_ACCOUNT, privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  if (!key || !privateKey) return console.log('Not set up yet: a secret is missing.');
  const account = plainJson(key);   // never let a parse error print a piece of the key
  if (!account || !account.private_key) throw Object.assign(new Error('bad key'), { code: 'service-account-unreadable' });
  await run({ db: await open(account), privateKey, now: Date.now(), log: (t) => console.log(t) });
}

if (require.main === module) {
  main().catch((e) => { console.log('Failed: ' + (e && (e.code || e.name))); process.exit(1); });
}
module.exports = { run };
