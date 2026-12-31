// Bench v2 supply, numbered toppers and traders: firestore.rules for benchSupply/{uid}, toppers/{cardId_finish}, market/world.npcs
// and the traders' shelf slabs (7 Dec 2026), on the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDocs, collection, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('benchSupply: how many of each card you hold', () => {
  const counts = { counts: { 'gym|normal': 3 }, updatedAt: 1 };
  it('everyone signed in reads; you write only your own, and only counts', async () => {
    await assertSucceeds(setDoc(doc(as('san'), 'benchSupply/san'), counts));
    await assertSucceeds(getDocs(collection(as('gan'), 'benchSupply')));
    await assertFails(getDocs(collection(nobody(), 'benchSupply')));
    await assertFails(setDoc(doc(as('gan'), 'benchSupply/san'), counts));
    await assertFails(setDoc(doc(as('gan'), 'benchSupply/gan'), { ...counts, coins: 5 }));
    await assertFails(setDoc(doc(as('gan'), 'benchSupply/gan'), { counts: 5, updatedAt: 1 }));
  });
});

describe('toppers: numbers are only ever added, with no limit', () => {
  const top = (finish, list) => ({ finish, list });
  it('Wavey (stored under its first name, so old numbers stay taken): one at a time, the earlier ones stay', async () => {
    const ref = (u) => doc(as(u), 'toppers/gym_vissa');
    await assertSucceeds(setDoc(ref('gan'), top('vissa', ['a'])));
    await assertSucceeds(setDoc(ref('san'), top('vissa', ['a', 'b'])));
    await assertFails(setDoc(ref('san'), top('vissa', ['b'])));
    await assertFails(setDoc(doc(as('san'), 'toppers/gym_wavey'), top('wavey', ['b'])));   // no second list for the same card
    await assertFails(deleteDoc(ref('san')));
  });
  it('Confetti: past three, appended one at a time', async () => {
    const ref = (u) => doc(as(u), 'toppers/gym_confetti');
    await assertFails(setDoc(ref('gan'), top('confetti', ['a', 'b'])));
    await assertSucceeds(setDoc(ref('gan'), top('confetti', ['a'])));
    await assertFails(setDoc(ref('san'), top('confetti', ['x', 'b'])));
    await assertSucceeds(setDoc(ref('san'), top('confetti', ['a', 'b'])));
    await assertSucceeds(setDoc(ref('gan'), top('confetti', ['a', 'b', 'c'])));
    await assertSucceeds(setDoc(ref('gan'), top('confetti', ['a', 'b', 'c', 'd'])));
    await assertFails(setDoc(ref('gan'), top('confetti', ['a', 'b', 'c', 'd', 'x'.repeat(61)])));
    await assertFails(setDoc(ref('gan'), { finish: 'confetti', ids: ['a', 'b', 'c', 'd', 'e'] }));   // a tab from the limit
  });
  it('Dubbel zien: its own list, one at a time', async () => {
    const ref = (u) => doc(as(u), 'toppers/kan-het_dubbel');
    await assertSucceeds(setDoc(ref('gan'), top('dubbel', ['a'])));
    await assertSucceeds(setDoc(ref('san'), top('dubbel', ['a', 'b'])));
    await assertFails(setDoc(ref('san'), top('dubbel', ['b'])));
    await assertFails(setDoc(doc(as('gan'), 'toppers/kan-het_vissa'), top('dubbel', ['a'])));
  });
  it('Trippy, Grinna and Elite have numbers too (31 Dec)', async () => {
    for (const f of ['woozy', 'grinna', 'coderegen']) await assertSucceeds(setDoc(doc(as('gan'), 'toppers/elites_' + f), top(f, ['a'])));
  });
  it('the finish must match the name of the list; signed out nothing', async () => {
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_vissa'), top('confetti', ['a'])));
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_holo'), top('normal', ['a'])));
    await assertFails(setDoc(doc(nobody(), 'toppers/gym_vissa'), top('vissa', ['a'])));
  });
});

describe('traders: their wallets, their shelf slabs and their buys', () => {
  const BAS = 'bot:npc-bas';
  const world = (coins) => ({ v: 1, offset: 0, lastTick: 1, heat: {}, bots: false, cert: 90000, npcs: { day: '2026-12-07', coins: { [BAS]: coins }, packed: {} } });
  const listing = (price) => ({ slab: { id: 's1', cardId: 'gym', grade: 9 }, seller: 'san', sellerName: 'Sander', price, at: 1, ends: 9e12, status: 'open' });
  const seed = (coins, price) => env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'market/world'), world(coins));
    await setDoc(doc(c.firestore(), 'listings/l1'), listing(price));
  });
  /* What js/market/npcs-fire.js writes in one go. */
  const buy = (db, price, left, buyer = BAS) => {
    const b = writeBatch(db);
    b.update(doc(db, 'listings/l1'), { status: 'sold', buyer, buyerName: 'Trader Bas', soldAt: 2 });
    b.set(doc(db, 'sales/Ll1'), { t: 2, kind: 'listing', cardId: 'gym', grade: 9, finish: 'normal', price, buyer, seller: 'san', ref: 'l1' });
    b.set(doc(db, 'market/world'), world(left));
    return b.commit();
  };
  it('a trader never buys a listing (7 Dec: without a server the rules cannot tell a real one from a faked one)', async () => {
    await seed(500, 300);
    await assertFails(buy(as('san'), 300, 200));
    await assertFails(buy(as('gan'), 300, 200));
  });
  it('a shelf slab needs its sale, or is a booster of a trader: one per trader per day', async () => {
    await seed(500, 300);
    const day = Math.floor((Date.now() + 3600e3) / 86400000), id = 'n-' + BAS + '-' + day;
    const slab = { cardId: 'gym', grade: 9, finish: 'normal', owner: BAS, ownerName: 'Trader Bas', markup: 1, pday: day };
    const pull = (stockId, x) => { const db = as('gan'), b = writeBatch(db); b.set(doc(db, 'stock/' + stockId), x); b.set(doc(db, 'market/npcPacks'), { days: { [BAS]: x.pday } }); return b.commit(); };
    await assertFails(setDoc(doc(as('gan'), 'stock/a'), slab));
    await assertFails(pull(id, { ...slab, markup: 0.01 }));
    await assertFails(pull(id, { ...slab, finish: 'vissa' }));   // an old tab
    await assertSucceeds(pull(id, { ...slab, finish: 'wavey' }));
    await assertFails(pull(id + '-b', slab));
  });
});
