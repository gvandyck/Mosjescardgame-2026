// Bench v2, the new Market (30 Dec 2026): firestore.rules for salesWeeks (Best sellers), swapVaults (the slabs a friend who asks
// for a card shows) and the wish on a post ("You have it", with what you want for it). Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('Best sellers of the week', () => {
  const row = (o = {}) => ({ week: 2974, name: 'San', slabs: 2, raw: 200, coins: 5000, at: 1, ...o });
  const put = (uid, id, o) => setDoc(doc(as(uid), 'salesWeeks/' + id), row(o));
  it('you write your own week, everyone signed in reads them', async () => {
    await assertSucceeds(put('san', '2974_san'));
    await assertSucceeds(put('san', '2974_san', { slabs: 3 }));
    await assertSucceeds(getDocs(collection(as('gan'), 'salesWeeks')));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'salesWeeks')));
    await assertFails(put('gan', '2974_san'));
    await assertFails(put('san', '2975_san'));
    await assertFails(deleteDoc(doc(as('san'), 'salesWeeks/2974_san')));
  });
  it('a bad shape is refused', async () => {
    for (const o of [{ coins: -1 }, { raw: 1.5 }, { slabs: 'many' }, { name: 'x'.repeat(21) }, { more: 1 }]) await assertFails(put('san', '2974_san', o));
  });
});

describe('The slabs you show when you ask for a card', () => {
  it('only you write yours; every signed-in player reads it; at most 400', async () => {
    const put = (uid, of, o) => setDoc(doc(as(uid), 'swapVaults/' + of), { vault: [{ id: 'a', cardId: 'kannetje-melk', grade: 9 }], at: 1, ...o });
    await assertSucceeds(put('san', 'san'));
    await assertSucceeds(getDoc(doc(as('gan'), 'swapVaults/san')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'swapVaults/san')));
    await assertFails(put('gan', 'san'));
    await assertFails(put('san', 'san', { coins: 5 }));
    await assertFails(put('san', 'san', { vault: Array.from({ length: 401 }, (_, i) => ({ id: 's' + i })) }));
    await assertSucceeds(deleteDoc(doc(as('san'), 'swapVaults/san')));
  });
});

describe('Whom you said no to, kept on your own ask', () => {
  it('a short list and nothing else', async () => {
    const put = (o) => setDoc(doc(as('san'), 'swapAsks/san_1'), { name: 'San', cardId: 'ming-natural', grade: 'any', finish: [], no: 0, at: 1, ...o });
    await assertSucceeds(put({ said: ['p1', 'p2'] }));
    await assertFails(put({ said: 'p1' }));
    await assertFails(put({ said: Array.from({ length: 21 }, (_, i) => 'p' + i) }));
  });
});
