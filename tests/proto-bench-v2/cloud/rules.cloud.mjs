// Bench v2 Firestore rules (prototypes/bench-v2/firestore.rules), Level A "friends' honour", on the emulator.
// Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const player = (o = {}) => ({ name: 'Gandalf', createdAt: 1, lastSeen: 1, coins: 500, collection: {}, copies: {}, seen: {}, packs: {},
  slabs: [], stats: { games: 0, wins: 0, losses: 0 }, daily: {}, saveVersion: 2, ...o });
const as = (uid, email) => env.authenticatedContext(uid, { email }).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'allowlist/gandalf@test.nl'), { admin: true });
    await setDoc(doc(c.firestore(), 'allowlist/friend@test.nl'), {});
    await setDoc(doc(c.firestore(), 'players/friend'), player({ name: 'Friend' }));
  });
});

describe('Bench v2 rules: a save follows on from the one that is here (16 Dec)', () => {
  const ref = () => doc(as('friend', 'friend@test.nl'), 'players/friend');
  const save = (rev, coins) => setDoc(ref(), player({ name: 'Friend', coins, ...(rev ? { rev } : {}) }));
  it('a save from before rev may be replaced; after that only by one made from it', async () => {
    await assertSucceeds(save({ id: 'a', was: null }, 1));
    await assertSucceeds(save({ id: 'b', was: 'a' }, 2));
    await assertSucceeds(save({ id: 'b', was: 'a' }, 2));   // sent twice: fine
    await assertFails(save({ id: 'c', was: 'a' }, 3));      // made from an older save
    await assertFails(save({ id: 'c', was: null }, 3));
    await assertFails(save({ id: 'c' }, 3));
    await assertFails(save(null, 3));                       // the old game, which sends no rev
    await assertSucceeds(save({ id: 'c', was: 'b' }, 4));
  });
  it('a strange rev is refused', async () => {
    await assertFails(save({ id: 5, was: null }, 1));
    await assertFails(save({ id: 'x'.repeat(41), was: null }, 1));
    await assertFails(save('a', 1));
  });
});

describe('Bench v2 rules: who may play (anyone with a Google account, Gandalf 2 Dec)', () => {
  it('a signed-in player can create their own player with 500 coins', async () => {
    await assertSucceeds(setDoc(doc(as('me', 'gandalf@test.nl'), 'players/me'), player()));
  });
  it('someone not on the admin list can make a player too', async () => {
    await assertSucceeds(setDoc(doc(as('x', 'stranger@test.nl'), 'players/x'), player()));
  });
  it('signed in without an email (not Google): nothing', async () => {
    await assertFails(setDoc(doc(env.authenticatedContext('anon').firestore(), 'players/anon'), player()));
  });
  it('signed out: nothing', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'players/friend')));
  });
  it('you can read your own admin entry (any capitals), not someone else’s, and never write one', async () => {
    const db = as('me', 'gandalf@test.nl');
    await assertSucceeds(getDoc(doc(db, 'allowlist/gandalf@test.nl')));
    await assertSucceeds(getDoc(doc(as('me', 'Gandalf@Test.nl'), 'allowlist/gandalf@test.nl')));
    await assertFails(getDoc(doc(db, 'allowlist/friend@test.nl')));
    await assertFails(setDoc(doc(as('x', 'stranger@test.nl'), 'allowlist/stranger@test.nl'), { admin: true }));
  });
});

describe('Bench v2 rules: only your own cards', () => {
  it('I can read and change mine', async () => {
    const db = as('friend', 'friend@test.nl');
    await assertSucceeds(getDoc(doc(db, 'players/friend')));
    await assertSucceeds(updateDoc(doc(db, 'players/friend'), { coins: 300 }));
  });
  it('I can not read or change someone else’s', async () => {
    const db = as('me', 'gandalf@test.nl');
    await assertFails(getDoc(doc(db, 'players/friend')));
    await assertFails(updateDoc(doc(db, 'players/friend'), { coins: 0 }));
    await assertFails(setDoc(doc(db, 'players/friend'), player()));
  });
  it('nobody can delete a player', async () => {
    await assertFails(deleteDoc(doc(as('friend', 'friend@test.nl'), 'players/friend')));
  });
  it('everything else is closed', async () => {
    await assertFails(setDoc(doc(as('friend', 'friend@test.nl'), 'other/x'), { a: 1 }));
  });
});

describe('Bench v2 rules: the shape of a player', () => {
  const mine = () => doc(as('me', 'gandalf@test.nl'), 'players/me');
  it('you start with exactly 500 coins', async () => {
    await assertFails(setDoc(mine(), player({ coins: 99999 })));
  });
  it('coins can not go below 0 or be a fraction', async () => {
    await assertSucceeds(setDoc(mine(), player()));
    await assertFails(updateDoc(mine(), { coins: -5 }));
    await assertFails(updateDoc(mine(), { coins: 1.5 }));
  });
  it('unknown fields are refused', async () => {
    await assertFails(setDoc(mine(), player({ admin: true })));
  });
  it('a name of 1 to 20 letters', async () => {
    await assertFails(setDoc(mine(), player({ name: '' })));
    await assertFails(setDoc(mine(), player({ name: 'x'.repeat(21) })));
  });
  it('the save version must be 2', async () => {
    await assertFails(setDoc(mine(), player({ saveVersion: 1 })));
  });
});

describe('Bench v2 rules: the card taken out of the game (js/app/recall.js)', () => {
  const mine = () => doc(as('friend', 'friend@test.nl'), 'players/friend');
  it('once a save keeps the backup, a tab on the old game can no longer write over it', async () => {
    await assertSucceeds(setDoc(mine(), player({ recalled: {} })));
    await assertFails(setDoc(mine(), player({ collection: { 'the-protector': 1 } })));
    await assertSucceeds(setDoc(mine(), player({ recalled: { at: 1, copies: [] } })));
  });
  it('the Market takes no copy of it', async () => {
    const listing = (cardId) => ({ slab: { cardId, grade: 9, finish: 'holo' }, seller: 'friend', sellerName: 'Friend', price: 100, at: 1, ends: 2, status: 'open' });
    await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'site/status'), { closed: false }); });
    await assertSucceeds(setDoc(doc(as('friend', 'friend@test.nl'), 'listings/new'), listing('protector')));
    await assertFails(setDoc(doc(as('friend', 'friend@test.nl'), 'listings/old'), listing('the-protector')));
  });
});

