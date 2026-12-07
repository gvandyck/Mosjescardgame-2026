// Gandalf, 7 Dec 2026: "i want the highest of tier cards to be near 1million coins. like the top TOP cards."
// config.topTier: only the best copy (grade 10, top foil) of a listed card is dear; everything else keeps its price.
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
  it('its grade 10 Wavey is about a million, however many exist, and sells for that price', () => {
    [null, { [ID + '|wavey']: 1 }, { [ID + '|wavey']: 9 }].forEach((counts) => {
      ctx.MosjesSupply.source = () => counts;
      expect(P.live(ID, 10, 'wavey', 1, false)).toBe(1000000);
    });
    expect(P.sellFor(P.live(ID, 10, 'wavey', 1, false), 10, 'wavey')).toBe(1000000);
    ctx.MosjesSupply.source = null;
  });
  it('leaves every other version and grade as it was', () => {
    for (const finish of ['normal', 'holo', 'confetti', 'wavey']) {
      for (const g of [6, 8, 9.5, 10]) {
        if (finish === 'wavey' && g === 10) continue;
        const foil = finish === 'normal' ? 'holo' : finish;   // there is no plain copy of it
        expect(P.live(ID, g, finish, 1, false)).toBe(Math.round(P.gradePrice(ID, g) * P.finishFactor(foil, g)));
      }
    }
    expect(P.live('ronald-kip', 10, 'wavey', 1, false)).toBe(Math.round(P.gradePrice('ronald-kip', 10) * 15));
  });
});
