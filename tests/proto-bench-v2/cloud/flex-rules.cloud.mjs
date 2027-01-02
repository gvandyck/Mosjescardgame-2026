// Bench v2 coin sinks (profile-flex): firestore.rules for p.flex, benchFlex, its Vitrine pages, numbered things and the
// look on benchDecks. On the emulator. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const player = (o = {}) => ({ name: 'Gandalf', coins: 2000000, saveVersion: 2, ...o });
const flex = (o = {}) => ({ pic: 'pic-stormey', frame: 'frame-holo', picNo: 0, sleeve: '', mat: 'mat-gym', trophies: { packs: 2, 'set-coert': 3 }, mos: 1, slots: 12, updatedAt: 1, ...o });
const slab = { cardId: 'gym', grade: 9.5, finish: 'wavey', cert: 58, scores: { centering: 8.5, corners: 9.5, surface: 8.5, print: 9.5, v: 3 } };
const deck = (o = {}) => ({ name: 'Gandalf', deckName: 'Own deck', cards: { gym: 1 }, size: 1, updatedAt: 1, ...o });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => { await setDoc(doc(db, 'players/gan'), player()); await setDoc(doc(db, 'players/san'), player({ name: 'Sander' })); });
});

describe('player save: p.flex', () => {
  const full = { own: { 'sleeve-obby': 1 }, rent: { 'frame-holo': { due: 1, auto: true } }, wear: { pic: 'pic-stormey', frame: 'frame-holo' }, trophies: { packs: 1 }, mos: 1, gone: [] };
  it('is saved when its shape is right', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'players/gan'), player({ flex: full })));
    await assertFails(setDoc(doc(as('gan'), 'players/gan'), player({ flex: { ...full, coins: 5 } })));
    await assertFails(setDoc(doc(as('gan'), 'players/gan'), player({ flex: { ...full, mos: -1 } })));
  });
  it('a tab from before can\'t save over it and drop your things', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'players/gan'), player({ flex: full })));
    await assertFails(setDoc(doc(as('gan'), 'players/gan'), player()));
  });
});

describe('benchFlex and the Vitrine pages', () => {
  it('you write yours, everyone reads it, only known ids', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex()));
    await assertSucceeds(getDoc(doc(as('san'), 'benchFlex/gan')));
    await assertFails(setDoc(doc(as('san'), 'benchFlex/gan'), flex()));
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ pic: 'https://example.com/me.png' })));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ pic: 'pic-mat-overgrown-city' })));   // a playmat as picture (24 Dec)
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ pic: 'pic-mat-nothing' })));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ trophies: { 'set-west': 4 } })));   // Platina (20 Dec)
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ trophies: { 'casino-won': 1, 'casino-lost': 3 } })));   // 29 Dec
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ trophies: { packs: 5 } })));
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ trophies: { cheat: 1 } })));
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ slots: 15 })));
  });
  it('the look of your display case: one of the 12, or left out (26 Dec)', async () => {
    for (const look of ['case-table', 'case-space']) await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ case: look, banner: 'mat-water' })));
    for (const look of ['case-nothing', 'mat-water', 'https://example.com/me.png', 7, ['case-space']]) await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ case: look })));
  });
  it('16 slabs: slots 16 and the pages p4 and p5 (26 Dec)', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ slots: 16, row: true })));
    for (const p of ['p4', 'p5']) await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/' + p), { slabs: [slab] }));
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/p6'), { slabs: [slab] }));
  });
  it('the last 3 slabs below: true, or left out (26 Dec)', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ row: true, case: 'case-water' })));
    for (const row of [false, 1, 'row', null]) await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ row })));
  });
  it('the banner on your Profile: a playmat, or left out (24 Dec)', async () => {
    const all = Object.fromEntries(['packs', 'wins', 'graded', 'tycoon', 'set-aad', 'set-alyssa', 'set-coert', 'set-ming'].map((k) => [k, 3]));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ banner: 'mat-overgrown-city', trophies: all })));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex()));
    for (const banner of ['ban-mat-gym', 'mat-nothing', 'https://example.com/me.png', 7]) await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ banner })));
  });
  it('an empty place in the case: a slab without a card, on a page and in the profile (31 Dec)', async () => {
    const none = { cardId: '', grade: 1, finish: 'normal' };
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/p2'), { slabs: [slab, none, slab] }));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/p1'), { slabs: [none, none, none] }));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchProfiles/gan'), { name: 'Gandalf', updatedAt: 1, worth: { total: 9, cards: 3, slabs: 6, coins: 0 }, owned: 20, total: 75, slabs: 3,
      wins: 3, losses: 1, games: 4, packsOpened: 8, showcase: [none, slab, none] }));
  });
  it('three scored slabs fit in one page, no more', async () => {
    const page = (p, n) => setDoc(doc(as('gan'), 'benchFlex/gan/vitrine/' + p), { slabs: Array(n).fill(slab) });
    await assertSucceeds(page('p1', 3));
    await assertSucceeds(page('p3', 0));
    await assertFails(page('p1', 4));
    await assertFails(page('p6', 1));
    await assertFails(setDoc(doc(as('san'), 'benchFlex/gan/vitrine/p2'), { slabs: [] }));
  });
});

describe('numbered: De Gouden Mos', () => {
  const buy = (uid, list, coins) => {
    const db = as(uid), b = writeBatch(db);
    b.set(doc(db, 'players/' + uid), player({ coins, flex: { mos: list.length } }));
    b.set(doc(db, 'numbered/gouden-mos'), { list });
    return b.commit();
  };
  it('only with exactly the price, in order, once each', async () => {
    await assertFails(buy('gan', ['gan'], 2000000));
    await assertFails(setDoc(doc(as('gan'), 'numbered/gouden-mos'), { list: ['gan'] }));
    await assertSucceeds(buy('gan', ['gan'], 1000000));
    await assertFails(buy('gan', ['gan', 'gan'], 0));
    await assertFails(buy('san', ['san'], 1000000));
    await assertSucceeds(buy('san', ['gan', 'san'], 1000000));
  });
  it('nothing else can be numbered', async () => {
    await assertFails(setDoc(doc(as('gan'), 'numbered/free-stuff'), { list: ['gan'] }));
  });
});

describe('benchDecks carry the look', () => {
  it('with or without it; only known ids', async () => {
    await assertSucceeds(setDoc(doc(as('gan'), 'benchDecks/gan'), deck()));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ sleeve: 'sleeve-obby', mat: '', pic: 'pic-snow', frame: 'frame-wavey' })));
    await assertSucceeds(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ sleeve: '', mat: 'mat-fire', pic: '', frame: 'frame-fire' })));   // the Fire frame, 30 Dec
    await assertSucceeds(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ frame: 'frame-fire' })));
    await assertFails(setDoc(doc(as('gan'), 'benchFlex/gan'), flex({ frame: 'frame-firee' })));
    await assertFails(setDoc(doc(as('gan'), 'benchDecks/gan'), deck({ sleeve: 'my-own-photo' })));
  });
});
