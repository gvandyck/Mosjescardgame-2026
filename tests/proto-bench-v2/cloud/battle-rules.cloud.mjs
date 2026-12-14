// Battle tracking (9 Dec 2026): firestore.rules for benchBattles/{uid}_{start time}, on the emulator.
// One small record per finished fight. You create your own, once; nobody changes or deletes it; only the allowlist (Gandalf) reads.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const AT = Date.now() - 60000;
const deck = 'energy-digital:10,energy-physical:10,jeffrey-strongman:2,gym:2';
const fight = (o = {}) => ({ v: 1, uid: 'san', name: 'Sander', at: AT, mode: 'bot', seed: '4821', n0: 'Sander', n1: 'Bot', l0: 'my-deck', l1: 'gamekamer',
  d0: deck, d1: deck, winner: 0, end: 'ko', turns: 14, ko: [3, 1], first: 1, p0: 'energy-digital:5,gym:1', p1: '', ...o });
const idOf = (d) => d.uid + '_' + d.at;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const put = (uid, d) => setDoc(doc(as(uid), 'benchBattles/' + idOf(d)), d);

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: +(process.env.EMU_FS || 8080) } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => { await setDoc(doc(db, 'allowlist/gan@test.nl'), { admin: false }); });
});

describe('Battle record rules', () => {
  it('you write your own fight record once, every kind of fight', async () => {
    await assertSucceeds(put('san', fight()));
    await assertSucceeds(put('san', fight({ at: AT + 1, mode: 'auto', l1: 'opp:abc', winner: 1, ko: [2, 3], turns: 30 })));
    await assertSucceeds(put('san', fight({ at: AT + 2, mode: 'watch', n0: 'Bot 1', n1: 'Bot 2', l0: 'random', l1: 'random', end: 'nomosje', ko: [1, 0], first: 0 })));
    await assertSucceeds(put('san', fight({ at: AT + 3, mode: 'bot', winner: null, end: 'limit', ko: [1, 2], turns: 11 })));   // turn limit on the start screen: no winner
    await assertSucceeds(put('san', fight({ at: AT + 4, mode: 'auto', winner: 0, end: 'limit', ko: [2, 1], turns: 61 })));
    await assertSucceeds(put('san', fight({ at: AT + 5, mode: 'auto', winner: null, end: 'limit', ko: [2, 2], turns: 61 })));
  });
  it('a friend match is written too, also one that was given up', async () => {
    await assertSucceeds(put('san', fight({ mode: 'live', l1: 'my-deck' })));
    await assertSucceeds(put('san', fight({ at: AT + 1, mode: 'live', end: 'giveup', winner: 1, ko: [1, 0], turns: 8 })));
    await assertFails(put('san', fight({ at: AT + 2, mode: 'bot', end: 'giveup' })));                     // only a friend match
    await assertFails(put('san', fight({ at: AT + 3, mode: 'live', end: 'giveup', winner: null })));
  });
  it('it can never be changed, replaced or deleted, not even by its writer', async () => {
    await assertSucceeds(put('san', fight()));
    const ref = doc(as('san'), 'benchBattles/' + idOf(fight()));
    await assertFails(setDoc(ref, fight({ winner: 1, ko: [1, 3] })));
    await assertFails(updateDoc(ref, { winner: 1 }));
    await assertFails(deleteDoc(ref));
    await assertFails(deleteDoc(doc(as('gan'), 'benchBattles/' + idOf(fight()))));
  });
  it('nobody writes as someone else, and you must be signed in', async () => {
    await assertFails(setDoc(doc(as('coe'), 'benchBattles/' + idOf(fight())), fight()));            // uid says san
    await assertFails(setDoc(doc(as('san'), 'benchBattles/coe_' + AT), fight({ uid: 'coe' })));       // someone else's uid
    await assertFails(setDoc(doc(as('san'), 'benchBattles/other-id'), fight()));                      // the id must be uid_start
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'benchBattles/' + idOf(fight())), fight()));
  });
  it('only the allowlist reads the records: not a friend, not even the writer', async () => {
    await assertSucceeds(put('san', fight()));
    await assertSucceeds(getDocs(collection(as('gan'), 'benchBattles')));
    await assertSucceeds(getDoc(doc(as('gan'), 'benchBattles/' + idOf(fight()))));
    await assertFails(getDoc(doc(as('san'), 'benchBattles/' + idOf(fight()))));
    await assertFails(getDocs(collection(as('coe'), 'benchBattles')));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'benchBattles')));
  });
  it('made-up shapes are refused: extra or missing fields, wrong kinds', async () => {
    const bad = async (o, at) => assertFails(put('san', fight({ at, ...o })));
    await bad({ extra: 1 }, AT + 10);
    await bad({ mode: 'hot' }, AT + 11);
    await bad({ mode: 'pvp' }, AT + 12);
    await bad({ end: 'quit' }, AT + 13);
    await bad({ v: 2 }, AT + 14);
    await bad({ name: '' }, AT + 15);
    await bad({ name: 'x'.repeat(21) }, AT + 16);
    await bad({ winner: 2 }, AT + 17);
    await bad({ winner: '0' }, AT + 18);
    await bad({ first: 2 }, AT + 19);
    await bad({ ko: [3] }, AT + 20);
    await bad({ ko: [3, 1, 0] }, AT + 21);
    await bad({ ko: [3, -1] }, AT + 22);
    await bad({ ko: [3, 1.5] }, AT + 23);
    await bad({ ko: [30, 1] }, AT + 24);
    await bad({ turns: 1 }, AT + 25);
    await bad({ turns: 601 }, AT + 26);
    await bad({ turns: 14.5 }, AT + 27);
    const { p1, ...noP1 } = fight({ at: AT + 28 });
    await assertFails(setDoc(doc(as('san'), 'benchBattles/' + idOf(noP1)), noP1));
  });
  it('size is limited: long decks, long names, junk characters', async () => {
    const bad = async (o, at) => assertFails(put('san', fight({ at, ...o })));
    await bad({ d0: 'gym:2,'.repeat(300) }, AT + 30);
    await bad({ p0: 'gym:2,'.repeat(300) }, AT + 31);
    await bad({ d0: 'gym 2' }, AT + 32);               // not a card list
    await bad({ d1: '<script>alert(1)</script>' }, AT + 33);
    await bad({ d0: 'ab' }, AT + 34);                  // too short to be a deck
    await bad({ d0: 5 }, AT + 35);
    await bad({ seed: 'x'.repeat(41) }, AT + 36);
    await bad({ n0: 'x'.repeat(41) }, AT + 37);
    await bad({ l1: 'x'.repeat(61) }, AT + 38);
    await assertSucceeds(put('san', fight({ at: AT + 39, d0: ('gym-' + 'x'.repeat(19) + ':2,').repeat(40).slice(0, -1) })));   // ~40 distinct cards fits
  });
  it('the start time must be real: not in the future, not older than 30 days', async () => {
    await assertFails(put('san', fight({ at: Date.now() + 3600000 })));
    await assertFails(put('san', fight({ at: Date.now() - 31 * 86400000 })));
    await assertFails(put('san', fight({ at: 'now' })));
    await assertFails(put('san', fight({ at: AT + 0.5 })));
    await assertSucceeds(put('san', fight({ at: Date.now() - 20 * 86400000 })));   // written late, after a long time offline
  });
  it('the winner has to fit how the fight ended', async () => {
    const bad = async (o, at) => assertFails(put('san', fight({ at, ...o })));
    await bad({ end: 'ko', winner: null }, AT + 50);                       // 3 Knock Outs needs a winner
    await bad({ end: 'ko', winner: 0, ko: [1, 1] }, AT + 51);              // the winner has fewer than 3
    await bad({ end: 'ko', winner: 1, ko: [3, 1] }, AT + 52);              // the other side took the 3
    await bad({ end: 'nomosje', winner: null }, AT + 53);
    await bad({ end: 'limit', mode: 'auto', winner: 0, ko: [1, 1], turns: 61 }, AT + 54);   // auto: the winner has more Knock Outs
    await bad({ end: 'limit', mode: 'auto', winner: 0, ko: [1, 2], turns: 61 }, AT + 55);
    await bad({ end: 'limit', mode: 'auto', winner: null, ko: [2, 1], turns: 61 }, AT + 56); // auto: a tie only at the same count
    await bad({ end: 'limit', mode: 'bot', winner: 0, ko: [2, 1], turns: 11 }, AT + 57);     // no tie-break outside Auto battle
    await bad({ mode: 'auto', turns: 62 }, AT + 58);                                           // Auto battle stops at 30 turns each
  });
});
