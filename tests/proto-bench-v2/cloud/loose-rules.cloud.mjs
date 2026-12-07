// Bench v2 loose cards: firestore.rules for loose/{cardId_finish} (7 Dec 2026, js/market/loose.js), on the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, runTransaction } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

const copy = (uid, g = 9) => ({ uid, finish: 'normal', scores: { centering: g, corners: 9.5, surface: 10, print: 10, v: 3 }, got: 1 });
const player = (coins, copies) => ({ name: 'P', saveVersion: 2, coins, copies });
const rec = (cardId, list, ask = 100) => ({ cardId, finish: 'normal', ask, list });
const seed = (docs) => env.withSecurityRulesDisabled(async (c) => { for (const [p, d] of Object.entries(docs)) await setDoc(doc(c.firestore(), p), d); });
/* One transaction that writes your save and the shop's records, like js/market/loose-fire.js. */
const move = (uid, me, recs) => {
  const db = as(uid);
  return runTransaction(db, async (tx) => {
    await tx.get(doc(db, 'players/' + uid));
    for (const id of Object.keys(recs)) await tx.get(doc(db, 'loose/' + id));
    for (const [id, d] of Object.entries(recs)) tx.set(doc(db, 'loose/' + id), d);
    if (me) tx.set(doc(db, 'players/' + uid), me);
  });
};

describe('selling a loose card to the shop', () => {
  const had = { gym: [copy('a'), copy('b', 8.5)] };
  it('only a copy you really had, which leaves your save, and you are paid', async () => {
    await seed({ 'players/san': player(10, had) });
    await assertFails(setDoc(doc(as('san'), 'loose/gym_normal'), rec('gym', [copy('a')])));                     // no sale
    await assertFails(move('san', player(15, had), { gym_normal: rec('gym', [copy('a')]) }));                    // copy kept
    await assertFails(move('san', player(10, { gym: [copy('b', 8.5)] }), { gym_normal: rec('gym', [copy('a')]) }));   // not paid
    await assertFails(move('san', player(15, { gym: [copy('b', 8.5)] }), { gym_normal: rec('gym', [copy('a', 10)]) }));   // made-up scores
    await assertFails(move('san', player(15, { gym: [copy('b', 8.5)] }), { other: rec('gym', [copy('a')]) }));
    await assertSucceeds(move('san', player(15, { gym: [copy('b', 8.5)] }), { gym_normal: rec('gym', [copy('a')]) }));
    await assertSucceeds(move('san', player(20, {}), { gym_normal: rec('gym', [copy('a'), copy('b', 8.5)]) }));   // the next one at the end
  });
  it('a big Sell bulk goes in one write: 20 records at once, several copies each', async () => {
    const copies = {}, recs = {};
    for (let i = 0; i < 20; i++) {
      const list = [0, 1, 2, 3].map((n) => copy('c' + i + '-' + n));
      copies['card' + i] = list;
      recs['card' + i + '_normal'] = rec('card' + i, list);
    }
    await seed({ 'players/san': player(0, copies) });
    await assertSucceeds(move('san', player(500, {}), recs));
  });
});

describe('buying a loose card', () => {
  const two = [copy('a'), copy('b', 10)];
  const start = () => seed({ 'players/gan': player(500, {}), 'players/san': player(500, {}), 'loose/gym_normal': rec('gym', two) });
  it('one copy at a time, for at least the asking price, and a copy goes only once', async () => {
    await start();
    const got = player(400, { gym: [copy('a')] });
    await assertSucceeds(getDoc(doc(as('gan'), 'loose/gym_normal')));
    await assertFails(setDoc(doc(as('gan'), 'loose/gym_normal'), rec('gym', [two[1]])));                  // nothing paid
    await assertFails(move('gan', player(401, got.copies), { gym_normal: rec('gym', [two[1]]) }));        // too little
    await assertFails(move('gan', got, { gym_normal: rec('gym', []) }));                                  // two for one
    await assertFails(move('gan', got, { gym_normal: rec('gym', [copy('z')]) }));                         // swapped
    await assertFails(move('gan', got, { gym_normal: rec('gym', [two[1]], 1) }));                         // price lowered
    await assertSucceeds(move('gan', got, { gym_normal: rec('gym', [two[1]]) }));
    await assertFails(move('san', got, { gym_normal: rec('gym', [two[1]]) }));                            // that one is gone
    await assertSucceeds(move('san', player(400, { gym: [two[1]] }), { gym_normal: rec('gym', []) }));
  });
});
