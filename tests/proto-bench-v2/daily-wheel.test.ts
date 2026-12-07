// Bench v2 Daily spin (Gandalf, 4 Dec 2026): the prize table and its odds, the day, the countdown, where the wheel stops.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Date, Math });
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/wheel-rules.js'), 'utf8'), ctx, { filename: 'wheel-rules.js' });
const W = ctx.MosjesWheelRules;

/* A small seeded RNG (mulberry32), so the odds test is the same every run. */
function seeded(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

describe('Daily spin prize table', () => {
  it('has the prizes Gandalf picked, and the odds add up to 100%', () => {
    const odds = Object.fromEntries(W.PRIZES.map((p: any) => [p.id, p.weight]));
    expect(odds).toEqual({ c10: 25, c20: 25, c30: 20, c50: 12, pack: 10, c200: 4, holo: 4 });
    expect(W.PRIZES.reduce((a: number, p: any) => a + p.weight, 0)).toBe(100);
    expect(W.prize('pack')).toMatchObject({ kind: 'pack', pack: 'obby-crew' });
    expect(W.meanCoins()).toBeCloseTo(27.5, 5);
  });
  it('mostly 10 to 50 coins (82%), sometimes a pack (10%), rarely 200 or a Holo (4% each)', () => {
    const rng = seeded(42), n = 200000, seen: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const p = W.pick(rng); seen[p.id] = (seen[p.id] || 0) + 1; }
    for (const p of W.PRIZES) expect(Math.abs(seen[p.id] / n * 100 - p.weight)).toBeLessThan(0.4);
  });
  it('a roll lands on the slice its number says (the edges)', () => {
    const at = (x: number) => W.pick(() => x).id;
    expect([at(0), at(0.2499), at(0.25), at(0.3699), at(0.37), at(0.62), at(0.66), at(0.86), at(0.96), at(0.99999)])
      .toEqual(['c10', 'c10', 'c50', 'c50', 'c20', 'holo', 'c30', 'pack', 'c200', 'c200']);
  });
  it('one spin a day: locked for the rest of the day, free again the next day', () => {
    const w = { day: '2026-12-04', prize: 'c10' };
    expect(W.ready(undefined, '2026-12-04')).toBe(true);
    expect(W.ready(w, '2026-12-04')).toBe(false);
    expect(W.ready(w, '2026-12-05')).toBe(true);
    expect(W.day(new Date(2026, 11, 4, 23, 59))).toBe('2026-12-04');
    expect(W.day(new Date(2026, 11, 5, 0, 0))).toBe('2026-12-05');
  });
  it('counts down to midnight on your own clock', () => {
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 15, 0, 0)))).toBe('9:00:00');
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 23, 59, 58)))).toBe('0:00:02');
    expect(W.clock(W.msToMidnight(new Date(2026, 11, 4, 0, 0, 0)))).toBe('24:00:00');
  });
  it('the wheel stops with the won slice under the pointer at the top', () => {
    const s = 360 / W.PRIZES.length;
    W.PRIZES.forEach((_: any, i: number) => {
      const end = ((W.angle(i, 6, 0.5) % 360) + 360) % 360;
      const under = Math.floor((((360 - end) % 360) + 360) % 360 / s);   // which slice sits at 0° after the turn
      expect(under).toBe(i);
    });
  });
  it('a Holo card is any card of the deck', () => {
    const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(W.holoCard(() => 0, cards)).toBe('a');
    expect(W.holoCard(() => 0.99, cards)).toBe('c');
    // by pull weight, like a pack: a card with weight 8 of 10 takes 80% of the rolls
    const weight = (id: string) => (id === 'a' ? 8 : 1);
    expect(W.holoCard(() => 0.79, cards, weight)).toBe('a');
    expect(W.holoCard(() => 0.81, cards, weight)).toBe('b');
  });
});
