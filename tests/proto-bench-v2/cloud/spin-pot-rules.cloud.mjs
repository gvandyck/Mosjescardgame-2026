// Bench v2 (Gandalf, 14 Dec 2026): firestore.rules for spinPot/pot, the Daily spin's shared jackpot (js/app/pot-fire.js).
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, deleteDoc, runTransaction, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();
const pot = (db = as('gan')) => doc(db, 'spinPot/pot');
const save = (coins) => ({ name: 'Gan', coins, saveVersion: 2 });
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
/* The winner's one write: their coins up, the pot back to the start. */
function take(coins, left = 5000, uid = 'gan') {
  const db = as(uid), b = writeBatch(db);
  b.set(doc(db, 'players/' + uid), save(coins));
  b.set(pot(db), { coins: left });
  return b.commit();
}

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await seed('players/gan', save(1000)); });

describe('spinPot: growing', () => {
  it('a first bought pack starts it above 5000; after that it only goes up, at most 5000 a time', async () => {
    await assertSucceeds(getDoc(pot()));   // none yet
    await assertSucceeds(setDoc(pot(), { coins: 5010 }));
    await assertSucceeds(setDoc(pot(), { coins: 5060 }));
    await assertSucceeds(setDoc(pot(), { coins: 10060 }));
    await assertFails(setDoc(pot(), { coins: 15061 }));
    await assertFails(setDoc(pot(), { coins: 10060 }));
    await assertFails(setDoc(pot(), { coins: 10000 }));
    await assertFails(setDoc(pot(), { coins: 5000 }));
    await assertFails(setDoc(pot(), { coins: 10070.5 }));
    await assertFails(setDoc(pot(), { coins: 10070, note: 'x' }));
    await assertFails(setDoc(pot(), { coins: 'lots' }));
    await assertFails(deleteDoc(pot()));
  });
  it('buying as a transaction, the way the game does it', async () => {
    const db = as('gan');
    for (let i = 0; i < 2; i++) await assertSucceeds(runTransaction(db, async (tx) => { const s = await tx.get(pot(db)); tx.set(pot(db), { coins: (s.exists() ? s.data().coins : 5000) + 50 }); }));
  });
  it('signed out nothing', async () => {
    await assertFails(getDoc(pot(nobody())));
    await assertFails(setDoc(pot(nobody()), { coins: 5010 }));
  });
});

describe('spinPot: winning', () => {
  it('you take it in the same write as your coins go up by at least the pot', async () => {
    await seed('spinPot/pot', { coins: 7350 });
    await assertFails(setDoc(pot(), { coins: 5000 }));        // emptying it without taking it
    await assertFails(take(1000));                            // no coins
    await assertFails(take(8349));                            // one short
    await assertFails(take(8350, 4000));                      // it must start at 5000 again
    await assertSucceeds(take(8350));
    await assertFails(take(8350));                            // taken: the same coins don't count twice
    await assertSucceeds(take(13350));
  });
  it('a jackpot before any pack was bought pays the start', async () => {
    await assertFails(take(5999));
    await assertSucceeds(take(6000));
  });
});
