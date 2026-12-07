// Bench v2 supply and numbered toppers: firestore.rules for benchSupply/{uid} and toppers/{cardId_finish} (7 Dec 2026), on the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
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

describe('toppers: numbers are only ever added, at most 1 Vissa 10 and 3 Confetti 10 per card', () => {
  const top = (finish, ids) => ({ finish, ids });
  it('Vissa: one number, ever', async () => {
    const ref = (u) => doc(as(u), 'toppers/gym_vissa');
    await assertSucceeds(setDoc(ref('gan'), top('vissa', ['a'])));
    await assertFails(setDoc(ref('san'), top('vissa', ['a', 'b'])));
    await assertFails(setDoc(ref('san'), top('vissa', ['b'])));
    await assertFails(deleteDoc(ref('san')));
  });
  it('Confetti: up to three, appended one at a time, the earlier ones stay', async () => {
    const ref = (u) => doc(as(u), 'toppers/gym_confetti');
    await assertFails(setDoc(ref('gan'), top('confetti', ['a', 'b'])));
    await assertSucceeds(setDoc(ref('gan'), top('confetti', ['a'])));
    await assertFails(setDoc(ref('san'), top('confetti', ['x', 'b'])));
    await assertSucceeds(setDoc(ref('san'), top('confetti', ['a', 'b'])));
    await assertSucceeds(setDoc(ref('gan'), top('confetti', ['a', 'b', 'c'])));
    await assertFails(setDoc(ref('gan'), top('confetti', ['a', 'b', 'c', 'd'])));
    await assertFails(setDoc(ref('gan'), top('confetti', ['a', 'b'])));
  });
  it('the finish must match the name of the list; signed out nothing', async () => {
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_vissa'), top('confetti', ['a'])));
    await assertFails(setDoc(doc(as('gan'), 'toppers/gym_holo'), top('holo', ['a'])));
    await assertFails(setDoc(doc(nobody(), 'toppers/gym_vissa'), top('vissa', ['a'])));
  });
});
