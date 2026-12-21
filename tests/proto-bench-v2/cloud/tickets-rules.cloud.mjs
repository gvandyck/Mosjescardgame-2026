// Bench v2 (Gandalf, 21 Dec 2026): firestore.rules for fast tickets (js/app/ticket-store.js). Only the admin adds tickets
// (after he saw the bank payment); a player only uses them, one at a time, and files one "I paid" request.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, serverTimestamp, runTransaction } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
const tk = (db, uid = 'coert') => doc(db, 'tickets/' + uid);
const ask = (db, uid = 'coert') => doc(db, 'ticketAsks/' + uid);

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await seed('allowlist/gan@test.nl', { admin: true }); });

describe('tickets: only the admin adds them', () => {
  it('a player can never give themselves tickets', async () => {
    const me = as('coert');
    await assertFails(setDoc(tk(me), { bought: 25, used: 0 }));
    await seed('tickets/coert', { bought: 25, used: 3 });
    await assertFails(updateDoc(tk(me), { bought: 50 }));
    await assertFails(updateDoc(tk(me), { used: 2 }));            // un-using one
    await assertFails(setDoc(tk(me), { bought: 25, used: 3, free: 1 }));
    await assertFails(deleteDoc(tk(me)));
    await assertFails(getDoc(tk(as('jeffrey'))));                 // nor read someone else's
  });
  it('the admin adds 25 per euro, the way Paid does it', async () => {
    const gan = as('gan');
    await assertSucceeds(runTransaction(gan, async (tx) => { tx.set(tk(gan), { bought: 25, used: 0 }); tx.delete(ask(gan)); }));
    await assertSucceeds(updateDoc(tk(gan), { bought: 50 }));
    await assertFails(updateDoc(tk(gan), { bought: 50, used: 1 }));   // he doesn't use them for you
    await assertFails(updateDoc(tk(gan), { bought: 40 }));            // nor takes them back
    await assertFails(setDoc(tk(gan, 'sem'), { bought: 25, used: 5 }));
    await assertFails(getDoc(tk(as('jeffrey'), 'coert')));
  });
  it('a player uses one at a time, never more than bought', async () => {
    await seed('tickets/coert', { bought: 2, used: 0 });
    const me = as('coert');
    await assertSucceeds(updateDoc(tk(me), { used: 1 }));
    await assertFails(updateDoc(tk(me), { used: 3 }));
    await assertSucceeds(runTransaction(me, async (tx) => { const d = await tx.get(tk(me)); tx.update(tk(me), { used: d.data().used + 1 }); }));
    await assertFails(updateDoc(tk(me), { used: 3 }));                // all used
    await assertSucceeds(getDoc(tk(me)));
  });
});

describe('ticketAsks: "I paid"', () => {
  it('your own, with your name and a euro amount', async () => {
    const me = as('coert');
    await assertSucceeds(setDoc(ask(me), { name: 'Coert', euros: 1, at: serverTimestamp() }));
    await assertFails(setDoc(ask(me), { name: 'Coert', euros: 1, at: new Date(0) }));
    await assertFails(setDoc(ask(me), { name: 'Coert', euros: 0, at: serverTimestamp() }));
    await assertFails(setDoc(ask(me), { name: 'Coert', euros: 1, at: serverTimestamp(), tickets: 99 }));
    await assertFails(setDoc(ask(me, 'sem'), { name: 'Coert', euros: 1, at: serverTimestamp() }));
    await assertFails(getDocs(collection(me, 'ticketAsks')));        // players don't see the list
  });
  it('only the admin reads the list and clears a request', async () => {
    await assertSucceeds(setDoc(ask(as('coert')), { name: 'Coert', euros: 1, at: serverTimestamp() }));
    const gan = as('gan');
    const list = await assertSucceeds(getDocs(collection(gan, 'ticketAsks')));
    if (list.size !== 1) throw new Error('want 1 request, got ' + list.size);
    await assertFails(deleteDoc(ask(as('jeffrey'))));
    await assertSucceeds(deleteDoc(ask(gan)));
  });
});
