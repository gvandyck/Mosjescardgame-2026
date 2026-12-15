// Bench v2: the Duure Booster's shiny Mosjes (Gandalf, 15 Dec 2026: "half are Mosjes"). A shiny last card (Holo, Confetti, Wavey)
// is a Mosje half the time, and that Mosje is a 10 half the time. Everything else, and every other pack, stays as it was.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/copies.js', 'js/app/store.js'];
function seeded(seed: number) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, localStorage: noop, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
const save: any = {}; ctx.MosjesSave = save;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const S = ctx.MosjesStore, C = ctx.MosjesCopies, duure = S.pack('duure');
const isMosje = (id: string) => S.card(id).kind === 'mosje';

/* Roll n packs with a last slot that is always shiny (the split is the same, only faster to measure). */
function shinies(packId: string, n: number, slot: any, opts?: any) {
  const pk = S.pack(packId), last = pk.slots.length - 1, keep = pk.slots[last], out: any[] = [];
  S.rng = seeded(7); pk.slots[last] = slot;
  for (let i = 0; i < n; i++) {
    const cards = Array.from(S.roll(packId, opts)) as any[];
    expect(new Set(cards.map((c) => c.id)).size).toBe(pk.slots.length);   // no card twice in one pack
    out.push(...cards.filter((c) => c.finish !== 'normal' && c.finish !== 'dubbel' && !S.card(c.id).foilOnly));
  }
  pk.slots[last] = keep;
  return out;
}
const share = (l: any[]) => l.filter((c) => isMosje(c.id)).length / l.length;
const tens = (finish: string, bestOf: number, tenPct: number, n = 40000) => {
  const rng = seeded(3), g: number[] = [];
  for (let i = 0; i < n; i++) g.push(C.gradeOf(C.rollScores(rng, finish, bestOf, tenPct)));
  return { ten: g.filter((x) => x === 10).length / n, min: Math.min(...g), avg: g.reduce((a, b) => a + b, 0) / n };
};

describe('The Duure Booster: half of the shiny cards are Mosjes', () => {
  it('both numbers are in packs.json, only on Duure; price and shiny chances as before', () => {
    expect(S.data.packs.filter((p: any) => p.shinyMosjePct !== undefined || p.shinyMosjeTenPct !== undefined).map((p: any) => p.id)).toEqual(['duure']);
    expect(duure).toMatchObject({ price: 500, bestOf: 2, shinyMosjePct: 50, shinyMosjeTenPct: 50 });
    expect(duure.slots[4]).toEqual({ holo: 25, confetti: 1 });
  });
  it('a Holo or Confetti is a Mosje half the time, all kinds of Mosjes by weight, no doubles', () => {
    const l = shinies('duure', 12000, { holo: 80, confetti: 19 });
    for (const f of ['holo', 'confetti']) expect(Math.abs(share(l.filter((c) => c.finish === f)) - 0.5), f).toBeLessThan(0.04);
    const count = (id: string) => l.filter((c) => c.id === id).length;
    const m = ctx.MOSJES_DECK.cards.filter((c: any) => c.kind === 'mosje'), sum = m.reduce((s: number, c: any) => s + S.weight(c.id), 0), n = l.filter((c) => isMosje(c.id)).length;
    m.forEach((c: any) => expect(Math.abs(count(c.id) / n - S.weight(c.id) / sum), c.id).toBeLessThan(0.02));
  }, 60000);
  it('a Wavey too', () => {
    const keep = S.data.waveyPct; S.data.waveyPct = 90;
    const l = shinies('duure', 4000, { holo: 0, confetti: 5 }).filter((c) => c.finish === 'wavey');
    S.data.waveyPct = keep;
    expect(l.length).toBeGreaterThan(3000);
    expect(Math.abs(share(l) - 0.5)).toBeLessThan(0.04);
  }, 60000);
  it('other packs, and a trader opening a Duure, keep the old split (about 1 in 10)', () => {
    for (const [id, opts] of [['obby-crew'], ['frosty'], ['free-weekly'], ['duure', { noDubbel: true }]] as any[]) {
      const s = share(shinies(id, 5000, { holo: 90, confetti: 5 }, opts));
      expect(s, id).toBeGreaterThan(0.05); expect(s, id).toBeLessThan(0.16);
    }
  }, 60000);
  it('the chance per card still adds up to 5 cards, and matches real rolls for the Mosjes', () => {
    const all = ctx.MOSJES_DECK.cards.filter((c: any) => !c.foilOnly), sum = (l: any[]) => l.reduce((s, c) => s + S.chance('duure', c.id), 0);
    expect(sum(all)).toBeCloseTo(5, 1);
    S.rng = seeded(11);
    let n = 0; const N = 20000;
    for (let i = 0; i < N; i++) n += S.roll('duure').filter((c: any) => isMosje(c.id)).length;
    expect(Math.abs(n / N - sum(all.filter((c: any) => c.kind === 'mosje')))).toBeLessThan(0.02);
  }, 60000);
});

describe('A shiny Mosje from a Duure is a 10 half the time', () => {
  it('only a Holo, Confetti or Wavey Mosje, only from a Duure', () => {
    const t = (pk: string, id: string, f: string) => S.tenPct(S.pack(pk), id, f), M = 'ming-natural';
    expect(['normal', 'holo', 'confetti', 'wavey', 'dubbel'].map((f) => t('duure', M, f))).toEqual([0, 50, 50, 50, 0]);
    expect([t('duure', 'rebouleh', 'holo'), t('duure', 'protector', 'holo'), t('obby-crew', M, 'holo'), t('frosty', M, 'wavey'), t('free-weekly', M, 'holo')]).toEqual([0, 0, 0, 0, 0]);
  });
  it('Holo and Confetti: 50%, never below their floor; a Wavey keeps its better chance; nothing gets worse', () => {
    for (const [f, floor] of [['holo', 8], ['confetti', 8.5], ['wavey', 9.5]] as any[]) {
      const old = tens(f, 2, 0), now = tens(f, 2, 50);
      expect(now.min, f).toBe(floor);
      expect(now.avg, f).toBeGreaterThan(old.avg - 0.01);
      if (f === 'wavey') { expect(now.ten).toBeGreaterThan(0.77); expect(now.ten).toBeLessThan(0.82); }
      else expect(Math.abs(now.ten - 0.5), f).toBeLessThan(0.015);
    }
  });
  it('without the rule the rolls are exactly as before', () => {
    const a = seeded(9), b = seeded(9);
    for (let i = 0; i < 200; i++) expect(C.rollScores(a, 'holo', 2, 0)).toEqual(C.rollScores(b, 'holo', 2));
  });
  it('opening real Duure packs (Store.open) gives those 10s; opening Eclipse packs does not', () => {
    const p: any = { packs: {}, collection: {}, copies: {} };
    Object.assign(ctx, { MosjesPacksOpened: { of: () => 0 }, MosjesOwned: { has: () => false }, MosjesLedger: { event: () => {} } });
    S.rng = seeded(21);
    const keepRoom = S.room; S.room = () => 1;
    const run = (id: string, n: number) => {
      const out: any[] = []; p.packs[id] = n;
      for (let i = 0; i < n; i++) { p.collection = {}; p.copies = {}; out.push(...S.open(id).cards.filter((c: any) => c.kind === 'mosje' && c.finish === 'holo')); }
      return out.filter((c) => C.gradeOf(c.scores) === 10).length / out.length;
    };
    save.me = () => p; save.changeMe = (fn: any) => fn(p);
    const d = run('duure', 9000), e = run('obby-crew', 15000);
    S.room = keepRoom;
    expect(d).toBeGreaterThan(0.43); expect(d).toBeLessThan(0.57);
    expect(e).toBeGreaterThan(0.05); expect(e).toBeLessThan(0.2);
  }, 60000);
});
