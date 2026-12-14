// Bench v2 Daily spin (Gandalf, 4 Dec 2026; boosted 14 Dec): the prize table and its odds, the honest wheel, the day, the streak.
// Then once a day and the ledger entry: the real give() on a plain player object with the real coin ledger.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Date, Math });
ctx.globalThis = ctx;
ctx.window = ctx;
ctx.MosjesSave = {};
ctx.MosjesCopies = { add: (p: any, id: string, finish: string) => { (p.copies[id] ||= []).push({ finish }); } };
for (const f of ['sinks-config', 'ledger', 'wheel-rules', 'wheel']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/' + f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
}
const W = ctx.MosjesWheelRules, Wheel = ctx.MosjesWheel, L = ctx.MosjesLedger;
const player = () => ({ coins: 100, packs: {}, copies: {}, daily: {} } as any);
const inside = (v: any) => JSON.parse(JSON.stringify(v));   // out of the vm's own Object

/* A small seeded RNG (mulberry32), so the odds test is the same every run. */
function seeded(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* Which slice sits under the pointer after the wheel turned deg. */
const under = (deg: number) => { const at = ((((-deg) % 360) + 360) % 360) / 3.6; return W.segments().find((s: any) => at >= s.from && at < s.to); };

describe('Daily spin prize table', () => {
  it('is the "Fat" table Gandalf picked, and the odds add up to 100%', () => {
    const odds = Object.fromEntries(W.PRIZES.map((p: any) => [p.id, p.weight]));
    expect(inside(odds)).toEqual({ c50: 26, c100: 30, c200: 17, pack: 12, pack3: 6, duure: 3, holo: 4, jackpot: 2 });
    expect(W.PRIZES.reduce((a: number, p: any) => a + p.weight, 0)).toBe(100);
    expect([W.prize('c50').coins, W.prize('c100').coins, W.prize('c200').coins, W.prize('jackpot').coins]).toEqual([50, 100, 200, 1000]);
    expect(W.prize('pack')).toMatchObject({ kind: 'pack', pack: 'obby-crew', count: 1 });
    expect(W.prize('pack3')).toMatchObject({ kind: 'pack', pack: 'obby-crew', count: 3 });
    expect(W.prize('duure')).toMatchObject({ kind: 'pack', pack: 'duure', count: 1 });
    expect(W.meanValue()).toBeCloseTo(142, 5);
  });
  it('the wheel is honest: the slices of each prize are together exactly as wide as its chance', () => {
    const wide: Record<string, number> = {};
    for (const s of W.segments()) wide[s.id] = (wide[s.id] || 0) + s.size;
    for (const p of W.PRIZES) expect(wide[p.id]).toBeCloseTo(p.weight, 9);
    expect(W.segments().at(-1).to).toBeCloseTo(100, 9);
  });
  it('the rolls come out at those chances', () => {
    const rng = seeded(42), n = 200000, seen: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const p = W.pick(rng); seen[p.id] = (seen[p.id] || 0) + 1; }
    for (const p of W.PRIZES) expect(Math.abs(seen[p.id] / n * 100 - p.weight)).toBeLessThan(0.4);
  });
  it('the wheel stops with the rolled prize under the pointer, also right on a line', () => {
    const spots = [0, 0.999999];
    for (const s of W.segments()) spots.push(s.from / 100, (s.from + s.size / 2) / 100, s.to / 100 - 1e-7);
    for (let i = 0; i < 500; i++) spots.push(i / 500);
    for (const x of spots) { const r = W.roll(() => x); expect(under(W.angle(r.at, 6)).id).toBe(r.prize.id); }
  });
  it('counts down to midnight on your own clock', () => {
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 15, 0, 0)))).toBe('9:00:00');
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 23, 59, 58)))).toBe('0:00:02');
  });
  it('a Holo card is any card of the deck', () => {
    const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(W.holoCard(() => 0, cards)).toBe('a');
    expect(W.holoCard(() => 0.99, cards)).toBe('c');
    const weight = (id: string) => (id === 'a' ? 8 : 1);
    expect(W.holoCard(() => 0.79, cards, weight)).toBe('a');
    expect(W.holoCard(() => 0.81, cards, weight)).toBe('b');
  });
});

describe('Daily spin: once a day, the streak, the ledger', () => {
  it('one spin a day: locked for the rest of the day, free again the next day', () => {
    const p = player();
    expect(Wheel.give(p, W.prize('c50'), '2026-12-04')).toBe(true);
    expect(Wheel.give(p, W.prize('jackpot'), '2026-12-04')).toBe(false);
    expect(p.coins).toBe(150);
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-04', prize: 'c50', streak: 1 });
    expect(Wheel.give(p, W.prize('c100'), '2026-12-05')).toBe(true);
    expect(p.coins).toBe(250);
    expect(W.day(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(W.day(new Date(2026, 11, 5, 0, 0))).toBe('2026-12-05');
    expect([W.before('2027-01-01'), W.before('2026-03-01'), W.before('2026-03-30')]).toEqual(['2026-12-31', '2026-02-28', '2026-03-29']);
  });
  it('coins go through the ledger as "spin"; packs and Holos are no coin entry', () => {
    const p = player(), day = L.day(L.now());
    Wheel.give(p, W.prize('jackpot'), '2026-12-04');
    Wheel.give(p, W.prize('pack3'), '2026-12-05');
    Wheel.give(p, W.prize('duure'), '2026-12-06');
    Wheel.give(p, W.prize('holo'), '2026-12-07', 'dj-8020');
    expect(p.coins).toBe(1100);
    expect(inside(p.ledger.days[day])).toEqual({ in: 1000, out: 0, by: { spin: 1000 } });
    expect(inside(p.packs)).toEqual({ 'obby-crew': 3, duure: 1 });
    expect(inside(p.copies)).toEqual({ 'dj-8020': [{ finish: 'holo' }] });
  });
  it('the 7th day in a row gives a free Duure pack on top; a missed day starts again', () => {
    const p = player();
    for (let d = 1; d <= 6; d++) Wheel.give(p, W.prize('c50'), '2026-12-0' + d);
    expect(p.daily.wheel.streak).toBe(6);
    expect(p.packs.duure).toBeUndefined();
    expect(W.lit(p.daily.wheel, '2026-12-07')).toBe(6);
    Wheel.give(p, W.prize('c50'), '2026-12-07');
    expect(inside(p.daily.wheel)).toEqual({ day: '2026-12-07', prize: 'c50', streak: 7, bonus: true });
    expect(p.packs.duure).toBe(1);
    expect(W.lit(p.daily.wheel, '2026-12-07')).toBe(7);
    expect(W.lit(p.daily.wheel, '2026-12-08')).toBe(0);
    Wheel.give(p, W.prize('c50'), '2026-12-08');
    expect([p.daily.wheel.streak, W.lit(p.daily.wheel, '2026-12-08'), p.packs.duure]).toEqual([8, 1, 1]);
    for (let d = 9; d <= 14; d++) Wheel.give(p, W.prize('c50'), '2026-12-' + String(d).padStart(2, '0'));
    expect(p.packs.duure).toBe(2);
    Wheel.give(p, W.prize('c50'), '2026-12-16');   // the 15th was missed
    expect(p.daily.wheel.streak).toBe(1);
  });
  it('a spin saved before the streak counts as one day', () => {
    const p = player();
    p.daily.wheel = { day: '2026-12-13', prize: 'c10' };
    Wheel.give(p, W.prize('c50'), '2026-12-14');
    expect(p.daily.wheel.streak).toBe(2);
  });
});
