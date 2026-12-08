// Coin sinks phase 0: firestore.rules for the coin totals (8 Dec 2026), on the emulator.
// Your save may hold p.ledger; ledgerTotals/{uid} is written by you and read only by the accounts on the allowlist.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const player = (o = {}) => ({ name: 'Sander', coins: 500, saveVersion: 2, ...o });
const totals = (o = {}) => ({ name: 'Sander', updatedAt: 1, days: { '2026-12-08': { in: 200, out: 300, by: { win: 200, pack: -300 } } }, ...o });
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const dayMap = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['d' + i, { in: 1, out: 0, by: { win: 1 } }]));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, 'players/san'), player());
    await setDoc(doc(db, 'ledgerTotals/san'), totals());
    await setDoc(doc(db, 'allowlist/gan@test.nl'), { admin: false });
  });
});

describe('Coin ledger rules', () => {
  it('your save may hold 30 days of totals, not more', async () => {
    const p = doc(as('san'), 'players/san');
    await assertSucceeds(updateDoc(p, { ledger: { days: dayMap(30) } }));
    await assertFails(updateDoc(p, { ledger: { days: dayMap(32) } }));
    await assertFails(updateDoc(p, { ledger: { days: {}, extra: 1 } }));
    await assertFails(updateDoc(p, { ledger: 5 }));
  });
  it('you write your own 7 days; nobody else does', async () => {
    await assertSucceeds(setDoc(doc(as('san'), 'ledgerTotals/san'), totals({ days: dayMap(7) })));
    await assertFails(setDoc(doc(as('san'), 'ledgerTotals/san'), totals({ days: dayMap(8) })));
    await assertFails(setDoc(doc(as('san'), 'ledgerTotals/san'), totals({ coins: 1 })));
    await assertFails(setDoc(doc(as('coe'), 'ledgerTotals/san'), totals()));
  });
  it('only the allowlist reads the totals: not a friend, not even your own', async () => {
    await assertSucceeds(getDocs(collection(as('gan'), 'ledgerTotals')));
    await assertFails(getDoc(doc(as('coe'), 'ledgerTotals/san')));
    await assertFails(getDocs(collection(as('coe'), 'ledgerTotals')));
    await assertFails(getDoc(doc(as('san'), 'ledgerTotals/san')));
  });
});

describe('Player level rules', () => {
  const xp = (o = {}) => ({ total: 120, road: { duelist: 100, trader: 0, collector: 20 }, rewarded: 2, seen: 1, firsts: { 'gym|holo': 1 }, ...o });
  it('your save may hold XP, within bounds', async () => {
    const p = doc(as('san'), 'players/san');
    await assertSucceeds(updateDoc(p, { xp: xp() }));
    await assertFails(updateDoc(p, { xp: xp({ total: -1 }) }));
    await assertFails(updateDoc(p, { xp: xp({ total: 1.5 }) }));
    await assertFails(updateDoc(p, { xp: xp({ rewarded: 0 }) }));
    await assertFails(updateDoc(p, { xp: 5 }));
  });
  it('once a save has XP, a write without it (a tab on the old game) is refused', async () => {
    const p = doc(as('san'), 'players/san');
    await assertSucceeds(setDoc(p, player({ coins: 600 })));
    await assertSucceeds(setDoc(p, player({ xp: xp() })));
    await assertFails(setDoc(p, player({ coins: 600 })));
    await assertSucceeds(setDoc(p, player({ coins: 600, xp: xp() })));
  });
});
