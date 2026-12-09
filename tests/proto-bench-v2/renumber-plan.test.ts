// Bench v2 (Gandalf, 8 Dec 2026): the once-only renumber of old slabs (prototypes/bench-v2/tools/renumber-plan.cjs):
// no cert twice, the copies of one slab agree, old 10s numbered oldest first, given numbers kept, a second run changes nothing.
import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';

const { plan, idTime, madeAt } = createRequire(import.meta.url)('../../prototypes/bench-v2/tools/renumber-plan.cjs');

const T = Date.parse('2026-12-01T12:00:00Z'), H = 3600e3;
const sid = (hours: number, tail = 'abcd') => 's' + (T + hours * H).toString(36) + tail;
const TEN = { centering: 10, corners: 10, surface: 10, print: 10, v: 2 };
const NINE = { centering: 9, corners: 10, surface: 10, print: 10, v: 2 };
const slab = (id: string, o: any = {}) => Object.assign({ id, cardId: 'kannetje-melk', grade: 10, finish: 'normal', holo: false, scores: TEN, cert: 1, at: T + 100 * H }, o);

/* Two players with the same certs (the bug), a listed slab, a shelf slab with an undo-able neighbour, a grading card. */
function world() {
  const anna1 = slab(sid(1)), anna2 = slab(sid(5), { cert: 1 }), annaHolo = slab(sid(2), { finish: 'holo', holo: true }),
    annaOld = { id: sid(3), cardId: 'kannetje-melk', grade: 10, holo: true, scores: TEN, cert: 1, at: T + 3 * H },   // no `finish`: Holo
    annaConfetti = slab(sid(4), { finish: 'confetti', holo: true, topper: { no: 1, of: 1 } });
  const bob1 = slab(sid(0)), bobNine = slab(sid(6), { grade: 9, scores: NINE, cert: 2 });
  const shelved = { cardId: 'kannetje-melk', grade: 10, finish: 'normal', holo: false, scores: TEN, cert: 90001, at: T + 9 * H, inAt: T + 10 * H, owner: 'bot:npc-bas' };
  const boughtBack = Object.assign({}, shelved, { cardId: 'gym', grade: 9, scores: NINE, cert: 90002 });
  const bought = Object.assign(slab('shop7', { cardId: 'gym', grade: 9, scores: NINE, cert: 90002, at: T + 20 * H }), { undo: { kind: 'market', ref: 'shop7', back: boughtBack } });
  const listed = Object.assign({}, annaHolo, { listing: 'L1' });
  return {
    players: [
      { id: 'anna', data: { name: 'Anna', slabs: [anna1, anna2, listed, annaOld, annaConfetti],
        slabVault: { cert: 0, grading: [{ id: sid(8), slab: slab(sid(8)) }] } } },
      { id: 'bob', data: { name: 'Bob', slabs: [bob1, bobNine, bought] } }
    ],
    stock: [{ id: 'xYz123', data: shelved }],
    listings: [{ id: 'L1', data: { slab: annaHolo, seller: 'anna', status: 'open' } }],
    sales: [{ id: 'Sshop7', data: { ref: 'shop7', buyer: 'bob', shelf: boughtBack } }],
    profiles: [{ id: 'anna', data: { showcase: [{ cardId: 'kannetje-melk', grade: 10, finish: 'confetti', cert: 1, scores: TEN }] } }],
    toppers: [{ id: 'kannetje-melk_confetti', data: { finish: 'confetti', list: [sid(4)] } }],
    certs: null as any
  };
}

/* The plan, applied: the same changes the tool writes. */
function apply(db: any, p: any) {
  const next = structuredClone(db);
  const col: any = { players: next.players, stock: next.stock, listings: next.listings, sales: next.sales, benchProfiles: next.profiles };
  p.changes.forEach((c: any) => {
    let node = col[c.col].find((d: any) => d.id === c.id).data;
    c.path.forEach((k: any) => { node = node[k]; });
    if (c.cert !== undefined) node.cert = c.cert;
    if (c.no !== undefined) { if (c.col === 'benchProfiles') node.no = c.no; else node.topper = { no: c.no, of: c.no }; }
  });
  Object.entries(p.toppers).forEach(([id, data]) => {
    next.toppers = next.toppers.filter((t: any) => t.id !== id).concat({ id, data: structuredClone(data) });
  });
  if (p.certs) next.certs = p.certs;
  return next;
}
const anna = (db: any) => db.players[0].data.slabs;
const bob = (db: any) => db.players[1].data.slabs;
const everySlab = (db: any) => anna(db).concat(bob(db), db.players[0].data.slabVault.grading.map((g: any) => g.slab), db.stock.map((s: any) => s.data));

describe('when a slab was made', () => {
  it('its id says it; `at` is overwritten when a slab is bought, so the earlier one wins', () => {
    expect(idTime(sid(1))).toBe(T + H);
    expect(idTime('n-bot:npc-bas-20800')).toBe(0);
    expect(idTime('AbCdEfGhIjKlMnOpQrSt')).toBe(0);   // a Firestore id
    expect(madeAt({ sid: sid(1), slab: { at: T + 50 * H } })).toBe(T + H);
    expect(madeAt({ sid: 'xYz', slab: { at: T + 9 * H, inAt: T + 10 * H } })).toBe(T + 9 * H);
    expect(madeAt({ sid: 'n-bot:npc-bas-20800', slab: {} })).toBe(20800 * 86400000);
  });
});

describe('the first run', () => {
  const db = world(), p = plan(db, 999), after = apply(db, p);

  it('every slab has its own cert, 1 upwards, oldest first', () => {
    const certs = everySlab(after).map((s: any) => s.cert).sort((a: number, b: number) => a - b);
    expect(certs).toEqual(certs.map((_: number, i: number) => i + 1));
    expect(bob(after)[0].cert).toBe(1);   // Bob's slab is the oldest
    expect(anna(after)[0].cert).toBe(2);
    expect(p.certs).toEqual({ n: certs.length, renumberedAt: 999 });
    expect(p.report.sharingACert).toBeGreaterThan(0);
  });
  it('the copies of one slab agree: listing, showcase, undo and sale row', () => {
    expect(after.listings[0].data.slab.cert).toBe(anna(after)[2].cert);
    expect(after.profiles[0].data.showcase[0]).toMatchObject({ cert: anna(after)[4].cert, no: 1 });
    expect(bob(after)[2].undo.back.cert).toBe(bob(after)[2].cert);
    expect(after.sales[0].data.shelf).toEqual(bob(after)[2].undo.back);   // the rules compare these two on an undo
  });
  it('old Normal and Holo 10s get a No. per card and version, oldest first; also on the shelf', () => {
    expect(bob(after)[0].topper.no).toBe(1);
    expect(anna(after)[0].topper.no).toBe(2);
    expect(anna(after)[1].topper.no).toBe(3);
    expect(after.stock[0].data.topper.no).toBe(4);
    expect([anna(after)[2].topper.no, anna(after)[3].topper.no]).toEqual([1, 2]);   // Holo, one of them without a `finish`
    expect(after.listings[0].data.slab.topper.no).toBe(1);
    expect(after.toppers.find((t: any) => t.id === 'kannetje-melk_holo').data).toEqual({ finish: 'holo', list: [sid(2), sid(3)] });
  });
  it('a given number stays; a 9 and a card still at the grader get none', () => {
    expect(anna(after)[4].topper).toEqual({ no: 1, of: 1 });
    expect(Object.keys(p.toppers).sort()).toEqual(['kannetje-melk_holo', 'kannetje-melk_normal']);
    expect(bob(after)[1].topper).toBeUndefined();
    expect(after.players[0].data.slabVault.grading[0].slab.topper).toBeUndefined();
  });
  it('a second run changes nothing', () => {
    const again = plan(after, 5000);
    expect([again.changes, again.toppers, again.certs]).toEqual([[], {}, null]);
  });
});

describe('a later run, after an old tab wrote a double', () => {
  it('only the double gets a new cert, past the counter', () => {
    const db = world(), first = apply(db, plan(db, 999)), n = first.certs.n;
    const double = slab(sid(30), { grade: 9, scores: NINE, cert: 1 });
    first.players[1].data.slabs.push(double);
    const p = plan(first, 5000);
    expect(p.changes).toEqual([{ col: 'players', id: 'bob', path: ['slabs', 3], cert: n + 1 }]);
    expect(p.certs).toEqual({ n: n + 1, renumberedAt: 999 });
  });
});

describe('a sold listing the seller has not collected yet', () => {
  it('is one slab, the buyer’s: one cert, one No.', () => {
    const s = slab(sid(1));
    const db = { players: [{ id: 'anna', data: { name: 'A', slabs: [Object.assign({}, s, { listing: 'L9' })] } }, { id: 'bob', data: { name: 'B', slabs: [Object.assign({}, s, { at: T + 40 * H })] } }],
      stock: [], listings: [{ id: 'L9', data: { slab: s, seller: 'anna', buyer: 'bob', status: 'sold' } }], sales: [], profiles: [], toppers: [], certs: null };
    const p = plan(db, 1), after: any = apply(db, p);
    expect(p.report.slabs).toBe(1);
    expect(after.players.map((x: any) => [x.data.slabs[0].cert, x.data.slabs[0].topper.no])).toEqual([[1, 1], [1, 1]]);
    expect(after.listings[0].data.slab.cert).toBe(1);
  });
});

describe('Traded Slabs from the Weekend Trader (9 Dec)', () => {
  it('get a No. on their own list, oldest first, never touching the list of the plain card', () => {
    const traded = (id: string) => slab(id, { cardId: 'jeffrey-maple', finish: 'wavey', holo: true, ruil: { week: 2971, at: T } });
    const plain = slab(sid(1), { cardId: 'jeffrey-maple', finish: 'wavey', holo: true, topper: { no: 1, of: 1 } });
    const db = { players: [{ id: 'anna', data: { name: 'A', slabs: [plain, traded(sid(9))] } }, { id: 'bob', data: { name: 'B', slabs: [traded(sid(4))] } }],
      stock: [], listings: [], sales: [], profiles: [], toppers: [{ id: 'jeffrey-maple_vissa', data: { finish: 'vissa', list: [sid(1)] } }], certs: null as any };
    const p = plan(db, 1), after: any = apply(db, p);
    expect(after.players[1].data.slabs[0].topper.no).toBe(1);   // bob's, the older
    expect(after.players[0].data.slabs[1].topper.no).toBe(2);
    expect(after.players[0].data.slabs[0].topper.no).toBe(1);   // the plain Wavey keeps its own No. 1
    expect(after.toppers.find((t: any) => t.id === 'jeffrey-maple_ruil_vissa').data).toEqual({ finish: 'vissa', list: [sid(4), sid(9)] });
    expect(after.toppers.find((t: any) => t.id === 'jeffrey-maple_vissa').data.list).toEqual([sid(1)]);
    expect(plan(after, 2).changes).toEqual([]);   // a second run changes nothing
  });
});
