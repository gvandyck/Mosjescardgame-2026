// Bench v2 (Gandalf, 8 Dec 2026): the renumber tool itself (prototypes/bench-v2/tools/renumber-slabs.cjs) on the emulator:
// a dry run writes nothing, it refuses while the game is open, then does it once; a second run changes nothing.
// Run: npm run test:bench-cloud
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const P = 'demo-mosjes-bench', HOST = '127.0.0.1:8080';
let env;
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
/* The typed document, as the database keeps it. */
const typed = async (path) => (await (await fetch(`http://${HOST}/v1/projects/${P}/databases/(default)/documents/${path}`, { headers: { Authorization: 'Bearer owner' } })).json());
const run = (...args) => execFileSync('node', ['prototypes/bench-v2/tools/renumber-slabs.cjs', ...args],
  { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, FIRESTORE_EMULATOR_HOST: HOST, GCLOUD_PROJECT: P } });

const T = Date.parse('2026-12-01T12:00:00Z');
const sid = (h) => 's' + (T + h * 3600e3).toString(36) + 'abcd';
const TEN = { centering: 10, corners: 10, surface: 10, print: 10, v: 2 };
const slab = (id, o) => Object.assign({ id, cardId: 'kannetje-melk', grade: 10, finish: 'normal', holo: false, scores: TEN, cert: 1, at: T }, o);

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: P, firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
  await env.clearFirestore();
  await seed('players/anna', { name: 'Anna', coins: 12.5, slabs: [slab(sid(2)), slab(sid(3))], slabVault: { featured: sid(2), grading: [{ id: sid(4), slab: slab(sid(4)), sent: 1, back: 2 }] } });
  await seed('players/bob', { name: 'Bob', coins: 5, slabs: [slab(sid(1))] });
  await seed('stock/shelf1', { cardId: 'gym', grade: 9, finish: 'holo', holo: true, scores: TEN, cert: 90001, at: T, inAt: T });
  await seed('benchProfiles/anna', { name: 'Anna', showcase: [{ cardId: 'kannetje-melk', grade: 10, finish: 'normal', cert: 1, scores: TEN }] });
});
afterAll(() => env && env.cleanup());

const certs = async () => {
  const [anna, bob, shelf] = await Promise.all(['players/anna', 'players/bob', 'stock/shelf1'].map(typed));
  const of = (v) => v.mapValue.fields.cert.integerValue;
  return [...anna.fields.slabs.arrayValue.values.map(of), of(anna.fields.slabVault.mapValue.fields.grading.arrayValue.values[0].mapValue.fields.slab),
    ...bob.fields.slabs.arrayValue.values.map(of), shelf.fields.cert.integerValue].map(Number);
};

describe('renumber-slabs.cjs', () => {
  it('a dry run reads and writes nothing', async () => {
    const out = run();
    expect(out).toContain('Dry run: nothing changed');
    expect(out).toContain('10s that get a No.: 3');
    expect(await certs()).toEqual([1, 1, 1, 1, 90001]);
    expect((await typed('market/certs')).error.code).toBe(404);
  });
  it('refuses while the game is open', async () => {
    expect(() => run('--yes')).toThrow(/The game is open/);
    expect(await certs()).toEqual([1, 1, 1, 1, 90001]);
  });
  it('shut: every slab its own cert, old 10s numbered, nothing else touched', async () => {
    await seed('site/status', { shut: true });
    expect(run('--yes')).toContain('Done:');
    const all = await certs();
    expect([...all].sort()).toEqual([1, 2, 3, 4, 5]);
    const anna = (await typed('players/anna')).fields, bob = (await typed('players/bob')).fields;
    const no = (v) => v.mapValue.fields.topper.mapValue.fields.no.integerValue;
    expect([no(bob.slabs.arrayValue.values[0]), no(anna.slabs.arrayValue.values[0]), no(anna.slabs.arrayValue.values[1])]).toEqual(['1', '2', '3']);
    expect([anna.name.stringValue, anna.coins.doubleValue, anna.slabVault.mapValue.fields.featured.stringValue]).toEqual(['Anna', 12.5, sid(2)]);
    expect((await typed('toppers/kannetje-melk_normal')).fields.list.arrayValue.values.map((v) => v.stringValue)).toEqual([sid(1), sid(2), sid(3)]);
    expect((await typed('market/certs')).fields.n.integerValue).toBe('5');
    const shown = (await typed('benchProfiles/anna')).fields.showcase.arrayValue.values[0].mapValue.fields;
    expect([Number(shown.cert.integerValue), shown.no.integerValue]).toEqual([all[0], '2']);
  });
  it('a second run changes nothing', async () => {
    const before = [await typed('players/anna'), await typed('market/certs'), await typed('toppers/kannetje-melk_normal')];
    expect(run('--yes')).toContain('Nothing to change.');
    expect([await typed('players/anna'), await typed('market/certs'), await typed('toppers/kannetje-melk_normal')]).toEqual(before);
  });
});
