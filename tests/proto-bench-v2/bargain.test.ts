// Gandalf, 31 Dec 2026: from 100.000 coins on the shop bargains: a new offer every day, 1% to 10% lower, now and then a bad
// day at 70%, and the card's trend moves it a bit. js/market/bargain.js, and the real shop (js/market/local-service.js).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const load = (f: string, ctx: any) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, setTimeout });
ctx.window = ctx;
['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/prices.js', 'js/market/heat.js', 'js/market/bargain.js'].forEach((f) => load(f, ctx));
const B = ctx.MosjesBargain, C = ctx.MosjesMarketConfig, DAY = 86400000, NOON = Date.UTC(2027, 0, 10, 11);
const swing = C.swing.amount;
const year = (open: number) => { C.swing.amount = 0; try { return Array.from({ length: 3000 }, (_, i) => B.part('protector', 'wavey', NOON + i * DAY, open)); } finally { C.swing.amount = swing; } };
const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, bad = (l: number[]) => l.filter((x) => x === 0.7).length / l.length;

describe('the shop bargains from 100.000 coins', () => {
  it('pays 1% to 10% less, or 70% on a bad day, and nothing else', () => {
    const seen = new Set(year(1));
    for (const x of seen) expect(x === 0.7 || (x >= 0.9 && x <= 0.99), String(x)).toBe(true);
    expect(seen.has(0.7)).toBe(true); expect(seen.has(0.9)).toBe(true); expect(seen.has(0.95)).toBe(true); expect(seen.has(0.99)).toBe(true);
  });
  it('stays the same all day and changes with the day in Amsterdam', () => {
    const at = (h: number) => B.part('protector', 'wavey', Date.UTC(2027, 0, 10, h), 1.1);
    expect(new Set([0, 6, 12, 22].map(at)).size).toBe(1);
    expect(new Set(year(1).slice(0, 14)).size).toBeGreaterThan(4);
  });
  it('a card that is up gets better offers and fewer bad days than one that is down', () => {
    const up = year(1.3), flat = year(1), down = year(0.7);
    expect(bad(up)).toBeLessThan(0.04); expect(bad(flat)).toBeGreaterThan(0.07); expect(bad(flat)).toBeLessThan(0.13); expect(bad(down)).toBeGreaterThan(0.14); expect(bad(down)).toBeLessThan(0.22);
    expect(avg(up)).toBeGreaterThan(avg(flat)); expect(avg(flat)).toBeGreaterThan(avg(down));
  });
  it('leaves 100.000 and less alone, and never pays less than that for a dearer slab', () => {
    for (let i = 0; i < 60; i++) {
      const t = NOON + i * DAY, o = (n: number) => B.offer(n, 'protector', 'wavey', t, 1);
      expect(o(99999)).toBe(99999); expect(o(100000)).toBe(100000);
      expect(o(110000)).toBeGreaterThanOrEqual(100000);
      expect(o(3000000)).toBe(Math.floor(3000000 * B.part('protector', 'wavey', t, 1) + 1e-6));
    }
  });
});
