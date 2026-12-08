// Bench v2 "Track": the whole push sender against the Firestore emulator, with a stand-in for the browsers' push service
// that unlocks each message as the phone would. Run: npm run test:bench-cloud
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

const require = createRequire(import.meta.url);
const { open } = require('../../../prototypes/bench-v2/tools/push/firestore.cjs');
const { run, game } = require('../../../prototypes/bench-v2/tools/push/send.cjs');
const PROJECT = 'demo-mosjes-push';
const vapid = crypto.createECDH('prime256v1'); vapid.generateKeys();
const privateKey = vapid.getPrivateKey().toString('base64url');
const phone = crypto.createECDH('prime256v1'); phone.generateKeys();
const auth = crypto.randomBytes(16);
const sub = (end) => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/' + end, keys: { p256dh: phone.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } });

/* What the device reads (RFC 8291, the receiving side). */
function unlock(body) {
  const salt = body.subarray(0, 16), theirs = body.subarray(21, 21 + body[20]), data = body.subarray(21 + body[20]);
  const hkdf = (s, ikm, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, s, info, n));
  const ikm = hkdf(auth, phone.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), phone.getPublicKey(), theirs]), 32);
  const d = crypto.createDecipheriv('aes-128-gcm', hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12));
  d.setAuthTag(data.subarray(data.length - 16));
  const plain = Buffer.concat([d.update(data.subarray(0, data.length - 16)), d.final()]);
  return JSON.parse(plain.subarray(0, plain.lastIndexOf(2)).toString());
}

let db;
const posts = [], logs = [];
const post = async (url, o) => {
  const to = url.split('/').pop();
  if (to === 'dead') return { status: 410 };
  posts.push({ to, ...unlock(o.body) });
  return { status: 201 };
};
const go = (now) => { posts.length = 0; return run({ db, privateKey, post, now, log: (t) => logs.push(t) }); };
const got = (to) => posts.filter((p) => p.to === to).map((p) => p.card + ' | ' + p.title.replace(/^.* is /, '')).sort();
const clear = () => fetch('http://127.0.0.1:8080/emulator/v1/projects/' + PROJECT + '/databases/(default)/documents', { method: 'DELETE' });

const g = game();
const MIN = 60000;
const T = g.MosjesRuil.hours(Date.UTC(2026, 11, 9, 12)).opensAt - 15 * MIN;   // 15 minutes before the trader's first visit
const WEEK = g.MosjesRuil.hours(T).week;
const PRIZE = g.MosjesRuil.visit(WEEK).requests[0].prize;
const [SHELF, LISTED, DEAL, LOOSE, OFFER, HANDED, QUICK] = g.MOSJES_DECK.cards.map((c) => c.id).filter((id) => id !== PRIZE);
const track = (ids) => ({ cards: Object.fromEntries(ids.map((id) => [id, { slabs: true, loose: true, off: [] }])), mine: [] });
const ALL = [SHELF, LISTED, DEAL, LOOSE, OFFER, HANDED, QUICK, PRIZE];

beforeAll(async () => {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
  db = await open({ project_id: PROJECT });
});
beforeEach(clear);

describe('the push sender', () => {
  it('every place a card turns up gives exactly one message; your own sale gives none', async () => {
    await db.set('market/world', { offset: 0, dealIds: ['d1'] });
    await db.set('benchTracks/ann', track(ALL));
    await db.set('benchPush/ann', { subs: { a: sub('ann'), b: sub('dead'), c: { ...sub('x'), endpoint: 'https://evil.example/x' } } });
    await db.set('benchTracks/bob', track(ALL));
    await db.set('benchPush/bob', { subs: { a: sub('bob') } });
    await db.set('stock/old', { cardId: SHELF, grade: 9, finish: 'holo', inAt: T });
    await go(T);
    // The first run only takes note, and says "alerts are on" to each device that is still there.
    expect(posts.map((p) => p.to + ' ' + p.title).sort()).toEqual(['ann Card alerts are on', 'bob Card alerts are on']);
    expect(Object.keys((await db.get('benchPush/ann')).subs).sort()).toEqual(['a', 'c']);
    expect((await db.get('site/push')).key).toBeTruthy();

    // 18:07 on his day. Something new in every place; Daggoe Van Obby is in town and nobody has opened the game yet.
    const now = T + 22 * MIN, ends = T + 30 * 24 * 3600000;
    await db.set('stock/n1', { cardId: SHELF, grade: 10, finish: 'normal', inAt: now });                         // the shelf
    await db.set('listings/l1', { status: 'open', seller: 'cat', at: now, ends, slab: { cardId: LISTED, grade: 8 } });   // a friend's listing
    await db.set('weeklyDeals/d1', { cardId: DEAL, grade: 9, finish: 'holo', ends, soldTo: null });              // a Daily Deal
    await db.set('loose/' + LOOSE + '_normal', { cardId: LOOSE, finish: 'normal', list: [{ uid: 'u1' }] });      // a loose card
    await db.set('marketPlayers/ann', { offers: { week: g.MosjesMarketTime.cycleKey(now, 'day'), made: true,     // Ann's own Trade offer
      list: [{ id: 't1', ends, get: { cardId: OFFER, grade: 9, finish: 'holo' } }] } });
    await db.set('stock/w-bob_' + (WEEK - 1) + '_0-0', { cardId: HANDED, grade: 9, finish: 'holo', inAt: now }); // Bob handed this one to Daggoe
    await db.set('stock/q1', { cardId: QUICK, grade: 9, finish: 'normal', inAt: now });                          // Bob sold this one
    await db.set('sales/Qq1', { seller: 'bob' });
    await go(now);
    const sale = (id) => id + ' | for sale';
    expect(got('ann')).toEqual([sale(SHELF), sale(LISTED), sale(DEAL), sale(LOOSE), sale(HANDED), sale(QUICK),
      OFFER + ' | in your Trade offers', PRIZE + ' | at Daggoe Van Obby'].sort());
    expect(got('bob')).toEqual([sale(SHELF), sale(LISTED), sale(DEAL), sale(LOOSE), PRIZE + ' | at Daggoe Van Obby'].sort());
    expect(posts.find((p) => p.card === PRIZE).body).toBe('Slab 10 Wavey');

    // The same things are still there: nothing is said twice, also hours later.
    await go(now + 15 * MIN);
    expect(posts).toEqual([]);
    await go(now + 5 * 3600000);
    expect(posts).toEqual([]);
    expect(logs.join(' ')).not.toMatch(new RegExp(['ann', 'bob', SHELF, PRIZE, 'fcm'].join('|')));   // public logs: counts only
  });

  it('takes the trader’s prize from what the game wrote down, and skips offers already looked at', async () => {
    await db.set('market/world', { offset: 0, dealIds: [] });
    await db.set('benchTracks/ann', track(ALL));
    await db.set('benchPush/ann', { subs: { a: sub('ann') } });
    await go(T);
    const now = T + 22 * MIN;
    await db.set('ruilVisits/' + WEEK, { week: WEEK, requests: [{ prize: SHELF }] });
    await db.set('marketPlayers/ann', { seen: { t1: 1 }, offers: { week: g.MosjesMarketTime.cycleKey(now, 'day'), made: true,
      list: [{ id: 't1', ends: now + 3600000, get: { cardId: OFFER, grade: 9, finish: 'holo' } }, { id: 't2', ends: now + 3600000, done: true, get: { cardId: DEAL, grade: 9 } }] } });
    await go(now);
    expect(got('ann')).toEqual([SHELF + ' | at Daggoe Van Obby']);
  });
});
