// Bench v2 "Ask for a card" (26 Dec 2026): firestore.rules for swapAsks/{uid}, on the emulator. Everyone signed in reads the
// asks, only you write yours, and its shape is checked. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const ask = (o = {}) => ({ name: 'San', cardId: 'ming-natural', grade: '10', finish: 'dubbel', no: 2, at: 1, ...o });
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('Ask for a card rules', () => {
  it('you write and delete your own; every signed-in player reads them all; nobody else writes yours', async () => {
    await assertSucceeds(setDoc(doc(as('san'), 'swapAsks/san'), ask()));
    await assertSucceeds(setDoc(doc(as('san'), 'swapAsks/san'), ask({ grade: 'any', finish: 'any', no: 0 })));
    await assertSucceeds(getDocs(collection(as('gan'), 'swapAsks')));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'swapAsks')));
    await assertFails(setDoc(doc(as('gan'), 'swapAsks/san'), ask()));
    await assertFails(deleteDoc(doc(as('gan'), 'swapAsks/san')));
    await assertSucceeds(deleteDoc(doc(as('san'), 'swapAsks/san')));
  });
  it('one version, several or any', async () => {
    for (const finish of ['dubbel', 'any', [], ['holo'], ['normal', 'holo', 'confetti', 'wavey', 'dubbel'], ['woozy', 'grinna', 'coderegen'], ['normal', 'holo', 'woozy', 'grinna', 'coderegen', 'confetti', 'wavey', 'dubbel']]) await assertSucceeds(setDoc(doc(as('san'), 'swapAsks/san_1'), ask({ finish })));
  });
  it('six places of your own, no seventh, none of somebody else’s', async () => {
    for (let i = 1; i <= 6; i++) await assertSucceeds(setDoc(doc(as('san'), 'swapAsks/san_' + i), ask()));
    for (const id of ['san_7', 'san_0', 'san_10', 'san_', 'sanx_1', 'gan_1']) await assertFails(setDoc(doc(as('san'), 'swapAsks/' + id), ask()));
    await assertFails(setDoc(doc(as('san'), 'swapAsks/san_1'), ask({ coins: 1 })));
    await assertFails(deleteDoc(doc(as('gan'), 'swapAsks/san_1')));
    await assertSucceeds(deleteDoc(doc(as('san'), 'swapAsks/san_1')));
  });
  it('a bad shape is refused', async () => {
    const t = (o) => assertFails(setDoc(doc(as('san'), 'swapAsks/san'), ask(o)));
    await t({ coins: 5 });
    await t({ name: 'x'.repeat(21) });
    await t({ cardId: 'x'.repeat(61) });
    await t({ grade: '11' });
    await t({ finish: 'gold' });
    await t({ finish: ['holo', 'gold'] });
    await t({ finish: Array(9).fill('holo') });   // 8 versions since the Alt Art foils and Elite (31 Dec)
    await t({ no: -1 });
    await t({ no: 1, grade: '9' });
    await t({ at: 'now' });
  });
});
