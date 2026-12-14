// Bench v2 (Gandalf, 14 Dec 2026): firestore.rules for benchWorth/{uid}, your worth per day for the line on Home.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, deleteDoc, deleteField } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();
const mine = (uid = 'gan') => doc(as(uid), 'benchWorth/' + uid);
const date = (i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
const many = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [date(i), i]));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('benchWorth: your own worth per day', () => {
  it('you write your own, merge a day in, drop an old one, and read it', async () => {
    await assertSucceeds(getDoc(mine()));   // none yet
    await assertSucceeds(setDoc(mine(), { days: { '2026-12-14': 349035 } }, { merge: true }));
    await assertSucceeds(setDoc(mine(), { days: { '2026-12-15': 393640 } }, { merge: true }));
    await assertSucceeds(setDoc(mine(), { days: { '2026-12-16': 0, '2026-12-14': deleteField() } }, { merge: true }));
    await assertSucceeds(getDoc(mine()));
  });
  it('nobody else reads or writes it; signed out nothing; no delete', async () => {
    await assertSucceeds(setDoc(mine(), { days: { '2026-12-14': 5 } }));
    await assertFails(getDoc(doc(as('san'), 'benchWorth/gan')));
    await assertFails(getDocs(collection(as('san'), 'benchWorth')));
    await assertFails(getDoc(doc(nobody(), 'benchWorth/gan')));
    await assertFails(setDoc(doc(as('san'), 'benchWorth/gan'), { days: { '2026-12-14': 1 } }));
    await assertFails(setDoc(doc(nobody(), 'benchWorth/gan'), { days: {} }));
    await assertFails(deleteDoc(mine()));
  });
  it('only days with whole coin numbers, at most 31', async () => {
    await assertSucceeds(setDoc(mine(), { days: many(31) }));
    await assertFails(setDoc(mine(), { days: many(32) }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': 5 }, note: 'x' }));
    await assertFails(setDoc(mine(), { days: 5 }));
    await assertFails(setDoc(mine(), { days: { today: 5 } }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': 'much' } }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': -1 } }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': 1.5 } }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': { deep: 1 } } }));
    await assertFails(setDoc(mine(), { days: { '2026-12-14': 'x'.repeat(2000) } }));
  });
});
