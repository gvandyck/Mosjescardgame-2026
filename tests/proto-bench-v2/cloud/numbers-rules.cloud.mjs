// Bench v2 slab numbers (Gandalf, 8 Dec 2026): firestore.rules for the one cert counter (market/certs), the "No." lists of
// Normal and Holo 10s, a slab's cert on the shelf, and the No. on a shared profile. On the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, deleteDoc, getDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('market/certs: one counter for every slab', () => {
  const ref = (u) => doc(as(u), 'market/certs');
  it('starts at 1 and only ever goes up by exactly 1', async () => {
    await assertFails(setDoc(ref('gan'), { n: 5 }));
    await assertFails(setDoc(ref('gan'), { n: 1, x: 1 }));
    await assertSucceeds(setDoc(ref('gan'), { n: 1 }));
    await assertSucceeds(setDoc(ref('san'), { n: 2 }, { merge: true }));
    for (const n of [2, 1, 4, 100, 2.5, '3']) await assertFails(setDoc(ref('san'), { n }, { merge: true }));
    await assertSucceeds(setDoc(ref('san'), { n: 3 }));
    await assertFails(deleteDoc(ref('san')));
    await assertSucceeds(getDoc(ref('san')));
    await assertFails(getDoc(doc(nobody(), 'market/certs')));
    await assertFails(setDoc(doc(nobody(), 'market/certs'), { n: 4 }));
  });
  it('the renumber’s own mark stays, and no browser can change it', async () => {
    await seed('market/certs', { n: 40, renumberedAt: 123 });
    await assertSucceeds(setDoc(ref('gan'), { n: 41 }, { merge: true }));
    await assertFails(setDoc(ref('gan'), { n: 42 }));   // would drop the mark
    await assertFails(setDoc(ref('gan'), { n: 42, renumberedAt: 0 }, { merge: true }));
  });
  it('while the game is shut nobody takes a number', async () => {
    await seed('site/status', { shut: true });
    await assertFails(setDoc(ref('gan'), { n: 1 }));
  });
});

describe('the No. lists: Normal and Holo too', () => {
  it('each version has its own list, one at a time', async () => {
    for (const finish of ['normal', 'holo']) {
      const ref = doc(as('gan'), 'toppers/gym_' + finish);
      await assertSucceeds(setDoc(ref, { finish, list: ['a'] }));
      await assertSucceeds(setDoc(ref, { finish, list: ['a', 'b'] }));
      await assertFails(setDoc(ref, { finish, list: ['b'] }));
    }
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_normal2'), { finish: 'normal', list: ['a'] }));
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_holo'), { finish: 'shiny', list: ['a'] }));
  });
});

describe('a slab’s cert stays a bounded whole number', () => {
  const list = (cert) => {
    const db = as('gan');
    return setDoc(doc(db, 'listings/l1'), { slab: { id: 's1', cardId: 'gym', grade: 9, cert }, seller: 'gan', sellerName: 'Gan', price: 100, at: 1, ends: 9e12, status: 'open' });
  };
  it('in a listing', async () => {
    for (const cert of [-1, 1.5, '7', 100000000]) await assertFails(list(cert));
    await assertSucceeds(list(90017));
  });
});

describe('shared profiles: the No. on a showcase slab', () => {
  const slab = (no) => Object.assign({ cardId: 'michelle-iron-tuk', grade: 10, finish: 'wavey', cert: 99999999, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 2 } }, no === undefined ? {} : { no });
  const profile = (showcase) => ({ name: 'Gan', updatedAt: 1, worth: { total: 1, cards: 1, slabs: 1, coins: 1 }, owned: 1, total: 1, slabs: 3, wins: 1, losses: 1, games: 2, packsOpened: 3, showcase });
  it('three full slabs with their numbers still fit (the rules stop after 1000 expressions)', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), profile([slab(1), slab(2), slab(99999999)])));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), profile([slab(), slab(), slab()])));
  });
  it('a No. is a whole number', async () => {
    for (const no of ['1', -1, 1.5, 100000000]) await assertFails(setDoc(doc(as('gan'), 'benchProfiles/gan'), profile([slab(no)])));
  });
});
