// The ObbyCasino's shared Dikke Sp*n table: firestore.rules for benchTables/spin, on the emulator. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField, serverTimestamp, Timestamp } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const t = (uid, id = 'spin') => doc(as(uid), 'benchTables/' + id);
const seat = (o = {}) => ({ name: 'Gandalf', pic: '', bets: { zero: 20 }, n: 0, ready: false, readyAt: null, at: serverTimestamp(), ...o });
const fresh = (uid, o = {}) => ({ v: 1, n: 0, at: -1, by: uid, spunAt: serverTimestamp(), last: {}, seats: { [uid]: seat() }, ...o });
const old = (o = {}) => ({ v: 1, n: 4, at: 3, by: 'gan', spunAt: Timestamp.fromMillis(Date.now() - 60000), last: {}, seats: {
  gan: seat({ n: 4, ready: true, readyAt: Timestamp.now(), at: Timestamp.now() }), san: seat({ name: 'Sander', n: 4, at: Timestamp.now() }) }, ...o });
const plant = (d, id = 'spin') => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'benchTables/' + id), d));
const turn = async (uid, o = {}) => ({ n: 5, at: 12, by: uid, spunAt: serverTimestamp(), last: (await getDoc(t('gan'))).data().seats, ...o });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: +(process.env.EMU_FS || 8080) } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('the shared table', () => {
  it('the first one sets it up, with only their own seat', async () => {
    await assertFails(setDoc(t('gan', 'other'), fresh('gan')));
    await assertFails(setDoc(t('gan'), fresh('gan', { n: 7 })));
    await assertFails(setDoc(t('gan'), fresh('gan', { seats: { gan: seat(), san: seat() } })));
    await assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'benchTables/spin'), fresh('gan')));
    await assertSucceeds(setDoc(t('gan'), fresh('gan')));
    await assertSucceeds(getDoc(t('san')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'benchTables/spin')));
    await assertFails(deleteDoc(t('gan')));
  });
  it('you write your own seat, for this round only', async () => {
    await plant(old());
    await assertSucceeds(updateDoc(t('san'), { 'seats.san': seat({ name: 'Sander', n: 4, ready: true, readyAt: serverTimestamp() }) }));
    await assertSucceeds(updateDoc(t('san'), { 'seats.san.at': serverTimestamp() }));
    await assertSucceeds(updateDoc(t('tom'), { 'seats.tom': seat({ name: 'Tom', n: 4 }) }));
    await assertFails(updateDoc(t('san'), { 'seats.gan': seat({ n: 4 }) }));
    await assertFails(updateDoc(t('san'), { 'seats.gan': deleteField() }));
    await assertFails(updateDoc(t('san'), { 'seats.san': seat({ n: 3 }) }));
    await assertFails(updateDoc(t('san'), { 'seats.san': seat({ n: 4, at: Timestamp.fromMillis(5) }) }));
    await assertFails(updateDoc(t('san'), { 'seats.san': seat({ n: 4, name: 'x'.repeat(21) }) }));
    await assertFails(updateDoc(t('san'), { 'seats.san': seat({ n: 4, coins: 5 }) }));
    await assertSucceeds(updateDoc(t('san'), { 'seats.san': deleteField() }));
  });
  it('Caribbean Stud has its own table, with a big number to shuffle by', async () => {
    await assertSucceeds(setDoc(t('gan', 'stud'), fresh('gan'))); await plant(old(), 'stud');
    const deal = async (at) => ({ n: 5, by: 'gan', spunAt: serverTimestamp(), last: (await getDoc(t('gan', 'stud'))).data().seats, at });
    await assertFails(updateDoc(t('gan', 'stud'), await deal(2147483647))); await assertSucceeds(updateDoc(t('gan', 'stud'), await deal(1234567890)));
    await assertSucceeds(updateDoc(t('gan', 'stud'), { 'seats.gan': seat({ n: 5, bets: { did: 1 } }) }));
  });
  it('a round is turned once, by somebody who is ready, and not faster than 5 seconds', async () => {
    await plant(old());
    await assertFails(updateDoc(t('san'), await turn('san')));                                      // not ready
    await assertFails(updateDoc(t('tom'), await turn('tom')));                                      // not at the table
    await assertFails(updateDoc(t('gan'), await turn('gan', { at: 25 })));
    await assertFails(updateDoc(t('gan'), await turn('gan', { n: 6 })));
    await assertFails(updateDoc(t('gan'), await turn('san')));
    await assertFails(updateDoc(t('gan'), await turn('gan', { last: {} })));                  // not the seats as they are
    await assertSucceeds(updateDoc(t('gan'), await turn('gan')));
    await assertFails(updateDoc(t('gan'), await turn('gan')));                                      // the backup phone comes too late
    await plant(old({ spunAt: Timestamp.now() }));
    await assertFails(updateDoc(t('gan'), await turn('gan')));
  });
});
