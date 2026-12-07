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
  it('lists only The Protector', () => {
    expect(Array.from(C.topTier.cards)).toEqual([ID]);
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
});
