// Bench v2 Auto battle: firestore.rules for benchDecks/{uid} (3 Dec 2026, friends' honour), on the emulator.
// Your deck: only you write it; everyone signed in reads it; a friend may only add exactly 1 to your wins or your losses.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, increment } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const deck = (o = {}) => ({ name: 'Sander', deckName: 'Gamekamer', cards: { gym: 2 }, size: 2, updatedAt: 1, ...o });
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed((db) => setDoc(doc(db, 'benchDecks/san'), deck({ wins: 2, losses: 1 })));
});

describe('Auto battle rules: benchDecks', () => {
  it('everyone signed in reads the decks; signed out nobody', async () => {
    await assertSucceeds(getDocs(collection(as('gan'), 'benchDecks')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'benchDecks/san')));
  });
  it('you publish and change your own deck (merge keeps the record)', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ name: 'Gandalf' }), { merge: true }));
    await assertSucceeds(setDoc(doc(as('san'), 'benchDecks/san'), deck({ cards: { gym: 1 }, size: 1 }), { merge: true }));
    await assertSucceeds(updateDoc(doc(as('san'), 'benchDecks/san'), { wins: increment(1) }));
  });
  it('a bad shape is refused', async () => {
    await assertFails(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ coins: 5 })));
    await assertFails(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ name: '' })));
    await assertFails(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ size: 0 })));
    await assertFails(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ wins: -1 })));
  });
  it('a friend adds exactly 1 to wins or losses, nothing else', async () => {
    const db = as('gan');
    await assertSucceeds(updateDoc(doc(db, 'benchDecks/san'), { wins: increment(1) }));
    await assertSucceeds(updateDoc(doc(db, 'benchDecks/san'), { losses: increment(1) }));
    await assertFails(updateDoc(doc(db, 'benchDecks/san'), { wins: increment(2) }));
    await assertFails(updateDoc(doc(db, 'benchDecks/san'), { losses: increment(-1) }));
    await assertFails(updateDoc(doc(db, 'benchDecks/san'), { wins: increment(1), losses: increment(1) }));
    await assertFails(updateDoc(doc(db, 'benchDecks/san'), { cards: { gym: 1 } }));
    await assertFails(setDoc(doc(db, 'benchDecks/san'), deck({ name: 'Hacked' })));
    await assertFails(deleteDoc(doc(db, 'benchDecks/san')));
  });
  it('you delete only your own deck', async () => {
    await assertSucceeds(deleteDoc(doc(as('san'), 'benchDecks/san')));
  });
});
