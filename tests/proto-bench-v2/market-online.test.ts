// Bench v2 shared Slab Market (3 Dec 2026): the pure parts of the online market, no Firebase needed.
// - js/market/catch-up.js: the jobs as one catch-up step (shared by the local and the online world), when one is due,
//   and the Heat between two catch-ups.
// - js/market/fire-jobs.js: what goes into market/world, and the price line packed flat (Firestore has no nested arrays).
// The Firestore side itself runs on the emulator: tests/proto-bench-v2/cloud/ (npm run test:bench-cloud).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/deck.js', 'js/packs-data.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/bargain.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/clean.js', 'js/market/fire-mirror.js', 'js/market/fire-jobs.js', 'js/market/npcs-fire.js'];
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '' } });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesMarketJobs: J, MosjesMarketTime: T, MosjesMarketHeat: H, MosjesFire: F, MosjesMarketPrices: P } = ctx;
const HOUR = 3600e3;
function rng(seed = 1) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const WED = Date.UTC(2026, 11, 2, 11, 0, 0);   // Wed 2 Dec 2026, 12:00 in Amsterdam

describe('catch-up (the jobs without a server)', () => {
  it('a brand-new world: this week\'s 5 Daily Deals (with their day), a price point, the day open', () => {
    const s = F.blankWorld(WED), out = J.catchUp(s, WED, { rng: rng(1) });
    expect(out.deals).toHaveLength(3);
    out.deals.forEach((d: any) => { expect(d.week).toBe(T.dayKey(WED) + '#' + ctx.MosjesMarketConfig.deals.mix); expect(d.ends).toBe(T.nextDay(WED)); });
    expect(out.sampled).toBe(true);
    expect(s.dayKey).toBe('2026-12-02');
    expect(Object.keys(s.dayOpen)).toHaveLength(P.cards().length);
  });
  it('due: not right after a catch-up; yes after an hour, at midnight, on Monday, at a 6-hour price point', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(2) });
    expect(J.due(s, WED + 10 * 60e3)).toBe(false);
    expect(J.due(s, WED + HOUR)).toBe(true);
    const midnight = T.dayStart(WED + 24 * HOUR);
    s.lastTick = midnight - 1000; s.lastSample = midnight - 1000;
    expect(J.due(s, midnight + 1000)).toBe(true);
    expect(J.due(F.blankWorld(WED), WED)).toBe(true);   // no dayKey yet
  });
  it('running it twice at the same moment changes nothing (a second friend right after the first)', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(3) });
    J.catchUp(s, WED + 5 * HOUR, { rng: rng(4) });
    const before = JSON.stringify(s);
    const out = J.catchUp(s, WED + 5 * HOUR, { rng: rng(5) });
    expect(JSON.stringify(s)).toBe(before);
    expect(out.deals).toBeNull();
  });
  it('a new day: new deals and a Trending plan; the next day makes 5 new ones', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(6) });
    const first = s.deals.map((d: any) => d.id);
    const out = J.catchUp(s, T.nextDay(WED) + HOUR, { rng: rng(7) });
    expect(out.deals).toHaveLength(3);
    expect(out.deals.map((d: any) => d.id)).not.toEqual(first);
    expect(s.trendPlan.week).toBe(T.dayKey(T.nextDay(WED) + HOUR) + '#' + ctx.MosjesMarketConfig.deals.mix);
    expect(s.dealsWeek).toBe(T.weekKey(T.nextDay(WED) + HOUR));   // old weekly tabs see their own key: no reroll ping-pong
  });
  it('Heat between two catch-ups = the same recovery the next catch-up will write', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(8) });
    s.heat = H.applySale(s.heat, P.cards()[0].id, 'sell');
    const mid = J.heatNow(s, WED + 30 * 60e3);
    expect(mid[P.cards()[0].id]).toBeCloseTo(H.recover(s.heat, 0.5)[P.cards()[0].id], 10);
  });
});

describe('what the online world stores', () => {
  it('market/world holds no price line and no deals (they have their own documents)', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(9) });
    const d = F.worldDoc(s);
    expect(d.history).toBeUndefined();
    expect(d.deals).toBeUndefined();
    expect(Object.keys(d).sort()).toEqual(['bots', 'cert', 'dayKey', 'dayOpen', 'dealIds', 'dealsWeek', 'heat', 'lastSample', 'lastTick', 'offset', 'trendPlan', 'trending', 'v']);
  });
  it('the price line packs flat and back (Firestore has no arrays inside arrays)', () => {
    const h = { a: [[1, 1.02], [2, 0.98]], b: [] };
    const packed = F.packHistory(h);
    expect(packed).toEqual({ a: [1, 1.02, 2, 0.98], b: [] });
    expect(F.unpackHistory(packed)).toEqual(h);
    expect(F.unpackHistory(null)).toEqual({});
  });
});

describe('the market cycle (Gandalf, 6 Dec 2026: daily, faster gameplay)', () => {
  it("cycle 'day': new deals at the next midnight; a new deal mix rerolls the current day once; cycle 'week' still works", () => {
    const C = ctx.MosjesMarketConfig, s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(8) });
    const first = s.deals.map((d: any) => d.id);
    expect(J.catchUp(s, WED + 2 * HOUR, { rng: rng(9) }).deals).toBeNull();              // same day: same deals
    C.deals.mix += 1;
    try {
      expect(J.due(s, WED + 2 * HOUR + 1000)).toBe(true);
      const out = J.catchUp(s, WED + 2 * HOUR + 1000, { rng: rng(10) });                   // new mix: rerolled now
      expect(out.deals.map((d: any) => d.id)).not.toEqual(first);
      expect(out.deals.filter((d: any) => d.finish === 'confetti')).toHaveLength(1);
      s.trendPlan.times.forEach((t: number) => { expect(t).toBeLessThan(T.nextDay(WED)); });
    } finally { C.deals.mix -= 1; }
    C.cycle = 'week';
    try {
      const w = F.blankWorld(WED), out = J.catchUp(w, WED, { rng: rng(11) });
      out.deals.forEach((d: any) => { expect(d.ends).toBe(T.nextMonday(WED)); });
    } finally { C.cycle = 'day'; }
  });
  it('a bought Daily Deal is not replaced (Gandalf, 6 Dec): an old tab rolls other deals, the next catch-up brings the same day\'s back, the sold one still sold', () => {
    const s = F.blankWorld(WED);
    J.catchUp(s, WED, { rng: rng(12) });
    const today = s.deals.map((d: any) => d.id);
    expect(J.dealIds(WED + 5 * HOUR)).toEqual(today);              // what fire-jobs.js reads first
    s.deals[0].soldTo = 'coert'; s.deals[0].soldName = 'Coert';
    // A tab on older code wrote its own key and its own deals (the re-roll ping-pong).
    s.trendPlan.week = 'old-key'; s.deals = [{ id: 'dOLD1' }, { id: 'dOLD2' }, { id: 'dOLD3' }];
    s.deals.push(Object.assign({}, { id: today[0], soldTo: 'coert', soldName: 'Coert' }));   // the local world still has the sold one
    expect(J.due(s, WED + HOUR)).toBe(true);
    const out = J.catchUp(s, WED + HOUR, { rng: rng(13) });
    expect(out.deals.map((d: any) => d.id)).toEqual(today);       // same day: the same three deals, whatever the rng
    expect(out.deals[0].soldTo).toBe('coert');                    // and the sold one stays sold
    // A brand-new world on the same day makes the very same deals (another friend's catch-up).
    expect(J.catchUp(F.blankWorld(WED), WED + 3 * HOUR, { rng: rng(14) }).deals.map((d: any) => d.id)).toEqual(today);
    // The next day: three new ones.
    expect(J.dealIds(T.nextDay(WED) + HOUR)).not.toEqual(today);
  });
});
