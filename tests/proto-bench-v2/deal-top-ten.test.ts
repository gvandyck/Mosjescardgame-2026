// Gandalf, 21 Dec 2026: the computer may sell a top-version 10 (Wavey, Confetti or Fuzzy) as a Daily Deal, "but rarely":
// about once a week, in place of the day's Confetti deal. On every other day the deals (and their ids) stay exactly as before.
// Loads the real browser files into a vm, like booster-loop.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js',
  'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/offers.js', 'js/market/catch-up.js'];
const DAY = 24 * 3600e3;
const TOP = ['wavey', 'confetti', 'dubbel'];

function load() {
  const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
  const store: Record<string, string> = {};
  const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
  const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return ctx;
}
/* A year of days (noon Amsterdam), each day's three deals. */
function year(ctx: any) {
  const J = ctx.MosjesMarketJobs, start = Date.UTC(2027, 0, 1, 11), out: any[][] = [];
  for (let i = 0; i < 364; i++) {
    const t = start + i * DAY, s = J.blank(t);
    J.newWeek(s, t, () => 0.5);
    out.push(s.deals);
  }
  return out;
}
const isTop = (d: any) => d.grade >= 10 && TOP.includes(d.finish);

describe('Daily Deals: a rare top-version 10 (21 Dec)', () => {
  const ctx = load(), days = year(ctx);
  it('turns up on about 1 day in 7, Wavey, Confetti and Fuzzy all possible', () => {
    const hits = days.filter((d) => d.some(isTop));
    expect(hits.length).toBeGreaterThan(30);
    expect(hits.length).toBeLessThan(80);
    expect(new Set(hits.map((d) => d[2].finish))).toEqual(new Set(TOP));
  });
  it('only ever as the third deal, never two on one day, and the first two deals keep the old rule', () => {
    days.forEach((d) => {
      expect(d).toHaveLength(3);
      expect(isTop(d[0]) || isTop(d[1])).toBe(false);
      expect(d.filter(isTop).length).toBeLessThanOrEqual(1);
    });
  });
  it('on the other days the deals are exactly what they were before this change', () => {
    const old = load();
    old.MosjesMarketConfig.deals.topTen = null;
    const before = year(old);
    days.forEach((d, i) => {
      if (d.some(isTop)) expect(d.slice(0, 2).map((x) => x.id)).toEqual(before[i].slice(0, 2).map((x: any) => x.id));
      else expect(d.map((x) => x.id)).toEqual(before[i].map((x: any) => x.id));
    });
  });
});
