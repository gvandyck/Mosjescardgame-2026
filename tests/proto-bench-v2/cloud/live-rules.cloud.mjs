// Bench v2 friend matches: firestore.rules for benchMatches/{id} (14 Dec 2026), on the emulator.
// Only the two players read a match (an open invite: whoever has its id), the free seat is taken once, a move is only added
// at the end and in your own seat, giving up hands the other the win.
// Run: npm run test:bench-cloud   (another emulator port: EMU_FS=8585)
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const side = (name, o = {}) => ({ name, cards: { gym: 2 }, finishes: {}, look: {}, ...o });
const m = (uid, id = 'm1') => doc(as(uid), 'benchMatches/' + id);
const fresh = (uid, o = {}) => ({ v: 1, players: [uid], host: side('Gandalf'), guest: null, status: 'open', moves: [], state: '', turnOf: -1, turn: 0,
  winner: null, end: '', createdAt: serverTimestamp(), joinedAt: null, updatedAt: serverTimestamp(), ...o });
const playing = (o = {}) => ({ ...fresh('gan'), players: ['gan', 'san'], guest: side('Sander'), status: 'playing',
  createdAt: Timestamp.now(), joinedAt: Timestamp.now(), updatedAt: Timestamp.now(), ...o });
const joinPatch = (o = {}) => ({ players: ['gan', 'san'], guest: side('Sander'), status: 'playing', joinedAt: serverTimestamp(), updatedAt: serverTimestamp(), ...o });
const move = (p, n = 1) => ({ p, a: JSON.stringify({ type: 'endTurn', n }), v: 'dev' });
const movePatch = (moves, o = {}) => ({ moves, state: '{}', turnOf: 1, turn: 1, status: 'playing', winner: null, end: '', updatedAt: serverTimestamp(), ...o });
const giveUp = (winner) => ({ status: 'done', end: 'giveup', winner, turnOf: -1, updatedAt: serverTimestamp() });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: +(process.env.EMU_FS || 8080) } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('friend match rules: making and joining', () => {
  it('you make your own open invite, nothing else', async () => {
    await assertSucceeds(setDoc(m('gan'), fresh('gan')));
    await assertFails(setDoc(m('san', 'm2'), fresh('gan')));                                  // in someone else's name
    await assertFails(setDoc(m('gan', 'm3'), fresh('gan', { status: 'done', winner: 0 })));
    await assertFails(setDoc(m('gan', 'm4'), fresh('gan', { host: side('x'.repeat(21)) })));
    await assertFails(setDoc(m('gan', 'm5'), fresh('gan', { coins: 5 })));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'benchMatches/m6'), fresh('gan')));
  });
  it('who has the id reads an open invite; only the two players read a running game', async () => {
    await setDoc(m('gan'), fresh('gan'));
    await assertSucceeds(getDoc(m('tom')));
    await seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing()));
    await assertSucceeds(getDoc(m('san')));
    await assertFails(getDoc(m('tom')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'benchMatches/m1')));
  });
  it('you list your own games only', async () => {
    await seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing()));
    await assertSucceeds(getDocs(query(collection(as('san'), 'benchMatches'), where('players', 'array-contains', 'san'))));
    await assertFails(getDocs(query(collection(as('tom'), 'benchMatches'), where('players', 'array-contains', 'san'))));
    await assertFails(getDocs(collection(as('tom'), 'benchMatches')));
  });
  it('the free seat is taken once, by someone else, as themselves', async () => {
    await setDoc(m('gan'), fresh('gan'));
    await assertFails(updateDoc(m('gan'), joinPatch({ players: ['gan', 'gan'] })));
    await assertFails(updateDoc(m('san'), joinPatch({ players: ['gan', 'tom'] })));
    await assertFails(updateDoc(m('san'), joinPatch({ host: side('Hacked') })));
    await assertFails(updateDoc(m('san'), joinPatch({ joinedAt: Timestamp.fromMillis(5) })));   // the seed time is the database's
    await assertSucceeds(updateDoc(m('san'), joinPatch()));
    await assertFails(updateDoc(m('tom'), joinPatch({ players: ['gan', 'tom'] })));
  });
});

describe('friend match rules: playing', () => {
  beforeEach(() => seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing())));

  it('a move is added at the end, in your own seat', async () => {
    await assertFails(updateDoc(m('san'), movePatch([move(0)])));             // the other one's seat
    await assertFails(updateDoc(m('tom'), movePatch([move(1)])));             // not in this game
    await assertSucceeds(updateDoc(m('gan'), movePatch([move(0)])));
    await assertSucceeds(updateDoc(m('san'), movePatch([move(0), move(1, 2)])));
    await assertFails(updateDoc(m('gan'), movePatch([move(1, 2), move(0, 3), move(0, 4)])));   // history rewritten
    await assertFails(updateDoc(m('gan'), movePatch([move(0), move(1, 2)])));                  // nothing added
    await assertFails(updateDoc(m('gan'), movePatch([move(0)])));                              // taken back
    await assertFails(updateDoc(m('gan'), movePatch([move(0), move(1, 2), move(0, 3), move(0, 4)])));
    await assertFails(updateDoc(m('gan'), { ...movePatch([move(0), move(1, 2), move(0, 3)]), guest: side('Other') }));
  });
  it('two moves at the same number: the second is refused', async () => {
    await assertSucceeds(updateDoc(m('gan'), movePatch([move(0)])));
    await assertFails(updateDoc(m('gan'), movePatch([move(0, 99)])));
  });
  it('the last move may end the game, only in a way the game ends', async () => {
    await assertFails(updateDoc(m('gan'), movePatch([move(0)], { status: 'done', winner: 0, end: 'because' })));
    await assertFails(updateDoc(m('gan'), movePatch([move(0)], { winner: 0 })));
    await assertSucceeds(updateDoc(m('gan'), movePatch([move(0)], { status: 'done', winner: 0, end: 'ko', turnOf: -1 })));
    await assertFails(updateDoc(m('san'), movePatch([move(0), move(1)])));    // over is over
    await assertFails(updateDoc(m('san'), giveUp(0)));
  });
  it('giving up hands the other the win', async () => {
    await assertFails(updateDoc(m('san'), giveUp(1)));      // can't give yourself the win
    await assertFails(updateDoc(m('tom'), giveUp(0)));
    await assertSucceeds(updateDoc(m('san'), giveUp(0)));
    await assertFails(updateDoc(m('gan'), movePatch([move(0)])));
  });
  it('a long game still takes a move', async () => {
    const moves = Array.from({ length: 700 }, (_, i) => move(i % 2, i));
    await seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing({ moves })));
    await assertSucceeds(updateDoc(m('gan'), movePatch(moves.concat([move(0, 700)]), { state: 'x'.repeat(200000) })));
  });
  it('a running game is never deleted; an open invite or a week-old finished game is', async () => {
    await assertFails(deleteDoc(m('gan')));
    await seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing({ status: 'done' })));
    await assertFails(deleteDoc(m('gan')));
    await seed((db) => setDoc(doc(db, 'benchMatches/m1'), playing({ status: 'done', updatedAt: Timestamp.fromMillis(Date.now() - 8 * 86400000) })));
    await assertFails(deleteDoc(m('tom')));
    await assertSucceeds(deleteDoc(m('san')));
    await setDoc(m('gan', 'm2'), fresh('gan'));
    await assertFails(deleteDoc(m('san', 'm2')));
    await assertSucceeds(deleteDoc(m('gan', 'm2')));
  });
});

describe('friend match rules: an invite by name (the friend list)', () => {
  const byName = (o = {}) => fresh('gan', { players: ['gan', 'san'], toName: 'Sander', ...o });
  const take = (o = {}) => ({ guest: side('Sander'), status: 'playing', joinedAt: serverTimestamp(), updatedAt: serverTimestamp(), ...o });

  it('you invite one friend: both of you in it, their name with it', async () => {
    await assertSucceeds(setDoc(m('gan'), byName()));
    await assertFails(setDoc(m('gan', 'm2'), byName({ players: ['san', 'gan'] })));
    await assertFails(setDoc(m('gan', 'm3'), byName({ players: ['gan', 'gan'] })));
    await assertFails(setDoc(m('gan', 'm4'), byName({ players: ['gan', 'san', 'tom'] })));
    await assertFails(setDoc(m('gan', 'm5'), byName({ toName: 'x'.repeat(21) })));
    await assertFails(setDoc(m('gan', 'm6'), fresh('gan', { toName: 'Sander' })));   // a link invite has no name on it
  });
  it('only that friend reads it, takes it or says no', async () => {
    await setDoc(m('gan'), byName());
    await assertSucceeds(getDocs(query(collection(as('san'), 'benchMatches'), where('players', 'array-contains', 'san'))));
    await assertFails(getDoc(m('tom')));
    await assertFails(updateDoc(m('tom'), take({ players: ['gan', 'tom'] })));
    await assertFails(updateDoc(m('gan'), take()));                                  // not your own invite
    await assertFails(updateDoc(m('san'), take({ players: ['gan', 'tom'] })));
    await assertFails(deleteDoc(m('tom')));
    await assertSucceeds(updateDoc(m('san'), take()));
    await setDoc(m('gan', 'm2'), byName());
    await assertSucceeds(deleteDoc(m('san', 'm2')));
  });
  it('the second one to make the same rematch is refused', async () => {
    await assertSucceeds(setDoc(m('gan', 'x-r'), byName()));
    await assertFails(setDoc(m('san', 'x-r'), fresh('san', { players: ['san', 'gan'], toName: 'Gandalf' })));
  });
});

describe('friend match rules: who is online', () => {
  const here = (uid, who = uid) => doc(as(who), 'benchOnline/' + uid);
  it('you say it for yourself, at the database time; everyone signed in reads it', async () => {
    await assertSucceeds(setDoc(here('gan'), { at: serverTimestamp(), pic: '', frame: '' }));
    await assertSucceeds(setDoc(here('gan'), { at: serverTimestamp() }));
    await assertFails(setDoc(here('gan', 'san'), { at: serverTimestamp() }));
    await assertFails(setDoc(here('gan'), { at: Timestamp.fromMillis(Date.now() + 86400000) }));
    await assertFails(setDoc(here('gan'), { at: serverTimestamp(), name: 'x' }));
    await assertFails(setDoc(here('gan'), { at: serverTimestamp(), pic: 'x'.repeat(61) }));
    await assertSucceeds(getDocs(collection(as('san'), 'benchOnline')));
    await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), 'benchOnline')));
  });
});
