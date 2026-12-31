// Gandalf, 7 Dec 2026: "i dont want players to cheat the market anymore ... via trading/.selling/buybacks...close loopholes pls".
// Later that day: one Sell price, one Buy price, and buying low / selling high SHOULD earn coins. So the guard is now:
// buying and selling straight back never earns, whatever you buy and however you push the price first. The greedy player
// below shops for three weeks while the whole market moves (swings, Trending, supply, traders' boosters, rivals, news).
// Loads the real browser files into a vm, like market.test.ts.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js', 'js/market/bots.js', 'js/market/service.js', 'js/app/store.js'];   // the Store: the traders open real boosters
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });   // the screens' shell
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketPrices: Pr, MosjesMarketHeat: Ht, MosjesMarketWorld: W, MosjesSave: Save } = ctx;
const M = ctx.MarketService;

function rng(seed = 1) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const START = Date.UTC(2026, 11, 2, 11, 0, 0), HOUR = 3600e3;
let clock = START;
const reset = (seed: number) => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = START;
  W.realNow = () => clock;
  W.rng = rng(seed);
  ctx.MosjesStore.rng = rng(seed + 1);
  W.reset();
  Save.reset();
  Save.create('Greedy');
};
beforeEach(() => reset(7));
const me = () => Save.me();
const slab = (id: string) => me().slabs.find((s: any) => s.id === id);
const give = (o: any) => {
  const s = Object.assign({ id: 's' + Math.random().toString(36).slice(2, 8), at: 1, cert: 1, finish: 'normal', scores: Cp.scoresFor(o.grade, Math.random) }, o);
  Save.changeMe((p: any) => { p.slabs.push(s); });
  return s;
};

/* Every 3 hours: buy deals and shelf slabs, push their price with battle wins, then sell it all back in the same minute. */
const START_COINS = 1e8;
async function greedy(days: number, seed: number) {
  reset(seed);
  Save.changeMe((p: any) => { p.coins = START_COINS; });
  const seen = { bought: 0, deals: 0, fromBooster: 0, sold: 0, undone: 0, traded: 0, worst: 0 };
  for (let h = 0; h < days * 24; h += 3) {
    clock += 3 * HOUR;
    const coins = me().coins, mine: any[] = [];
    for (const d of (await M.getWeeklyDeals()).deals) {
      if (d.soldTo) continue;
      const r = await M.buyDeal(d.id);
      if (r.slab) { mine.push(r.slab); seen.deals++; }
    }
    const shelf = (await M.getStock()).stock;
    for (const x of shelf.filter((_x: any, i: number) => (i + h) % 3 === 0).slice(0, 8)) {
      const r = await M.buy(x.id);
      if (r.slab) { mine.push(r.slab); if (String(x.id).startsWith('n')) seen.fromBooster++; }
    }
    seen.bought += mine.length;
    for (let i = 0; i < 3; i++) await M.battleWon(mine.map((x: any) => x.cardId));
    if (mine.length && h % 9 === 0 && (await M.undoBuy(mine[mine.length - 1].id)).coins != null) { seen.undone++; mine.pop(); }
    for (const s of mine) if ((await M.quickSell(s.id)).coins != null) seen.sold++;
    seen.worst = Math.max(seen.worst, me().coins - coins);
    /* Trade offers, from a vault of four: what you get (slab + coins) sells for at most 10% more than what you give
       (20 Dec: offers pay a small dime; only 1–2 a week, so no money machine). */
    if (h % 24 === 0) {
      for (let i = me().slabs.length; i < 4; i++) give({ cardId: Pr.cards()[(h + i * 7) % Pr.cards().length].id, grade: [8, 9, 9.5, 10][i % 4] });
      for (const o of (await M.getTradeOffers()).offers) {
        if (!slab(o.ask)) continue;
        const had = (await M.quote(o.ask)).sell, before = me().coins;
        const r = await M.acceptTrade(o.id);
        if (!r.slab) continue;
        seen.traded++;
        expect(me().coins - before + (await M.quote(r.slab.id)).sell).toBeLessThanOrEqual(Math.ceil(had * 1.10));
      }
    }
  }
  return seen;
}

describe('the greediest possible player', () => {
  it('three weeks of buying and selling straight back never makes a coin', async () => {
    for (const seed of [7, 99]) {
      const seen = await greedy(21, seed);
      for (const k of ['bought', 'deals', 'fromBooster', 'sold', 'undone', 'traded'] as const) expect([k, seen[k] > 10]).toEqual([k, true]);
      expect(seen.worst).toBeLessThanOrEqual(0);   // not one round earned anything
    }
  }, 240000);
});

describe('a 10 from the shelf that gets a number (7 Dec: traders may sell them, no limit)', () => {
  it('bought and sold straight back never earns, also after pushing its price', async () => {
    for (const finish of ['confetti', 'wavey']) {
      const id = 'n-ten-' + finish;
      Save.changeMe((p: any) => { p.coins = START_COINS; });
      W.load().stock.push({ id, cardId: Pr.cards()[0].id, grade: 10, finish, holo: true, scores: Cp.scoresFor(10, Math.random), cert: 1, at: clock, inAt: clock });
      W.save();
      const r = await M.buy(id);
      expect(r.error).toBeUndefined();
      expect(me().coins).toBeLessThan(START_COINS);
      expect((await M.claimTopper(r.slab)).no).toBe(1);
      for (let i = 0; i < 5; i++) await M.battleWon([r.slab.cardId]);
      expect((await M.quickSell(r.slab.id)).coins).toBeGreaterThan(0);
      expect(me().coins).toBeLessThanOrEqual(START_COINS);
    }
  });
});

describe('The Protector with few copies (26 Dec: its price moves with how many exist)', () => {
  it('sold to the shop and bought straight back, or bought and sold on, never earns', async () => {
    for (const others of [0, 1, 2, 3]) {
      reset(7);
      Save.changeMe((p: any) => { p.coins = START_COINS; });
      for (let i = 0; i < others; i++) give({ cardId: 'protector', grade: 9.5, finish: 'wavey' });
      const mine = give({ cardId: 'protector', grade: 10, finish: 'wavey', holo: true, topper: { no: 1, of: 1 } }), start = me().coins;
      const got = (await M.quickSell(mine.id)).coins, back = W.load().stock.find((x: any) => x.cardId === 'protector' && x.grade === 10);
      expect(got).toBeGreaterThan(1000000);
      const r = await M.buy(back.id);
      expect(r.error).toBeUndefined();
      expect(me().coins).toBeLessThan(start);
      const before = me().coins + r.price;
      for (let i = 0; i < 5; i++) await M.battleWon(['protector']);
      await M.quickSell(r.slab.id);
      expect(me().coins).toBeLessThanOrEqual(before);
    }
  });
});

describe('buying low and selling high earns (that is the game now)', () => {
  it('a grade 10 bought in a dip and sold a few days later, when it is high, makes coins', async () => {
    let best = { id: '', from: 0, to: 0, ratio: 0 };
    Pr.cards().forEach((c: any) => {
      for (let a = 0; a < 20 * 4; a++) for (let b = a + 1; b <= a + 16; b++) {
        const from = START + a * 6 * HOUR, to = START + b * 6 * HOUR, ratio = Ht.swing(c.id, to) / Ht.swing(c.id, from);
        if (ratio > best.ratio) best = { id: c.id, from, to, ratio };
      }
    });
    expect(best.ratio).toBeGreaterThan(1.4);
    clock = best.from;
    Save.changeMe((p: any) => { p.coins = 1e6; });
    W.tick();
    W.load().stock.push({ id: 'x1', cardId: best.id, grade: 10, finish: 'normal', scores: Cp.scoresFor(10, Math.random), cert: 5, at: clock, inAt: clock });
    W.save();
    const r = await M.buy('x1');
    clock = best.to;
    expect((await M.quickSell(r.slab.id)).coins).toBeGreaterThan(r.price);
  });
});

describe('moving coins to another account', () => {
  // 21 Dec 2026 (Gandalf: "set its price, like 100k, no limits"): the 3× cap is gone; only a ceiling of a billion is left.
  it('a listing can ask any price (no 3× cap), up to a billion', async () => {
    const s = give({ cardId: 'kannetje-melk', grade: 9 });
    const q = await M.quote(s.id);
    expect(q.maxList).toBe(1e9);
    expect((await M.listForPlayers(s.id, 1e9 + 1, 1)).error).toMatch(/highest price/);
    expect((await M.listForPlayers(s.id, 100000, 1)).listing).toBeTruthy();
  });
});

describe('a Trade offer taken after prices moved', () => {
  it('brings fewer coins, and is off when it would hand you a slab that sells for more', () => {
    const R = ctx.MosjesResale, o = { coins: 100, askGrade: 9, askFinish: 'normal', get: { grade: 9, finish: 'normal' } };
    expect(R.settle(o, 1000, 800)).toEqual({ ok: true, coins: 100 });   // as offered
    expect(R.settle(o, 850, 800)).toEqual({ ok: true, coins: 50 });
    expect(R.settle(o, 700, 800)).toEqual({ ok: false, coins: 0 });
    expect(R.settle({ coins: 0, askGrade: 9.5, askFinish: 'normal', get: { grade: 10, finish: 'normal' } }, 1000, 100).ok).toBe(false);
  });
});
