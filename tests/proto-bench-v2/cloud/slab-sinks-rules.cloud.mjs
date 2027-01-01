// Coin sinks, phases 2, 4 and 5: firestore.rules for signWeeks, ruilVisits, ruilTrades, the Traded Slab on the Market
// and the slab extras on a shared profile, on the emulator. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();

/* The market clock stands on Saturday 5 Dec 2026, 20:00 in Amsterdam (he is in town all weekend since 20 Dec), whatever today is. */
const SAT = Date.UTC(2026, 11, 5, 19), DAY = 86400000;
const WEEK = Math.floor((Math.floor(SAT / DAY) + 3) / 7);
const clockAt = (t) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'market/world'),
  { v: 1, offset: Math.round(t - Date.now()), lastTick: 0, heat: {}, bots: false, cert: 90000 }));

const slab = (id, extra) => ({ id, cardId: 'gym', grade: 10, finish: 'normal', holo: false, cert: 1, at: 1, ...extra });
const player = (extra) => ({ name: 'Gan', coins: 200000, saveVersion: 2, slabs: [slab('a'), slab('b'), slab('c'), slab('d', { cardId: 'arcade' })], ...extra });
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await clockAt(SAT);
  await seed('players/gan', player());
});

describe('signWeeks: paid autographs, five a weekend for everyone', () => {
  const sign = (n, pay, week = WEEK, by = 'gan') => {
    const db = as('gan'), b = writeBatch(db);
    b.set(doc(db, 'players/gan'), player({ coins: 200000 - pay }));
    b.set(doc(db, 'signWeeks/' + week), { n, by });
    return b.commit();
  };
  it('one up per signature, only while paying 100000 or more', async () => {
    await assertFails(sign(1, 99999));
    await assertFails(sign(2, 100000));
    await assertFails(sign(1, 100000, WEEK + 1));
    await assertFails(sign(1, 100000, '0' + WEEK));
    await assertFails(sign(1, 100000, WEEK, 'san'));
    await assertSucceeds(sign(1, 100000));
  });
  it('never past five', async () => {
    await seed('signWeeks/' + WEEK, { n: 4, by: 'san' });
    await assertSucceeds(sign(5, 100000));
    await seed('players/gan', player());
    await assertFails(sign(6, 100000));
  });
  it('not while he is away', async () => {
    await clockAt(SAT - 2 * DAY);
    await assertFails(sign(1, 100000));
  });
});

const REQUEST = { kind: 'finish', label: '2 slabs', count: 2, minGrade: 9, finishes: ['normal'], cards: ['gym'], minValue: 0, prize: 'arcade' };
const SIGNED = { cardId: 'arcade', finish: 'wavey', holo: true, signedBy: 'obby', sign: { x: 0.1, y: 0.2, r: 0.3, at: SAT } };
const GOT = slab('new', { ...SIGNED, ruil: { week: WEEK, at: SAT } });

describe('ruilVisits: written once, by the owner', () => {
  it('never by a player, never changed (more in hostile-rules.cloud.mjs)', async () => {
    const put = (who, week = WEEK) => setDoc(doc(as(who), 'ruilVisits/' + week), { week, requests: [REQUEST] });
    await assertFails(put('gan'));
    await seed('allowlist/boss@test.nl', { admin: false });
    await assertSucceeds(put('boss'));
    await assertFails(setDoc(doc(as('boss'), 'ruilVisits/' + WEEK), { week: WEEK, requests: [{ ...REQUEST, count: 1 }] }));
  });
});

describe('ruilTrades: the slabs were yours, leave your save and are what he asked', () => {
  beforeEach(() => seed('ruilVisits/' + WEEK, { week: WEEK, requests: [REQUEST] }));
  const trade = (give, left, got = GOT, extra = {}) => {
    const db = as('gan'), b = writeBatch(db);
    b.set(doc(db, 'players/gan'), player({ slabs: left.concat(got) }));
    b.set(doc(db, 'ruilTrades/gan_' + WEEK + '_0'), { uid: 'gan', week: WEEK, slot: 0, give, got, at: SAT, ...extra });
    return b.commit();
  };
  const all = player().slabs, [a, b, c, d] = all;
  it('a good trade, once', async () => {
    await assertSucceeds(trade([a, b], [c, d]));
    await seed('players/gan', player());
    await assertFails(trade([a, b], [c, d]));
  });
  it('refuses the wrong number, the wrong card, the same slab twice, a slab you keep or never had', async () => {
    await assertFails(trade([a], [b, c, d]));
    await assertFails(trade([a, d], [b, c]));
    await assertFails(trade([a, a], [b, c, d]));
    await assertFails(trade([a, b], [a, b, c, d]));
    await assertFails(trade([a, slab('ghost')], [b, c, d]));
  });
  it('refuses another prize than the weekend’s, a lower grade, no Wavey or no autograph', async () => {
    await assertFails(trade([a, b], [c, d], { ...GOT, cardId: 'gym' }));
    await assertFails(trade([a, b], [c, d], { ...GOT, grade: 9 }));
    await assertFails(trade([a, b], [c, d], slab('new', SIGNED)));
    await assertFails(trade([a, b], [c, d], { ...GOT, finish: 'normal' }));
    await assertFails(trade([a, b], [c, d], { ...GOT, signedBy: 'player' }));
  });
  it('refuses outside his weekend', async () => {
    await clockAt(SAT + 3 * DAY);
    await assertFails(trade([a, b], [c, d]));
  });
});

describe('weekendHold: what he took comes to the Market a week later, once', () => {
  const [a, b, c, d] = player().slabs, ID = 'gan_' + WEEK + '_0';
  const trade = (hold) => {
    const db = as('gan'), batch = writeBatch(db);
    batch.set(doc(db, 'players/gan'), player({ slabs: [c, d, GOT] }));
    batch.set(doc(db, 'ruilTrades/' + ID), { uid: 'gan', week: WEEK, slot: 0, give: [a, b], got: GOT, at: SAT });
    batch.set(doc(db, 'weekendHold/' + ID), hold);
    return batch.commit();
  };
  const release = (slabs) => {
    const db = as('san'), batch = writeBatch(db);
    slabs.forEach((s, i) => batch.set(doc(db, 'stock/w-' + ID + '-' + i), { ...s, inAt: SAT }));
    batch.delete(doc(db, 'weekendHold/' + ID));
    return batch.commit();
  };
  beforeEach(() => seed('ruilVisits/' + WEEK, { week: WEEK, requests: [REQUEST] }));
  it('is written with the trade, holding exactly what was given, a week long', async () => {
    await assertFails(trade({ from: SAT + 6 * DAY, slabs: [a, b] }));
    await assertFails(trade({ from: SAT + 8 * DAY, slabs: [a, c] }));
    await assertFails(setDoc(doc(as('gan'), 'weekendHold/' + ID), { from: SAT + 8 * DAY, slabs: [a, b] }));
    await assertSucceeds(trade({ from: SAT + 7 * DAY, slabs: [a, b] }));
  });
  it('anyone can shelve it after the week, unchanged, only once', async () => {
    await assertSucceeds(trade({ from: SAT + 7 * DAY, slabs: [a, b] }));
    await assertFails(release([a, b]));
    await clockAt(SAT + 7 * DAY + 60000);
    await assertFails(release([{ ...a, grade: 9 }, b]));
    await assertFails(release([a, { ...b, studio: { case: 'red' } }]));
    await assertFails(release([a, b, c]));
    await assertSucceeds(release([a, b]));
    await assertFails(setDoc(doc(as('san'), 'stock/w-' + ID + '-0'), { ...a, inAt: SAT }));
  });
});

describe('the Market and shared profiles', () => {
  it('a Traded Slab can be listed for players, but never goes on the Market’s own shelf', async () => {
    const list = (s) => setDoc(doc(as('gan'), 'listings/l-' + s.id), { slab: s, seller: 'gan', sellerName: 'Gan', price: 100, at: 1, ends: SAT + DAY, status: 'open' });
    await assertSucceeds(list(GOT));
    await assertFails(setDoc(doc(as('gan'), 'stock/x'), { ...GOT, inAt: SAT }));
    await assertSucceeds(list(slab('a', { studio: { case: 'red' }, signedBy: 'obby', sign: { x: 0.1, y: 0.2, r: -0.3, at: 1 } })));
  });
  it('a showcase slab may carry its extras, within bounds', async () => {
    const show = { cardId: 'gym', grade: 10, finish: 'normal', cert: 1, studio: { case: 'red' },
      signedBy: 'obby', sign: { x: 0.1, y: 0.2, r: -0.3, at: 1 }, ruil: { week: WEEK, at: 1 }, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } };
    const profile = (s) => setDoc(doc(as('gan'), 'benchProfiles/gan'), { name: 'Gan', updatedAt: 1, worth: { total: 1, cards: 0, slabs: 1, coins: 0 },
      owned: 1, total: 2, slabs: 3, wins: 0, losses: 0, games: 0, showcase: [s, s, s] });
    await assertSucceeds(profile(show));
    // all features at once: the fullest profile (3 decorated slabs, No., level, split) must fit the 1000-expression limit
    const full = { ...show, cert: 99999999, no: 99999999, finish: 'wavey', signedBy: 'player', sign: { ...show.sign, name: 'x'.repeat(20), ink: 'gold' } };
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), { name: 'Gan', updatedAt: 2, worth: { total: 1, cards: 0, slabs: 1, coins: 0 },
      owned: 1, total: 2, slabs: 3, wins: 0, losses: 0, games: 0, packsOpened: 9, level: 12, xpSplit: { duelist: 60, trader: 25, collector: 15 }, showcase: [full, full, full] }));
    // and a Vitrine page with three of them; the bounds on the extras are checked there
    const page = (s) => setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/p1'), { slabs: [s, s, s] });
    await assertSucceeds(page(full));
    await assertFails(page({ ...full, studio: { case: 'red', more: 1 } }));
    await assertFails(page({ ...full, sign: { ...show.sign, name: 'x'.repeat(21) } }));
  });
});
