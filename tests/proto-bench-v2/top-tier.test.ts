// Gandalf, 7 Dec 2026: "i want the highest of tier cards to be near 1million coins. like the top TOP cards."
// config.topTier: a listed card has its own price per foil (grade 10; lower grades follow); other cards keep theirs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ console, Math });
ctx.window = ctx; ctx.globalThis = ctx;
['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/market/supply.js', 'js/market/prices.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const P = ctx.MosjesMarketPrices, C = ctx.MosjesMarketConfig;
const ID = 'protector';

describe('Top Tier', () => {
  it('lists The Protector, Elites (31 Dec) and Lichten Aan! (2 Jan) only', () => {
    expect(Array.from(C.topTier.cards)).toEqual([ID, 'elites', 'lichten-aan']);
    expect(P.isTopTier(ID)).toBe(true);
    expect(P.isTopTier('ronald-kip')).toBe(false);
  });
  it('has its own price per foil, and a grade 10 sells for all of it', () => {
    for (const [finish, price] of Object.entries(C.topTier.price) as [string, number][]) {
      expect(P.live(ID, 10, finish, 1, false)).toBe(price);
      expect(P.sellFor(price, 10, finish)).toBe(price);
      expect(P.live(ID, 9, finish, 1, false)).toBe(Math.round(price * P.gradePrice(ID, 9) / P.gradePrice(ID, 10)));
    }
    expect(P.live(ID, 10, 'normal', 1, false)).toBe(C.topTier.price.holo);   // there is no plain copy
  });
  it('leaves every other card as it was', () => {
    expect(P.live('ronald-kip', 10, 'wavey', 1, false)).toBe(Math.round(P.gradePrice('ronald-kip', 10) * 15));
  });
  /* Gandalf, 26 Dec: "there are only 2 in circulation rn ... i want it to be dynamic too". */
  it('few copies of a foil make it dearer, like any other card; each foil counts on its own', () => {
    const S = ctx.MosjesSupply, price = (n: number, finish = 'wavey', g = 10) => {
      S.source = () => ({ [ID + '|' + finish]: n });
      try { return P.live(ID, g, finish, 1, false); } finally { S.source = null; }
    };
    expect([1, 2, 3, 4, 50].map((n) => price(n))).toEqual([4500000, 3600000, 3600000, 3000000, 3000000]);
    expect(price(1, 'holo')).toBe(225000);
    expect(price(2, 'confetti')).toBe(900000);
    expect(price(1, 'wavey', 9.5)).toBe(Math.round(1.5 * 3000000 * P.gradePrice(ID, 9.5) / P.gradePrice(ID, 10)));
    S.source = () => ({ [ID + '|holo']: 50, [ID + '|wavey']: 1 });
    try { expect(P.live(ID, 10, 'wavey', 1, false)).toBe(4500000); } finally { S.source = null; }
  });
});
