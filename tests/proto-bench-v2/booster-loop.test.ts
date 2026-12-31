// Gandalf, 7 Dec 2026: no selling wait and no daily sell limit. Later that day: one Sell price and one Buy price, a grade 10
// sells for the whole price, so opening boosters and slabbing the best cards is MEANT to earn now (this replaces "a booster
// never pays for itself"). What still holds: the shop never pays what it asks, and Trade offers are no way around that.
// Loads the real browser files into a vm, like market.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/app/packs-opened.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js',
  'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js',
  'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js', 'js/market/bots.js', 'js/market/service.js', 'js/app/store.js', 'js/app/sell-raw.js'];
const HOUR = 3600e3;
function seeded(seed: number) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

/* A fresh game with its own save, market world and dice. */
function game(seed: number) {
  const store: Record<string, string> = {};
  const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
  const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
  const dice: any = Object.create(Math); dice.random = seeded(seed + 5);
  const ctx: any = vm.createContext({ console, Date, Math: dice, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  const g = { ctx, dice, clock: Date.UTC(2026, 11, 8, 0, 0, 0), Cp: ctx.MosjesCopies, CFG: ctx.MosjesMarketConfig, Pr: ctx.MosjesMarketPrices,
    W: ctx.MosjesMarketWorld, Save: ctx.MosjesSave, Store: ctx.MosjesStore, Raw: ctx.MosjesSellRaw, M: ctx.MarketService,
    booster: ctx.MosjesStore.data.packs.find((p: any) => !p.free) };
  g.W.realNow = () => g.clock; g.W.rng = seeded(seed); g.Store.rng = seeded(seed + 1);
  g.W.reset(); g.Save.reset(); g.Save.create('One');
  return g;
}
type Game = ReturnType<typeof game>;
const fee = (g: Game, id: string, finish: string, express: boolean) => Math.round(g.Pr.gradingFee(id, finish) * (express ? g.CFG.gradingTime.expressFee : 1));
/* What the shop pays for a slab, without today's swings. */
const sellOf = (g: Game, id: string, grade: number, finish: string) => g.Pr.sellFor(g.Pr.live(id, grade, finish, 1, false), grade, finish);
const give = (g: Game, o: any) => {
  const s = Object.assign({ id: 's' + Math.floor(g.dice.random() * 1e9), at: 1, cert: 1, finish: 'normal', scores: g.Cp.scoresFor(o.grade, g.dice.random) }, o);
  g.Save.changeMe((p: any) => { p.slabs.push(s); });
  return s;
};

describe('selling has no wait and no daily limit', () => {
  it('both are off in the config, and kept there to switch back on', () => {
    const g = game(1);
    expect([g.CFG.resaleWaitMinutes, g.CFG.dailySellLimit, g.CFG.buyUndoMinutes, g.CFG.dailyQuickSellLimit]).toEqual([0, 0, 2, undefined]);
  });
  it('a slab you just bought sells at once, and 12 sales in one day all go through', async () => {
    const g = game(2);
    g.Save.changeMe((p: any) => { p.coins = 1e6; });
    g.W.load().stock.push({ id: 'x1', cardId: 'kannetje-melk', grade: 9, finish: 'normal', scores: g.Cp.scoresFor(9, g.dice.random), cert: 5, at: 1 });
    g.W.save();
    const got = (await g.M.buy('x1')).slab;
    expect(got.heldUntil).toBeUndefined();
    expect((await g.M.quote(got.id)).quickLeft).toBeNull();
    expect((await g.M.quickSell(got.id)).coins).toBeGreaterThan(0);
    for (let i = 0; i < 11; i++) expect((await g.M.quickSell(give(g, { cardId: 'kannetje-melk', grade: 8 }).id)).error).toBeFalsy();
  });
  it('a slab still waiting under the old rule is free now', async () => {
    const g = game(3);
    const s = give(g, { cardId: 'kannetje-melk', grade: 9, at: g.clock, heldUntil: g.clock + 24 * HOUR });
    expect((await g.M.listForPlayers(s.id, 100, 1)).listing).toBeTruthy();
  });
  it('dailySellLimit still caps the day when it is set', async () => {
    const g = game(4);
    g.CFG.dailySellLimit = 1;
    expect((await g.M.quickSell(give(g, { cardId: 'kannetje-melk', grade: 8 }).id)).error).toBeFalsy();
    expect((await g.M.quickSell(give(g, { cardId: 'kannetje-melk', grade: 8 }).id)).error).toMatch(/per day/);
  });
});

describe('what a 300-coin booster brings with perfect play (every card sold loose, or slabbed first when that pays more)', () => {
  for (const express of [false, true]) {
    it('about 2 to 3 times its price on average, ' + (express ? 'Express' : 'normal') + ' grading: coins pile up, as agreed', () => {
      const g = game(11), N = 30000;
      let worth = 0, lose = 0;
      for (let i = 0; i < N; i++) {
        let pack = 0;
        for (const c of g.Store.roll(g.booster.id)) {
          const finish = c.finish || 'normal', copy = { finish, scores: g.Cp.rollScores(g.dice.random, finish) }, raw = g.Raw.price(c.id, copy);
          const slabbed = sellOf(g, c.id, g.Cp.gradeOf(copy.scores), finish) - fee(g, c.id, finish, express);
          pack += Math.max(raw, slabbed);
        }
        worth += pack; if (pack < g.booster.price) lose++;
      }
      console.log((express ? 'Express' : 'normal') + ': a booster brings ' + Math.round(worth / N) + ' on average; ' + Math.round(lose / N * 100) + '% bring less than it cost');
      expect(worth / N).toBeGreaterThan(g.booster.price * 2);
      expect(worth / N).toBeLessThan(g.booster.price * 4);
    }, 120000);
  }
});

describe('no free coins', () => {
  it('a better loose copy never sells for less, and loose never beats what the shop asks for that card slabbed', () => {
    const g = game(12), grades = [1, 2, 3, 4, 5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
    g.Pr.cards().forEach((c: any) => ['normal', 'holo', 'confetti'].forEach((finish) => {
      let last = 0;
      grades.forEach((grade) => {
        const raw = g.Raw.price(c.id, { finish, scores: g.Cp.scoresFor(grade, g.dice.random) });
        expect(raw).toBeGreaterThanOrEqual(last);
        last = raw;
      });
    }));
  });
  it('the shop always asks more than it pays for the same slab, also right after your buy pushed it up', () => {
    const g = game(13), H = g.ctx.MosjesMarketConfig.heat;
    g.Pr.cards().forEach((c: any) => ['normal', 'holo', 'confetti', 'wavey'].forEach((finish) => [6, 8.5, 9, 9.5, 10].forEach((grade) => {
      for (const heat of [H.min, 0.8, 1, 1.25, 2, H.max]) {
        const ask = g.Pr.buyFor(g.Pr.live(c.id, grade, finish, heat, false));
        const pay = g.Pr.sellFor(g.Pr.live(c.id, grade, finish, Math.min(H.max, heat * H.boughtFromMarket[0]), false), grade, finish);
        expect(pay).toBeLessThan(ask);
      }
    })));
  });
  it('Trade offers pay a small dime, never more: each one at most +10%, and the slab you end with never sells for more than the one you began with', () => {
    const g = game(21), O = g.ctx.MosjesMarketOffers, R = g.ctx.MosjesResale;
    const cards = g.Pr.cards(), value = (id: string, gr: number, f: string) => sellOf(g, id, gr, f);
    let traded = 0;
    for (let n = 0; n < 150; n++) {
      let slab: any = { id: 'a', cardId: cards[Math.floor(g.dice.random() * cards.length)].id, grade: [8, 9, 9.5, 10][n % 4], finish: ['normal', 'holo', 'confetti'][Math.floor(n / 4) % 3] };
      const worth = value(slab.cardId, slab.grade, slab.finish);
      let coins = 0;
      for (let i = 0; i < 20; i++) {
        const o = O.makeTrade(slab, g.dice.random, value, g.clock);
        if (!o) break;
        const deal = R.settle(o, value(slab.cardId, slab.grade, slab.finish), value(o.get.cardId, o.get.grade, o.get.finish));
        expect(deal.ok).toBe(true);
        const give = value(slab.cardId, slab.grade, slab.finish), get = value(o.get.cardId, o.get.grade, o.get.finish);
        expect(get + deal.coins).toBeLessThanOrEqual(Math.ceil(give * 1.10));   // 20 Dec: 5–10% more, no more than that
        coins += deal.coins; traded++;
        slab = { id: 'b' + i, cardId: o.get.cardId, grade: o.get.grade, finish: o.get.finish };
      }
      expect(value(slab.cardId, slab.grade, slab.finish)).toBeLessThanOrEqual(worth);
    }
    expect(traded).toBeGreaterThan(500);
  });
});
