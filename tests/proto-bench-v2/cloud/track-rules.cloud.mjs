// Bench v2 "Track" a card: firestore.rules for benchTracks, benchPush, site/push and pushState, on the emulator.
// Only the owner reads or writes their tracks and push address. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const track = (o = {}) => ({ cards: { gym: { slabs: true, loose: true, off: [] } }, mine: [], ...o });
const push = { subs: { k1: { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'a', auth: 'b' } } } };

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'benchTracks/san'), track());
    await setDoc(doc(c.firestore(), 'benchPush/san'), push);
    await setDoc(doc(c.firestore(), 'site/push'), { key: 'pub' });
    await setDoc(doc(c.firestore(), 'pushState/main'), { state: '{}' });
  });
});

describe('Track rules', () => {
  it('only you read, write and delete your tracks and push address', async () => {
    for (const col of ['benchTracks', 'benchPush']) {
      const mine = col === 'benchTracks' ? track() : push;
      await assertSucceeds(getDoc(doc(as('san'), col + '/san')));
      await assertSucceeds(setDoc(doc(as('san'), col + '/san'), mine));
      await assertFails(getDoc(doc(as('gan'), col + '/san')));
      await assertFails(getDocs(collection(as('gan'), col)));
      await assertFails(setDoc(doc(as('gan'), col + '/san'), mine));
      await assertFails(deleteDoc(doc(as('gan'), col + '/san')));
      await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), col + '/san')));
      await assertSucceeds(deleteDoc(doc(as('san'), col + '/san')));
    }
  });
  it('a bad shape or a too long list is refused', async () => {
    const db = as('gan'), t = (o) => setDoc(doc(db, 'benchTracks/gan'), track(o));
    await assertFails(t({ coins: 1 }));
    await assertFails(t({ cards: 'all' }));
    await assertFails(t({ cards: Object.fromEntries(Array.from({ length: 51 }, (_, i) => ['c' + i, {}])) }));
    await assertFails(t({ mine: Array.from({ length: 301 }, (_, i) => 'u' + i) }));
    await assertFails(setDoc(doc(db, 'benchPush/gan'), { subs: Object.fromEntries(Array.from({ length: 6 }, (_, i) => ['k' + i, {}])) }));
  });
  it('the public push key is read-only and the sender’s memory is closed', async () => {
    await assertSucceeds(getDoc(doc(as('gan'), 'site/push')));
    await assertFails(setDoc(doc(as('gan'), 'site/push'), { key: 'mine' }));
    await assertFails(getDoc(doc(as('gan'), 'pushState/main')));
    await assertFails(setDoc(doc(as('gan'), 'pushState/main'), { state: '' }));
  });
});
