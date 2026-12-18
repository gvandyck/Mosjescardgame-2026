// Bench v2 shared Slab Market: firestore.rules for the market collections (3 Dec 2026, friends' honour), on the emulator.
// A money move is one atomic write (the game uses runTransaction; a batch is checked the same way, with getAfter).
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const player = (o = {}) => ({ name: 'P', createdAt: 1, lastSeen: 1, coins: 1000, collection: {}, copies: {}, seen: {}, packs: {},
  slabs: [], stats: { games: 0, wins: 0, losses: 0 }, daily: {}, saveVersion: 2, ...o });
const slab = { id: 's1', cardId: 'gandoe', grade: 9.5, finish: 'normal', scores: { centering: 10 }, cert: 90001, at: 1 };
const world = (o = {}) => ({ v: 1, offset: 0, lastTick: 1, heat: {}, dayKey: '2026-12-03', dayOpen: {}, lastSample: 1, dealsWeek: '2026-11-30',
  dealIds: [], trending: null, trendPlan: null, bots: false, cert: 90000, ...o });
const as = (uid, email) => env.authenticatedContext(uid, { email: email || uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, 'allowlist/gandalf@test.nl'), { admin: true });
    await setDoc(doc(db, 'players/sel'), player({ name: 'Seller', slabs: [{ ...slab, listing: 'L1' }] }));
    await setDoc(doc(db, 'players/buy'), player({ name: 'Buyer' }));
    await setDoc(doc(db, 'players/two'), player({ name: 'Two' }));
    await setDoc(doc(db, 'market/world'), world());
    await setDoc(doc(db, 'listings/L1'), { slab, seller: 'sel', sellerName: 'Seller', price: 300, at: 1, ends: 9e15, status: 'open' });
    await setDoc(doc(db, 'weeklyDeals/d1'), { cardId: 'gandoe', grade: 9, finish: 'holo', price: 200, at: 1, ends: 9e15, soldTo: null, week: '2026-11-30' });
    await setDoc(doc(db, 'stock/k1'), { cardId: 'gandoe', grade: 8, finish: 'normal', cert: 90002, at: 1, inAt: 1 });
  });
});

/* The buyer's move on a listing: listing sold to me + sale row 'L' + id + my coins − price. */
function buyListing(db, uid, o = {}) {
  const b = writeBatch(db);
  b.update(doc(db, 'listings/L1'), { status: 'sold', buyer: o.buyer || uid, buyerName: 'B', soldAt: 2 });
  if (!o.noSale) b.set(doc(db, 'sales/LL1'), { t: 2, kind: 'listing', cardId: 'gandoe', grade: 9.5, finish: 'normal', price: 300, buyer: uid, seller: 'sel', ref: 'L1' });
  b.update(doc(db, 'players/' + uid), { coins: 1000 - (o.pay == null ? 300 : o.pay), slabs: [slab] });
  return b.commit();
}

describe('Slab Market rules: reading', () => {
  it('signed in: the shared world, listings, deals, stock and sales', async () => {
    const db = as('two');
    for (const p of ['market/world', 'listings/L1', 'weeklyDeals/d1', 'stock/k1']) await assertSucceeds(getDoc(doc(db, p)));
  });
  it('signed out: nothing', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'market/world')));
  });
});

describe('Slab Market rules: the world and the shared clock', () => {
  it('anyone signed in plays the jobs out (Heat, lastTick)', async () => {
    await assertSucceeds(updateDoc(doc(as('two'), 'market/world'), { heat: { gandoe: 1.02 }, lastTick: 5 }));
  });
  it('only the admin moves the shared clock or switches the bots', async () => {
    await assertFails(updateDoc(doc(as('two'), 'market/world'), { offset: 3600000 }));
    await assertFails(updateDoc(doc(as('two'), 'market/world'), { bots: true }));
    await assertSucceeds(updateDoc(doc(as('gandalf', 'gandalf@test.nl'), 'market/world'), { offset: 3600000, bots: true }));
  });
  it('unknown fields are refused', async () => {
    await assertFails(updateDoc(doc(as('two'), 'market/world'), { coins: 5 }));
  });
  it('an unverified email is never the admin', async () => {
    const db = env.authenticatedContext('fake', { email: 'gandalf@test.nl', email_verified: false }).firestore();
    await assertFails(updateDoc(doc(db, 'market/world'), { offset: 5 }));
  });
  it('config: only the admin', async () => {
    await assertFails(setDoc(doc(as('two'), 'config/market'), { quickSellShare: 1 }));
    await assertSucceeds(setDoc(doc(as('gandalf', 'gandalf@test.nl'), 'config/market'), { quickSellShare: 0.9 }));
  });
});

describe('Slab Market rules: player listings', () => {
  it('a friend buys it in one move: sold to them, a sale row, exactly the price paid', async () => {
    await assertSucceeds(buyListing(as('buy'), 'buy'));
  });
  it('without the sale row: refused', async () => {
    await assertFails(buyListing(as('buy'), 'buy', { noSale: true }));
  });
  it('paying less than the price: refused', async () => {
    await assertFails(buyListing(as('buy'), 'buy', { pay: 1 }));
  });
  it('marking it sold to someone else: refused', async () => {
    await assertFails(buyListing(as('buy'), 'buy', { buyer: 'two' }));
  });
  it('the seller can not buy their own listing', async () => {
    await assertFails(buyListing(as('sel'), 'sel'));
  });
  it('someone was faster: the second buyer is refused', async () => {
    await assertSucceeds(buyListing(as('buy'), 'buy'));
    const db = as('two'), b = writeBatch(db);
    b.update(doc(db, 'listings/L1'), { status: 'sold', buyer: 'two', buyerName: 'T', soldAt: 3 });
    b.update(doc(db, 'players/two'), { coins: 700 });
    await assertFails(b.commit());
  });
  it('only the seller lists, cancels; never for someone else', async () => {
    await assertFails(setDoc(doc(as('two'), 'listings/x'), { slab, seller: 'sel', sellerName: 'S', price: 100, at: 1, ends: 2, status: 'open' }));
    await assertSucceeds(setDoc(doc(as('two'), 'listings/x'), { slab, seller: 'two', sellerName: 'T', price: 100, at: 1, ends: 2, status: 'open' }));
    await assertFails(setDoc(doc(as('two'), 'listings/y'), { slab, seller: 'two', sellerName: 'T', price: 0, at: 1, ends: 2, status: 'open' }));
    await assertFails(setDoc(doc(as('two'), 'listings/u'), { slab, seller: 'two', sellerName: 'T', price: -5, at: 1, status: 'open' }));
    await assertSucceeds(setDoc(doc(as('two'), 'listings/t'), { slab, seller: 'two', sellerName: 'T', price: 1, at: 1, status: 'open' }));   // 18 Dec: 1 is the lowest
    // 18 Dec: no end time any more (up until cancelled); an end time, if sent, is still a number
    await assertSucceeds(setDoc(doc(as('two'), 'listings/z'), { slab, seller: 'two', sellerName: 'T', price: 100, at: 1, status: 'open' }));
    await assertFails(setDoc(doc(as('two'), 'listings/w'), { slab, seller: 'two', sellerName: 'T', price: 100, at: 1, ends: 'never', status: 'open' }));
    await assertFails(setDoc(doc(as('two'), 'listings/v'), { slab, seller: 'two', sellerName: 'T', price: 100, at: 1, status: 'open', days: 3 }));
    await assertFails(deleteDoc(doc(as('buy'), 'listings/L1')));
    await assertSucceeds(deleteDoc(doc(as('sel'), 'listings/L1')));
  });
  it('the seller collects exactly the price, once', async () => {
    await assertSucceeds(buyListing(as('buy'), 'buy'));
    const db = as('sel');
    const greedy = writeBatch(db);
    greedy.update(doc(db, 'listings/L1'), { paid: true });
    greedy.update(doc(db, 'players/sel'), { coins: 1000 + 3000, slabs: [] });
    await assertFails(greedy.commit());
    const fair = writeBatch(db);
    fair.update(doc(db, 'listings/L1'), { paid: true });
    fair.update(doc(db, 'players/sel'), { coins: 1300, slabs: [] });
    await assertSucceeds(fair.commit());
    await assertFails(deleteDoc(doc(db, 'listings/L1')));   // sold: stays as a record
  });
});

describe('Slab Market rules: Weekly Deals and the Market’s slabs', () => {
  function buyDeal(db, uid, pay) {
    const b = writeBatch(db);
    b.update(doc(db, 'weeklyDeals/d1'), { soldTo: uid, soldName: 'X' });
    b.set(doc(db, 'sales/Dd1'), { t: 2, kind: 'deal', cardId: 'gandoe', grade: 9, finish: 'holo', price: 200, buyer: uid, seller: 'market', ref: 'd1' });
    b.update(doc(db, 'players/' + uid), { coins: 1000 - pay });
    return b.commit();
  }
  it('first come: the deal goes to the first buyer for exactly its price', async () => {
    await assertFails(buyDeal(as('buy'), 'buy', 0));
    await assertSucceeds(buyDeal(as('buy'), 'buy', 200));
    await assertFails(buyDeal(as('two'), 'two', 200));
  });
  it('a Market slab leaves only with its sale row and coins paid', async () => {
    const db = as('buy');
    await assertFails(deleteDoc(doc(db, 'stock/k1')));
    const b = writeBatch(db);
    b.delete(doc(db, 'stock/k1'));
    b.set(doc(db, 'sales/Sk1'), { t: 2, kind: 'market', cardId: 'gandoe', grade: 8, finish: 'normal', price: 400, buyer: 'buy', seller: 'market', ref: 'k1' });
    b.update(doc(db, 'players/buy'), { coins: 600 });
    await assertSucceeds(b.commit());
  });
  it('a quick sell adds a Market slab only with its sale row', async () => {
    const db = as('buy');
    await assertFails(setDoc(doc(db, 'stock/k2'), { cardId: 'gandoe', grade: 8, finish: 'normal' }));
    const b = writeBatch(db);
    b.set(doc(db, 'stock/k2'), { cardId: 'gandoe', grade: 8, finish: 'normal' });
    b.set(doc(db, 'sales/Qk2'), { t: 2, kind: 'quick', cardId: 'gandoe', grade: 8, finish: 'normal', price: 300, seller: 'buy', buyer: 'market', ref: 'k2' });
    b.update(doc(db, 'players/buy'), { coins: 1300 });
    await assertSucceeds(b.commit());
  });
  // 7 Dec: the old sale row stayed behind for good, so anyone could put that slab (or any other, under its id) back for free.
  const shelfSlab = { cardId: 'gandoe', grade: 10, finish: 'confetti' };
  const sale = (kind, ref, o) => ({ t: 2, kind, cardId: 'gandoe', grade: 8, finish: 'normal', price: 300, seller: 'sel', buyer: 'market', ref, ...o });
  it('a quick sell counts once: its old sale row cannot put a slab back on the shelf', async () => {
    await seed((db) => setDoc(doc(db, 'sales/Qk2'), sale('quick', 'k2')));
    await assertFails(setDoc(doc(as('two'), 'stock/k2'), shelfSlab));
    await assertFails(setDoc(doc(as('sel'), 'stock/k2'), shelfSlab));
  });
  it('an id that was bought from the shelf is used up, new quick sale or not', async () => {
    await seed((db) => setDoc(doc(db, 'sales/Sk3'), sale('market', 'k3', { seller: 'market', buyer: 'two' })));
    const db = as('buy'), b = writeBatch(db);
    b.set(doc(db, 'stock/k3'), shelfSlab);
    b.set(doc(db, 'sales/Qk3'), sale('quick', 'k3', { seller: 'buy' }));
    await assertFails(b.commit());
  });
});

describe('Slab Market rules: Weekly Deals are made only by the Monday catch-up', () => {
  const deal = { cardId: 'gandoe', grade: 10, finish: 'confetti', price: 1, at: 1, ends: 9e15, soldTo: null, week: 'w' };
  it('a deal alone (a cheap Confetti 10 out of nowhere): refused', async () => {
    await assertFails(setDoc(doc(as('two'), 'weeklyDeals/fake'), deal));
  });
  it('with the world listing it as this week’s deal, in the same write: allowed', async () => {
    const db = as('two'), b = writeBatch(db);
    b.set(doc(db, 'weeklyDeals/d9'), deal);
    b.update(doc(db, 'market/world'), { dealIds: ['d9'], dealsWeek: 'w' });
    await assertSucceeds(b.commit());
  });
});

describe('Slab Market rules: records', () => {
  it('sales: only your own, with the right id, never changed', async () => {
    const db = as('buy');
    await assertFails(setDoc(doc(db, 'sales/Qx'), { t: 1, kind: 'quick', cardId: 'g', grade: 8, price: 5, seller: 'two', buyer: 'market', ref: 'x' }));
    await assertFails(setDoc(doc(db, 'sales/wrong'), { t: 1, kind: 'quick', cardId: 'g', grade: 8, price: 5, seller: 'buy', buyer: 'market', ref: 'x' }));
    await assertSucceeds(setDoc(doc(db, 'sales/Qx'), { t: 1, kind: 'quick', cardId: 'g', grade: 8, price: 5, seller: 'buy', buyer: 'market', ref: 'x' }));
    await assertFails(updateDoc(doc(db, 'sales/Qx'), { price: 9999 }));
  });
  it('coin ledger: only your own rows', async () => {
    await assertSucceeds(setDoc(doc(as('buy'), 'coinLedger/a'), { playerId: 'buy', delta: -5, reason: 'x', refId: null, t: 1 }));
    await assertFails(setDoc(doc(as('buy'), 'coinLedger/b'), { playerId: 'two', delta: 5, reason: 'x', refId: null, t: 1 }));
    await assertFails(getDoc(doc(as('two'), 'coinLedger/a')));
  });
  it('marketPlayers: only your own corner', async () => {
    await assertSucceeds(setDoc(doc(as('buy'), 'marketPlayers/buy'), { seen: { d1: 1 } }));
    await assertFails(getDoc(doc(as('two'), 'marketPlayers/buy')));
    await assertFails(setDoc(doc(as('two'), 'marketPlayers/buy'), { seen: {} }));
  });
});

describe('Slab Market rules: an older version cannot swap the Daily Deals back', () => {
  const plan = (week) => ({ trendPlan: { week, times: [] }, dealIds: ['d' + week] });
  const w = () => doc(as('two'), 'market/world');
  beforeEach(() => seed((db) => setDoc(doc(db, 'market/world'), world(plan('2026-12-07#5')))));
  it('deals of an older mix are refused', async () => {
    await assertFails(updateDoc(w(), plan('2026-12-07#4')));
    await assertFails(updateDoc(w(), plan('2026-12-08#4')));
    await assertFails(updateDoc(w(), plan('2026-11-30')));
  });
  it('the next day and a newer mix go through, and so does a move that leaves the deals alone', async () => {
    await assertSucceeds(updateDoc(w(), { heat: { gandoe: 1.02 } }));
    await assertSucceeds(updateDoc(w(), plan('2026-12-08#5')));
    await assertSucceeds(updateDoc(w(), plan('2026-12-08#10')));
    // A number above the current mix never locks the others out (hostile-rules.cloud.mjs); below the current one does.
    await assertSucceeds(updateDoc(w(), plan('2026-12-08#9')));
    await assertFails(updateDoc(w(), plan('2026-12-08#4')));
  });
  it('the admin can still reset the market', async () => {
    await assertSucceeds(setDoc(doc(as('gandalf', 'gandalf@test.nl'), 'market/world'), world()));
  });
});
