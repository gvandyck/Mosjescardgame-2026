// What one player must not be able to write for everyone else (security fixes, 8 Dec 2026): what Daggoe asks and gives,
// a world that stops the Market, a grade report that is not numbers. Emulator only. Run: npm run test:bench-cloud
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';

let env;
const as = (uid) => env.authenticatedContext(uid, { email: uid + '@test.nl', email_verified: true }).firestore();
/* The market clock stands on Saturday 12 Dec 2026, 20:00 in Amsterdam (Daggoe is in town all weekend), whatever today is. */
const SAT = Date.UTC(2026, 11, 12, 19), DAY = 86400000;
const WEEK = Math.floor((Math.floor(SAT / DAY) + 3) / 7);
const seed = (path, data) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), data));
const OFFSET = Math.round(SAT - Date.now());   // one value: a player's write may not change the clock
const world = (extra) => ({ v: 1, offset: OFFSET, lastTick: 1, heat: {}, bots: false, cert: 90000,
  dealIds: ['a', 'b'], trendPlan: { week: '2026-12-09#6', times: [] }, ...extra });
const put = (uid, path, data) => setDoc(doc(as(uid), path), data);

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-mosjes-bench',
    firestore: { rules: readFileSync('prototypes/bench-v2/firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
afterAll(() => env && env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed('market/world', world());
  await seed('allowlist/boss@test.nl', { admin: false });
  await seed('players/mal', { name: 'Mal', coins: 500, saveVersion: 2, slabs: [] });
});

const RIGGED = { week: WEEK, requests: [{ kind: 'finish', label: '1 slab', count: 1, minGrade: 1, finishes: ['normal'], cards: ['gym'], minValue: 0, prize: 'protector' }] };

describe('what Daggoe asks and gives', () => {
  it('a player cannot set it, also not while he is in town', async () => {
    await assertFails(put('mal', 'ruilVisits/' + WEEK, RIGGED));
  });
  it('the owner’s game puts it up, days ahead too, once', async () => {
    await seed('market/world', world({ offset: OFFSET - 2 * DAY }));
    await assertSucceeds(put('boss', 'ruilVisits/' + WEEK, RIGGED));
    await assertFails(put('boss', 'ruilVisits/' + WEEK, RIGGED));
  });
  it('players see it only while he is in town', async () => {
    await seed('ruilVisits/' + WEEK, RIGGED);
    await assertSucceeds(getDoc(doc(as('mal'), 'ruilVisits/' + WEEK)));
    await assertFails(getDoc(doc(as('mal'), 'ruilVisits/' + (WEEK + 1))));
    await seed('market/world', world({ offset: OFFSET - 2 * DAY }));
    await assertFails(getDoc(doc(as('mal'), 'ruilVisits/' + WEEK)));
    await assertSucceeds(getDoc(doc(as('boss'), 'ruilVisits/' + WEEK)));
  });
});

describe('one player cannot stop the Market through the shared world', () => {
  const update = (extra) => put('mal', 'market/world', world({ lastTick: 2, ...extra }));
  it('broken parts are refused', async () => {
    await assertFails(update({ dealIds: 5 }));
    await seed('market/world', world({ trendPlan: null }));   // no deals yet, so only the shape can refuse these
    await assertFails(update({ trendPlan: 5 }));
    await assertFails(update({ trendPlan: { week: 5, times: [] } }));
    await assertSucceeds(update({ trendPlan: null }));
  });
  it('a made-up deal number does not lock everyone else out', async () => {
    await seed('market/world', world({ trendPlan: { week: '2026-12-09#999', times: [] } }));
    await assertSucceeds(update({}));
  });
  it('a broken world that is already there can be mended', async () => {
    await seed('market/world', world({ trendPlan: 5 }));
    await assertSucceeds(update({}));
  });
  it('a tab on older deals still cannot take them back', async () => {
    await assertFails(update({ trendPlan: { week: '2026-12-09#5', times: [] } }));
  });
});

describe('grade reports are numbers', () => {
  const SCORES = { centering: 9, corners: 9.5, surface: 10, print: 8, v: 3 };
  const list = (id, scores) => put('mal', 'listings/' + id, { seller: 'mal', sellerName: 'Mal', price: 100, at: 1, ends: SAT + DAY, status: 'open',
    slab: { id: 's', cardId: 'gym', grade: 9, finish: 'normal', ...(scores === undefined ? {} : { scores }) } });
  it('a listing with text or an impossible number in it is refused', async () => {
    await assertFails(list('a', { ...SCORES, corners: '<b>x</b>' }));
    await assertFails(list('b', { ...SCORES, print: 99 }));
    await assertFails(list('c', 'x'));
    await assertSucceeds(list('d', SCORES));
    await assertSucceeds(list('e', undefined));
  });
  it('a sale needs a real time, or it pushes the real ones out of view', async () => {
    const sale = (t) => {
      const db = as('mal'), b = writeBatch(db);
      b.set(doc(db, 'sales/Qx' + String(t).length), { kind: 'quick', ref: 'x' + String(t).length, seller: 'mal', buyer: 'market', price: 1, cardId: 'gym', grade: 9, t });
      return b.commit();
    };
    await assertFails(sale('zzzzzzzz'));
    await assertSucceeds(sale(SAT));
  });
});
