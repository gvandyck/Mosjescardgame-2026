// Bench v2 population report (Gandalf, 20 Dec 2026): firestore.rules for market/pop (js/market/fire-pop.js) and the one-time
// recount (prototypes/bench-v2/tools/count-pop.cjs). On the emulator.
// Run: npm run test:bench-cloud
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc, runTransaction } from 'firebase/firestore';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';

const P = 'demo-mosjes-bench', HOST = '127.0.0.1:8080';
let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
const read = async (path) => { let out; await env.withSecurityRulesDisabled(async (c) => { out = (await getDoc(doc(c.firestore(), path))).data(); }); return out; };
const run = (...args) => execFileSync('node', ['prototypes/bench-v2/tools/count-pop.cjs', ...args],
  { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, FIRESTORE_EMULATOR_HOST: HOST, GCLOUD_PROJECT: P } });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: P, firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(() => env.clearFirestore());

describe('market/pop: one tally, one card per write', () => {
  const ref = (u) => doc(as(u), 'market/pop');
  it('every player reads it; nobody signed out', async () => {
    await seed('market/pop', { cards: {} });
    await assertSucceeds(getDoc(ref('gan')));
    await assertFails(getDoc(doc(nobody(), 'market/pop')));
  });
  it('the first slab makes it, then each write changes one card', async () => {
    await assertFails(setDoc(ref('gan'), { cards: { a: { normal: { 8: 1 } }, b: { holo: { 9: 1 } } } }));   // two cards at once
    await assertFails(setDoc(ref('gan'), { cards: { a: { normal: { 8: 1 } } }, upTo: 5 }));
    await assertSucceeds(setDoc(ref('gan'), { cards: { a: { normal: { 8: 1 } } } }));
    await assertSucceeds(setDoc(ref('san'), { cards: { b: { holo: { '9.5': 1 } } } }, { merge: true }));
    await assertSucceeds(setDoc(ref('san'), { cards: { a: { normal: { 8: 2 } } } }, { merge: true }));
    await assertFails(setDoc(ref('san'), { cards: { a: { normal: { 8: 3 } }, b: { holo: { '9.5': 2 } } } }, { merge: true }));
    await assertFails(setDoc(ref('san'), { cards: {} }));   // wiping it is more than one card
    await assertFails(deleteDoc(ref('san')));
    expect((await read('market/pop')).cards).toEqual({ a: { normal: { 8: 2 } }, b: { holo: { '9.5': 1 } } });
  });
  it('the recount\'s mark stays, and no browser changes it', async () => {
    await seed('market/pop', { cards: { a: { normal: { 8: 1 } } }, upTo: 40 });
    await assertSucceeds(setDoc(ref('gan'), { cards: { a: { normal: { 8: 2 } } } }, { merge: true }));
    await assertFails(setDoc(ref('gan'), { upTo: 99 }, { merge: true }));
    await assertFails(setDoc(ref('gan'), { cards: { a: { normal: { 8: 3 } } } }));   // would drop the mark
  });
  it('a grading transaction can take a cert and count a slab together', async () => {
    await seed('market/certs', { n: 7 });
    await seed('market/pop', { cards: {} });
    const db = as('gan');
    await assertSucceeds(runTransaction(db, async (tx) => {
      const c = await tx.get(doc(db, 'market/certs')), p = await tx.get(doc(db, 'market/pop'));
      tx.set(doc(db, 'market/certs'), { n: c.data().n + 1 }, { merge: true });
      tx.set(doc(db, 'market/pop'), { cards: { gym: { holo: { 10: 1 } } } }, { merge: true });
      return p.exists();
    }));
  });
  it('while the game is shut nobody counts', async () => {
    await seed('site/status', { shut: true });
    await assertFails(setDoc(ref('gan'), { cards: { a: { normal: { 8: 1 } } } }));
  });
});

describe('count-pop.cjs: the one-time recount', () => {
  const TEN = { centering: 10, corners: 10, surface: 10, print: 10, v: 2 };
  const slab = (id, o) => Object.assign({ id, cardId: 'kannetje-melk', grade: 10, finish: 'normal', holo: false, scores: TEN, at: 1 }, o);
  beforeEach(async () => {
    await seed('market/certs', { n: 6, renumberedAt: 1 });
    await seed('players/anna', { name: 'Anna', coins: 5, slabs: [slab('s1', { cert: 1 }), slab('s2', { cert: 2, grade: 8.5, finish: 'holo', holo: true })],
      slabVault: { grading: [{ id: 's3', slab: slab('s3', { cert: 3, grade: 7 }), sent: 1, back: 2 }] } });
    await seed('players/bob', { name: 'Bob', coins: 5, slabs: [slab('s4', { cert: 4 })], recalled: { slabs: [slab('s5', { cert: 5, cardId: 'the-protector' })] } });
    await seed('stock/shelf1', slab('s6', { cert: 6, cardId: 'gym', grade: 9, finish: 'vissa', holo: true }));
  });
  it('a dry run writes nothing', async () => {
    expect(run()).toContain('Slabs counted: 5');
    expect(await read('market/pop')).toBeUndefined();
  });
  it('counts every slab that exists once, recalled ones not, up to the cert counter', async () => {
    await seed('market/pop', { cards: { stale: { normal: { 1: 99 } } } });
    expect(run('--yes')).toContain('Done');
    expect(await read('market/pop')).toEqual({ upTo: 6, cards: {
      'kannetje-melk': { normal: { 10: 2, 7: 1 }, holo: { '8.5': 1 } },
      gym: { wavey: { 9: 1 } } } });
  });
});
