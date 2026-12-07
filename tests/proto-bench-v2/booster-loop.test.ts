// Gandalf, 7 Dec 2026: no selling wait and no daily sell limit, and the traders pay less, so that buying a booster, grading
// the good cards and selling never makes coins on average: not on day one with full wallets, not with two accounts, not
// with Express. Booster price, pull odds, raw prices and grading are as they were; only what the computer pays changed.
// Loads the real browser files into a vm, like market.test.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/save.js', 'js/app/copies.js', 'js/app/packs-opened.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js',
  'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js',
  'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/undo-local.js', 'js/market/bots.js', 'js/market/service.js', 'js/app/store.js', 'js/app/sell-raw.js'];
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
    W: ctx.MosjesMarketWorld, Save: ctx.MosjesSave, Store: ctx.MosjesStore, Raw: ctx.MosjesSellRaw, N: ctx.MosjesNpcs, M: ctx.MarketService,
    booster: ctx.MosjesStore.data.packs.find((p: any) => !p.free) };
  g.W.realNow = () => g.clock; g.W.rng = seeded(seed); g.Store.rng = seeded(seed + 1);
  g.W.reset(); g.Save.reset(); g.Save.create('One');
  return g;
}
type Game = ReturnType<typeof game>;
const fee = (g: Game, id: string, finish: string, express: boolean) => Math.round(g.Pr.gradingFee(id, finish) * (express ? g.CFG.gradingTime.expressFee : 1));
/* What the best trader would pay if all of them had money without end. */
const bestPay = (g: Game, id: string, grade: number, finish: string, trending: boolean) => {
  const rich: Record<string, number> = {};
  g.N.list().forEach((t: any) => { rich[t.id] = 1e12; });
  return g.N.quote({ coins: rich }, [], id, g.Pr.live(id, grade, finish, 1, trending, true), 0).price;
};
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

describe('a booster does not pay for itself', () => {
  /* Perfect play, per booster: every card goes the best way (raw, or graded and sold), with traders who never run out of
     money and with Trending on the card's friend. Boosters are independent, so if one is worth less than it costs on average,
     no way of choosing when to buy or sell makes coins on average. */
  for (const express of [false, true]) {
    it('one booster is worth less than its price, ' + (express ? 'Express' : 'normal') + ' grading', () => {
      const g = game(11);
      const N = 30000;
      let worth = 0;
      for (let i = 0; i < N; i++) {
        for (const c of g.Store.roll(g.booster.id)) {
          const finish = c.finish || 'normal', copy = { finish, scores: g.Cp.rollScores(g.dice.random, finish) }, raw = g.Raw.price(c.id, copy);
          const sale = g.Cp.secret(finish) ? 0 : bestPay(g, c.id, g.Cp.gradeOf(copy.scores), finish, !!g.Pr.friendOf(c.id)) - fee(g, c.id, finish, express);
          worth += Math.max(raw, sale);
        }
      }
      expect(worth / N).toBeLessThan(g.booster.price * 0.97);
    }, 120000);
  }

  /* The real market, hour by hour: two accounts with deep pockets open boosters, grade whatever pays, and sell everything,
     starting on day one when the traders' wallets are full. */
  async function play(seed: number, days: number, express: boolean) {
    const g = game(seed), T = g.CFG.gradingTime, START = 100000, ids: string[] = [g.Save.me().id];
    g.Save.changeMe((p: any) => { p.coins = START; });
    g.Save.create('Two'); g.Save.changeMe((p: any) => { p.coins = START; }); ids.push(g.Save.me().id);
    const queue: Record<string, any[]> = { [ids[0]]: [], [ids[1]]: [] };
    const seen = { boosters: 0, graded: 0, sold: 0, toTraders: 0 };
    const gain = (id: string, c: any) => (g.Cp.secret(c.finish) ? -1
      : g.N.quote(g.W.wallets(), g.W.load().stock, id, g.W.price(id, g.Cp.gradeOfCopy(c), c.finish, true), g.W.now()).price - fee(g, id, c.finish, express) - g.Raw.price(id, c));
    const send = (q: any[]) => {
      while (q.length < T.slots) {
        let best: any = null;
        Object.entries(g.Save.me().copies || {}).forEach(([id, list]: [string, any]) => list.forEach((c: any) => { const n = gain(id, c); if (n > 0 && (!best || n > best.n)) best = { id, uid: c.uid, n }; }));
        if (!best) return;
        g.Save.changeMe((p: any) => {
          const c = g.Cp.take(p, best.id, p.copies[best.id].findIndex((x: any) => x.uid === best.uid));
          p.coins -= fee(g, best.id, c.finish, express);
          q.push({ back: g.clock + (express ? T.expressHours : T.hours) * HOUR, slab: { id: 'g' + seen.graded++, cardId: best.id, grade: g.Cp.gradeOf(c.scores), at: g.clock, scores: c.scores, cert: 1, finish: c.finish } });
        });
      }
    };
    for (let h = 0; h < days * 24; h++) {
      g.clock += HOUR;
      for (const who of ids) {
        g.Save.use(who);
        const q = queue[who];
        q.filter((x) => x.back <= g.clock).forEach((x) => { q.splice(q.indexOf(x), 1); g.Save.changeMe((p: any) => { p.slabs.push(x.slab); }); });
        for (const s of g.Save.me().slabs.slice()) {
          const r = await g.M.quickSell(s.id);
          if (r.coins != null) { seen.sold++; if (r.buyer) seen.toTraders++; }
        }
        if (h % 4 === 0 && g.Store.buy(g.booster.id, 1).ok) { g.Store.open(g.booster.id); seen.boosters++; }
        send(q);
        for (const [id, list] of Object.entries(g.Save.me().copies || {}) as [string, any][]) {
          for (let i = list.length - 1; i >= 0; i--) if (!g.Cp.secret(list[i].finish) && gain(id, list[i]) <= 0) g.Raw.sell(id, i);
        }
      }
    }
    const left = ids.reduce((a, id) => a + queue[id].length, 0);
    return { gained: g.Save.profiles().reduce((a: number, p: any) => a + p.coins, 0) - 2 * START, seen, left };
  }
  for (const express of [false, true]) {
    it('two accounts opening, grading and selling all week lose coins, ' + (express ? 'Express' : 'normal') + ' grading', async () => {
      let total = 0;
      for (const seed of [7, 99]) {
        const r = await play(seed, 7, express);
        expect(r.seen.boosters).toBe(84);   // it really played
        // with normal grading some slabs still pay, and the traders buy them; at Express prices nothing is worth grading
        if (!express) expect([r.seen.sold > 0, r.seen.toTraders > 0]).toEqual([true, true]);
        total += r.gained;
      }
      expect(total).toBeLessThan(0);
    }, 240000);
  }

  it('Trade offers are no way around it: trading a slab on and on, then selling it, brings no more coins', () => {
    const g = game(21), O = g.ctx.MosjesMarketOffers, R = g.ctx.MosjesResale;
    const cards = g.Pr.cards();
    for (let n = 0; n < 150; n++) {
      let slab: any = { id: 'a', cardId: cards[Math.floor(g.dice.random() * cards.length)].id, grade: [8, 9, 9.5][n % 3], finish: ['normal', 'holo', 'confetti'][Math.floor(n / 3) % 3] };
      const worth = g.Pr.live(slab.cardId, slab.grade, slab.finish, 1, false, true);
      let coins = 0;
      for (let i = 0; i < 20; i++) {
        const value = (s: any) => g.Pr.live(s.cardId, s.grade, s.finish, 1, false, true);
        const o = O.makeTrade(slab, g.dice.random, (id: string, gr: number, f: string) => g.Pr.live(id, gr, f, 1, false), g.clock, (id: string, gr: number, f: string) => g.Pr.live(id, gr, f, 1, false, true));
        if (!o) break;
        const deal = R.settle(o, R.counted(slab, value(slab)));
        coins += deal.coins;
        slab = { id: 'b' + i, cardId: o.get.cardId, grade: o.get.grade, finish: o.get.finish, paid: deal.paid };
      }
      const sale = R.pay(bestPay(g, slab.cardId, slab.grade, slab.finish, false), slab);
      expect(coins + sale).toBeLessThanOrEqual(Math.ceil(worth * 0.12));
    }
  });
});
