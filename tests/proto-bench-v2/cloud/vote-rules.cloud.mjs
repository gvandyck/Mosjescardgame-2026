// Nice or Ice (28 Dec 2026): firestore.rules for cardVotes/{week}/by/{uid}, on the emulator. You write your own votes, only in the
// week that runs; what others voted opens when that week is over. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const HOUR = 3600000, DAY = 24 * HOUR;
/* The same sum as the game's weekNo (js/market/time.js) in winter time, moved 4 hours: a week ends on Sunday 20:00. */
const round = Math.floor((Math.floor((Date.now() + 5 * HOUR) / DAY) + 3) / 7);
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const votes = (o = {}) => ({ nice: ['ming-natural'], ice: ['kannetje-melk'], at: 1, ...o });
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());
const plant = (path, d) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), d));

describe('Nice or Ice rules', () => {
  it('this week: you write and read your own, nobody else sees or changes it', async () => {
    const mine = 'cardVotes/' + round + '/by/san';
    await assertSucceeds(getDoc(doc(as('san'), mine)));
    await assertSucceeds(setDoc(doc(as('san'), mine), votes()));
    await assertSucceeds(setDoc(doc(as('san'), mine), votes({ nice: [] })));
    await assertSucceeds(getDoc(doc(as('san'), mine)));
    await assertFails(getDoc(doc(as('gan'), mine)));
    await assertFails(getDocs(collection(as('gan'), 'cardVotes/' + round + '/by')));
    await assertFails(setDoc(doc(as('gan'), mine), votes()));
    await assertFails(deleteDoc(doc(as('san'), mine)));
  });
  it('a week that is over: everyone signed in reads it, nobody votes in it; nor in one that has yet to come', async () => {
    const old = 'cardVotes/' + (round - 1) + '/by/san';
    await plant(old, votes());
    await assertSucceeds(getDocs(collection(as('gan'), 'cardVotes/' + (round - 1) + '/by')));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'cardVotes/' + (round - 1) + '/by')));
    await assertFails(setDoc(doc(as('san'), old), votes({ nice: [] })));
    await assertFails(setDoc(doc(as('san'), 'cardVotes/' + (round + 2) + '/by/san'), votes()));
    await assertFails(setDoc(doc(as('san'), 'cardVotes/abc/by/san'), votes()));
  });
  it('a bad shape is refused', async () => {
    const t = (o) => assertFails(setDoc(doc(as('san'), 'cardVotes/' + round + '/by/san'), votes(o)));
    await t({ coins: 5 });
    await t({ nice: 'all' });
    await t({ ice: Array.from({ length: 1001 }, (_, i) => 'c' + i) });
    await t({ at: 'now' });
  });
});
