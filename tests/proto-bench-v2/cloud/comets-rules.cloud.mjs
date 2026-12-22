// Bench v2 (Gandalf, 22 Dec 2026): firestore.rules for the Comets boost (js/app/comet-store.js). The count lives beside the
// fast tickets: tickets/{uid} { bought, used, comets, cometsUsed }. No browser can add a boost (only the PayPal check, a
// service account, can); a player uses one at a time and never gets one back. A slab with comets fits in a shared profile.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, increment, runTransaction } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
const tk = (db, uid = 'coert') => doc(db, 'tickets/' + uid);

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await seed('allowlist/gan@test.nl', { admin: true }); });

describe('Comets boosts: nobody adds one from a browser', () => {
  it('a player can never give themselves a boost', async () => {
    const me = as('coert');
    await assertFails(setDoc(tk(me), { bought: 0, used: 0, comets: 1 }));            // no document yet
    await seed('tickets/coert', { bought: 50, used: 3 });
    await assertFails(updateDoc(tk(me), { comets: 1 }));
    await assertFails(updateDoc(tk(me), { comets: 1, cometsUsed: 1 }));
    await assertFails(updateDoc(tk(me), { cometsUsed: 1 }));                          // none received
    await seed('tickets/coert', { bought: 50, used: 3, comets: 1 });
    await assertFails(updateDoc(tk(me), { comets: 2 }));
    await assertFails(updateDoc(tk(me), { comets: increment(1) }));
  });
  it('the admin can not either: his Paid only adds tickets', async () => {
    const gan = as('gan');
    await assertFails(setDoc(tk(gan), { bought: 25, used: 0, comets: 1 }));
    await assertSucceeds(setDoc(tk(gan), { bought: 25, used: 0 }));
    await assertFails(updateDoc(tk(gan), { bought: 50, comets: 1 }));
    await seed('tickets/coert', { bought: 50, used: 3, comets: 1, cometsUsed: 0 });
    await assertFails(updateDoc(tk(gan), { comets: 2 }));
    await assertFails(updateDoc(tk(gan), { bought: 75, cometsUsed: 1 }));             // nor uses yours
    await assertSucceeds(updateDoc(tk(gan), { bought: 75 }));                         // Paid still works beside a boost
  });
});

describe('Comets boosts: a player uses one at a time', () => {
  it('one boost, used once, never back', async () => {
    await seed('tickets/coert', { bought: 50, used: 3, comets: 1 });
    const me = as('coert');
    await assertFails(updateDoc(tk(me), { cometsUsed: 2 }));
    await assertFails(updateDoc(tk(me), { cometsUsed: 1, used: 4 }));                 // not together with a ticket
    await assertFails(updateDoc(tk(me), { cometsUsed: 1, bought: 51 }));
    await assertSucceeds(runTransaction(me, async (tx) => { const d = await tx.get(tk(me)); tx.update(tk(me), { cometsUsed: (d.data().cometsUsed | 0) + 1 }); }));
    await assertFails(updateDoc(tk(me), { cometsUsed: 2 }));                          // all used
    await assertFails(updateDoc(tk(me), { cometsUsed: 0 }));                          // taking it off a slab gives nothing back
    await assertFails(updateDoc(tk(as('jeffrey')), { cometsUsed: 1 }));
    await assertFails(updateDoc(tk(as('jeffrey'), 'coert'), { cometsUsed: 1 }));      // nor someone else's
  });
  it('fast tickets still work beside the boosts', async () => {
    await seed('tickets/coert', { bought: 50, used: 3, comets: 2, cometsUsed: 1 });
    const me = as('coert');
    await assertSucceeds(updateDoc(tk(me), { used: 4 }));
    await assertFails(updateDoc(tk(me), { used: 6 }));
    await assertSucceeds(updateDoc(tk(me), { cometsUsed: 2 }));
    await assertFails(setDoc(tk(me), { bought: 50, used: 4, comets: 2, cometsUsed: 2, free: 1 }));
    await assertFails(updateDoc(tk(me), { cometsUsed: 'x' }));
  });
});

describe('a slab with comets in a shared profile', () => {
  const full = { cardId: 'michelle-iron-tuk', grade: 10, finish: 'wavey', cert: 58, no: 3, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 },
    studio: { case: 'gold' }, signedBy: 'player', sign: { x: 0.5, y: 0.5, r: 0, at: 1, name: 'Gandalf', ink: 'gold' }, comets: 1 };
  const prof = (o) => ({ name: 'Gandalf', updatedAt: 1, worth: { total: 900, cards: 300, slabs: 500, coins: 100 }, owned: 20, total: 75, slabs: 3,
    wins: 3, losses: 1, games: 4, packsOpened: 128, level: 12, xpSplit: { duelist: 60, trader: 25, collector: 15 }, showcase: [full, full, full], ...o });
  it('the fullest profile, three slabs with every extra and comets, fits in one write (the 1000-expression limit)', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), prof()));                    // the first time
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), prof({ updatedAt: 2 })));    // and over itself
  });
  it('and on a display case page', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/p1'), { slabs: [full, full, full] }));
  });
});
