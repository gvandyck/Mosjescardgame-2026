// Bench v2: firestore.rules for the 2-minute buy undo (7 Dec 2026). Only the buyer, only their own buy, within 2 minutes of
// the server's clock, with exactly the price coming back, and only together with giving the thing back. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, deleteField, Timestamp } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const player = (o = {}) => ({ name: 'P', createdAt: 1, lastSeen: 1, coins: 1000, collection: {}, copies: {}, seen: {}, packs: {},
  slabs: [], stats: { games: 0, wins: 0, losses: 0 }, daily: {}, saveVersion: 2, ...o });
const slab = { cardId: 'gandoe', grade: 8, finish: 'normal', cert: 90002, at: 1 };
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const ago = (min) => Timestamp.fromMillis(Date.now() - min * 60000);
/* A trader's slab as it stood on the shelf: a Market buy's sale row carries this copy. */
const SHELF = { ...slab, id: null, inAt: 1, owner: 'bot:npc-fleur', ownerName: 'Fleur', markup: 1.2, rival: 'bot:npc-sem', rivalName: 'Sem', takeAt: 9e12 };
const row = (kind, ref, price, o = {}) => ({ t: 2, kind, cardId: 'gandoe', grade: 8, finish: 'normal', price, buyer: 'buy', seller: 'market', ref, undoFrom: ago(0.5), ...o });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, 'players/buy'), player({ coins: 600 }));
    await setDoc(doc(db, 'players/two'), player({ coins: 600 }));
    await setDoc(doc(db, 'players/sel'), player());
    await setDoc(doc(db, 'sales/Sk1'), row('market', 'k1', 400, { shelf: SHELF }));
    await setDoc(doc(db, 'stock/k9'), SHELF);
    await setDoc(doc(db, 'sales/Dd1'), row('deal', 'd1', 200));
    await setDoc(doc(db, 'weeklyDeals/d1'), { cardId: 'gandoe', grade: 8, finish: 'normal', price: 200, at: 1, ends: 9e15, soldTo: 'buy', soldName: 'B' });
    await setDoc(doc(db, 'sales/LL1'), row('listing', 'L1', 300, { seller: 'sel' }));
    await setDoc(doc(db, 'listings/L1'), { slab, seller: 'sel', sellerName: 'S', price: 300, at: 1, ends: 9e15, status: 'sold', buyer: 'buy', buyerName: 'B', soldAt: 2 });
  });
});

const GIVE = {
  market: (b, db) => b.set(doc(db, 'stock/k1'), SHELF),
  deal: (b, db) => b.update(doc(db, 'weeklyDeals/d1'), { soldTo: null, soldName: null }),
  listing: (b, db) => b.update(doc(db, 'listings/L1'), { status: 'open', buyer: deleteField(), buyerName: deleteField(), soldAt: deleteField() })
};
const SID = { market: 'Sk1', deal: 'Dd1', listing: 'LL1' }, PRICE = { market: 400, deal: 200, listing: 300 };
function undo(kind, uid = 'buy', o = {}) {
  const db = as(uid), b = writeBatch(db);
  if (!o.keepSale) b.delete(doc(db, 'sales/' + SID[kind]));
  if (!o.keepThing) GIVE[kind](b, db);
  b.update(doc(db, 'players/' + uid), { coins: 600 + (o.refund == null ? PRICE[kind] : o.refund) });
  return b.commit();
}
const age = (kind, min) => seed((db) => updateDoc(doc(db, 'sales/' + SID[kind]), { undoFrom: ago(min) }));

for (const kind of ['market', 'deal', 'listing']) {
  describe('undo a ' + kind + ' buy', () => {
    it('the buyer, within 2 minutes, full price back, the thing given back: allowed', async () => { await assertSucceeds(undo(kind)); });
    it('after 2 minutes: refused', async () => { await age(kind, 3); await assertFails(undo(kind)); });
    it('more than the price back: refused', async () => { await assertFails(undo(kind, 'buy', { refund: PRICE[kind] + 1 })); });
    it('somebody else: refused', async () => { await assertFails(undo(kind, 'two')); });
    it('money back without giving the thing back: refused', async () => { await assertFails(undo(kind, 'buy', { keepThing: true })); });
    it('giving it back without removing the sale: refused', async () => { await assertFails(undo(kind, 'buy', { keepSale: true })); });
    it('a buy from before this version (no server time): refused', async () => {
      await seed((db) => updateDoc(doc(db, 'sales/' + SID[kind]), { undoFrom: deleteField() }));
      await assertFails(undo(kind));
    });
  });
}

describe('the rest of the undo rules', () => {
  it('a listing the seller already collected can not be taken back', async () => {
    await seed((db) => updateDoc(doc(db, 'listings/L1'), { paid: true }));
    await assertFails(undo('listing'));
  });
  it('the Market slab comes back exactly as it stood: no other card, no cheaper markup, no rival chased off', async () => {
    for (const other of [{ ...SHELF, grade: 10, finish: 'confetti' }, { ...SHELF, markup: 1 }, { ...SHELF, takeAt: 9.9e12 }, { ...slab, id: null, inAt: 1 }]) {
      const db = as('buy'), b = writeBatch(db);
      b.delete(doc(db, 'sales/Sk1'));
      b.set(doc(db, 'stock/k1'), other);
      b.update(doc(db, 'players/buy'), { coins: 1000 });
      await assertFails(b.commit());
    }
  });
  it('the shelf copy on a new sale row must be the slab as it is, and the server time can not be faked', async () => {
    const db = as('buy'), at = { undoFrom: serverTimestamp(), shelf: SHELF };
    await assertFails(setDoc(doc(db, 'sales/Sk9'), row('market', 'k9', 5, { ...at, undoFrom: ago(-60) })));
    await assertFails(setDoc(doc(db, 'sales/Sk9'), row('market', 'k9', 5, { ...at, shelf: { ...SHELF, grade: 10 } })));
    await assertFails(setDoc(doc(db, 'sales/Sk8'), row('market', 'k8', 5, at)));   // no such slab
    await assertSucceeds(setDoc(doc(db, 'sales/Sk9'), row('market', 'k9', 5, at)));
  });
  it('your own quick sale (you are the seller) can never be removed', async () => {
    await seed((db) => setDoc(doc(db, 'sales/Qz'), row('quick', 'z', 90, { buyer: 'market', seller: 'buy' })));
    await assertFails(deleteDoc(doc(as('buy'), 'sales/Qz')));
  });
});
