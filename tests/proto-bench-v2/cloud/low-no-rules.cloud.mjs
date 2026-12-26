// Bench v2 broken numbers (Gandalf, 26 Dec 2026): firestore.rules for market/broken (js/market/low-no-fire.js). On the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

const P = 'demo-mosjes-bench', K = 'ff-haaltje-nemen_vissa', K2 = 'gym_holo';
let env;
const ref = (uid) => doc(env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore(), 'market/broken');
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
const w = (nos, key, no) => ({ nos, last: { key, no } });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: P, firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed('toppers/' + K, { finish: 'vissa', list: ['a', 'b', 'c'] });
  await seed('toppers/' + K2, { finish: 'holo', list: ['d'] });
});

describe('market/broken: one number per write, only ever added', () => {
  it('the first break makes it; the next ones add to it; everyone signed in reads it', async () => {
    await assertSucceeds(setDoc(ref('gan'), w({ [K]: [1] }, K, 1)));
    await assertSucceeds(setDoc(ref('san'), w({ [K]: [1, 3] }, K, 3)));
    await assertSucceeds(setDoc(ref('san'), w({ [K]: [1, 3], [K2]: [1] }, K2, 1)));
    await assertSucceeds(getDoc(ref('san')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'market/broken')));
  });
  it('not a number that was never given out, nor a card without numbers', async () => {
    await assertFails(setDoc(ref('gan'), w({ [K]: [4] }, K, 4)));
    await assertFails(setDoc(ref('gan'), w({ [K]: [0] }, K, 0)));
    await assertFails(setDoc(ref('gan'), w({ x_holo: [1] }, 'x_holo', 1)));
  });
  it('nothing twice, nothing taken off, one at a time, no other fields', async () => {
    await seed('market/broken', w({ [K]: [1] }, K, 1));
    await assertFails(setDoc(ref('gan'), w({ [K]: [1, 1] }, K, 1)));
    await assertFails(setDoc(ref('gan'), w({ [K]: [2] }, K, 2)));
    await assertFails(setDoc(ref('gan'), w({ [K]: [1, 2, 3] }, K, 3)));
    await assertFails(setDoc(ref('gan'), w({ [K]: [1, 2], [K2]: [1] }, K, 2)));
    await assertFails(setDoc(ref('gan'), w({ [K2]: [1] }, K2, 1)));
    await assertFails(setDoc(ref('gan'), Object.assign(w({ [K]: [1, 2] }, K, 2), { extra: 1 })));
    await assertFails(deleteDoc(ref('gan')));
    await assertSucceeds(setDoc(ref('gan'), w({ [K]: [1, 2] }, K, 2)));
  });
  it('closed while the game is shut', async () => {
    await seed('site/status', { closed: true, shut: true });
    await assertFails(setDoc(ref('gan'), w({ [K]: [1] }, K, 1)));
  });
});
