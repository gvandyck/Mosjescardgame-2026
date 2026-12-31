// Bench v2 shared profiles: firestore.rules for benchProfiles/{uid} (6 Dec 2026, "friends can open it"), on the emulator.
// Everyone signed in reads them; only you write yours; only a small summary shape (no real coins, copies or slabs).
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const slab = (o = {}) => ({ cardId: 'gym', grade: 9.5, finish: 'holo', cert: 3, ...o });
const prof = (o = {}) => ({ name: 'Sander', updatedAt: 1, worth: { total: 500, cards: 100, slabs: 300, coins: 100 },
  owned: 20, total: 75, slabs: 2, wins: 3, losses: 1, games: 4, showcase: [slab()], ...o });
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => { await env.clearFirestore(); await seed((db) => setDoc(doc(db, 'benchProfiles/san'), prof())); });

describe('Shared profile rules: benchProfiles', () => {
  it('everyone signed in reads the profiles; signed out nobody', async () => {
    await assertSucceeds(getDocs(collection(as('gan'), 'benchProfiles')));
    await assertSucceeds(getDoc(doc(as('gan'), 'benchProfiles/san')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'benchProfiles/san')));
  });
  it('you publish and change your own profile; nobody else does', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), prof({ name: 'Gandalf' })));
    await assertSucceeds(setDoc(doc(as('san'), 'benchProfiles/san'), prof({ wins: 4 })));
    await assertFails(setDoc(doc(as('gan'), 'benchProfiles/san'), prof({ name: 'Hacked' })));
    await assertFails(deleteDoc(doc(as('gan'), 'benchProfiles/san')));
    await assertSucceeds(deleteDoc(doc(as('san'), 'benchProfiles/san')));
  });
  it('packs opened is optional (a tab from before 7 Dec publishes without it) and a plain count', async () => {
    const db = as('gan'), p = (o) => setDoc(doc(db, 'benchProfiles/gan'), prof(o));
    await assertSucceeds(p({}));
    await assertSucceeds(p({ packsOpened: 0 }));
    await assertSucceeds(p({ packsOpened: 644 }));
    await assertSucceeds(p({}));   // and an old tab may publish over a newer profile
    await assertFails(p({ packsOpened: -1 }));
    await assertFails(p({ packsOpened: 1.5 }));
    await assertFails(p({ packsOpened: '<img src=x>' }));
  });
  it('up to 3 showcase slabs, with their condition scores', async () => {
    const db = as('gan');
    await assertSucceeds(setDoc(doc(db, 'benchProfiles/gan'), prof({ showcase: [] })));
    await assertSucceeds(setDoc(doc(db, 'benchProfiles/gan'), prof({ showcase: [slab(), slab({ finish: 'confetti' }), slab({ grade: 10, scores: { centering: 10, corners: 10, surface: 10, print: 10, v: 3 } })] })));
    await assertFails(setDoc(doc(db, 'benchProfiles/gan'), prof({ showcase: [slab(), slab(), slab(), slab()] })));
  });
  it('level and the XP split are optional and bounded, also with 3 full slabs', async () => {
    const full = slab({ finish: 'wavey', cert: 58, scores: { centering: 8.5, corners: 9.5, surface: 8.5, print: 9.5, v: 3 } });
    const p = (o) => setDoc(doc(as('gan'), 'benchProfiles/gan'), prof({ packsOpened: 128, showcase: [full, full, full], ...o }));
    const split = { duelist: 60, trader: 25, collector: 15 };
    await assertSucceeds(p({ level: 12, xpSplit: split }));
    await assertSucceeds(p({ level: 13, xpSplit: split }));   // and over itself
    await assertFails(p({ level: 0, xpSplit: split }));
    await assertFails(p({ level: 2.5 }));
    await assertFails(p({ level: 3, xpSplit: { duelist: 1, trader: 1, collector: -1 } }));
    await assertFails(p({ level: 3, xpSplit: { ...split, extra: 1 } }));
  });
  it('the fullest profile there is fits in one write (7 Dec: 3 scored slabs hit the 1000-expression limit)', async () => {
    const full = slab({ finish: 'wavey', cert: 58, scores: { centering: 8.5, corners: 9.5, surface: 8.5, print: 9.5, v: 3 } });
    const p = prof({ packsOpened: 128, showcase: [full, full, full] });
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), p));   // the first time
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), { ...p, updatedAt: 2 }));   // and over itself
  });
  it('a bad shape is refused (extra fields, bad names, bad slabs, text where a number belongs)', async () => {
    const db = as('gan'), p = (o) => setDoc(doc(db, 'benchProfiles/gan'), prof(o));
    await assertFails(p({ coins: 99999 }));
    await assertFails(p({ name: '' }));
    await assertFails(p({ name: 'x'.repeat(21) }));
    await assertFails(p({ owned: 'many' }));
    await assertFails(p({ worth: { total: 1, cards: 1, slabs: 1, coins: 1, secret: 1 } }));
    await assertFails(p({ showcase: [slab({ grade: 11 })] }));
    await assertFails(p({ showcase: [slab({ finish: 'gold' })] }));
    await assertSucceeds(p({ showcase: [slab({ finish: 'wavey' })] }));
    await assertSucceeds(p({ showcase: [slab({ finish: 'dubbel' })] }));
    for (const finish of ['woozy', 'grinna', 'coderegen']) await assertSucceeds(p({ showcase: [slab({ finish }), slab({ finish }), slab({ finish })] }));   // 31 Dec: Trippy, Grinna, Elite
    await assertFails(p({ showcase: [slab({ finish: 'vissa' })] }));   // its first name, from an old tab
    await assertFails(p({ showcase: [slab({ owner: 'x' })] }));
    await assertFails(p({ showcase: [slab({ cardId: 'x'.repeat(61) })] }));
  });
  it('the slab scores, cert and worth are plain bounded numbers (a friend page prints them: no text, no bloat)', async () => {
    const db = as('gan'), p = (o) => setDoc(doc(db, 'benchProfiles/gan'), prof(o));
    const sc = { centering: 9, corners: 9.5, surface: 9, print: 9, v: 3 };
    await assertSucceeds(p({ showcase: [slab({ scores: sc })] }));
    await assertFails(p({ showcase: [slab({ scores: { ...sc, centering: '<img src=x onerror=alert(1)>' } })] }));
    await assertFails(p({ showcase: [slab({ scores: { ...sc, surface: 11 } })] }));
    await assertFails(p({ showcase: [slab({ scores: { ...sc, extra: 1 } })] }));
    await assertFails(p({ showcase: [slab({ scores: { centering: 9, corners: 9, surface: 9 } })] }));   // a part is missing
    await assertFails(p({ showcase: [slab({ scores: { ...sc, print: 'x'.repeat(5000) } })] }));
    await assertSucceeds(p({ showcase: [slab({ cert: 0 })] }));
    await assertFails(p({ showcase: [slab({ cert: 'x'.repeat(5000) })] }));
    await assertFails(p({ showcase: [slab({ cert: { a: 1 } })] }));
    await assertFails(p({ showcase: [slab({ cert: -1 })] }));
    await assertFails(p({ worth: { total: 'lots', cards: 1, slabs: 1, coins: 1 } }));
    await assertFails(p({ worth: { total: 1 } }));   // all four numbers are required
    await assertFails(p({ wins: -1 }));
  });
});
