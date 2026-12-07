// Gandalf, 7 Dec 2026: "i dont want players to cheat the market anymore ... via trading/.selling/buybacks...close loopholes pls".
// The greediest possible player: for weeks it buys everything on the shelf and every Daily Deal, takes every Trade offer that
// pays, and sells back (quick sell, or a listing a trader will buy) the moment that earns anything: Heat, Trending, supply, the
// traders, their boosters, their rivals and the "while you were away" news all move on their own. Rule: what the computer
// gives back is never more than what you paid the computer.
// Played with no wait at all after buying (live is 1 hour) and with traders buying listings (off in the game): both only
// give the greedy player more room. It also takes back every other buy it can, right after the second account has sold.
// Loads the real browser files into a vm, like market.test.ts.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/undo-local.js', 'js/market/bots.js', 'js/market/service.js', 'js/app/store.js'];   // the Store: the traders open real boosters
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });   // the screens' shell
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketConfig: CFG, MosjesMarketPrices: Pr, MosjesMarketWorld: W, MosjesSave: Save } = ctx;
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

/* Play `days` days with two accounts, looking every 3 hours. basis = what a slab cost at the computer; gain = coins above
   that. All slabs here come from the computer, so the two accounts together may never have more coins than they started with. */
const START_COINS = 1e8;
async function greedy(days: number, seed: number) {
  reset(seed);
  const hold = CFG.resaleWaitMinutes;
  CFG.resaleWaitMinutes = 0; CFG.npcs.buyListings = true;
  const main = me().id;
  Save.changeMe((p: any) => { p.coins = START_COINS; });
  Save.create('Second account');
  const alt = me().id;
  Save.changeMe((p: any) => { p.coins = START_COINS; });
  const basis: Record<string, number> = {}, listed: Record<string, number> = {}, gains: Record<string, number> = { quick: 0, listing: 0, trade: 0 };
  const seen = { bought: 0, fromBooster: 0, hot: 0, away: 0, rivalTakes: 0, handedOver: 0, undone: 0, most: 0 };
  let since = 0;
  const own = () => me().slabs.length;
  const total = () => Save.profiles().filter((x: any) => x.id === main || x.id === alt).reduce((a: number, x: any) => a + x.coins, 0);
  const buy = async (x: any) => {
    const r = await M.buy(x.id);
    if (!r.slab) return;
    basis[r.slab.id] = r.price; seen.bought++;
    if (x.owner && String(x.id).startsWith('n')) seen.fromBooster++;
  };
  /* Every slab of the account now playing: sell it to the computer when that earns, else offer it to a trader. */
  const sell = async () => {
    for (const s of me().slabs.slice()) {
      if (s.listing) continue;
      const q = await M.quote(s.id);
      if (q.quick > basis[s.id] && q.quickLeft !== 0) {
        const r = await M.quickSell(s.id);
        if (r.coins != null) { gains.quick += r.coins - basis[s.id]; delete basis[s.id]; continue; }
      }
      const price = Math.floor(Pr.live(s.cardId, s.grade, s.finish || 'normal', ctx.MosjesMarketHeat.get(W.load().heat, s.cardId), W.trendingNow(s.cardId), true) * 1.2);
      if (price > basis[s.id] && price >= CFG.minListPrice) {
        const r = await M.listForPlayers(s.id, price, 1);
        if (r.listing) listed[s.id] = price;
      }
    }
  };
  for (let h = 0; h < days * 24; h += 3) {
    clock += 3 * HOUR;
    if (Math.floor(h / 24) % 3 === 2) continue;   // every third day we are away: the rivals strike
    Save.use(main);
    const news = await M.getNews(since);   // the Lobby: big slabs for sale and what sold while we were away
    since = W.now();
    seen.hot += news.hot.length; seen.away += news.away.length;
    /* Listings a trader bought while we were away. */
    Object.keys(listed).forEach((id) => {
      const s = Save.profiles().flatMap((x: any) => x.slabs).find((x: any) => x.id === id);
      if (s && s.listing) return;
      if (!s) { gains.listing += Math.max(0, listed[id] - basis[id]); delete basis[id]; }
      delete listed[id];
    });
    for (const d of (await M.getWeeklyDeals()).deals) {
      if (d.soldTo || own() > 40) continue;
      const r = await M.buyDeal(d.id);
      if (r.slab) { basis[r.slab.id] = r.price; seen.bought++; }
    }
    for (const x of news.hot) if (own() <= 40 && h % 2 === 0) await buy(x);
    if (h % 12 === 0) for (const x of (await M.getStock()).stock.filter((_x: any, i: number) => i % 2 === 0).slice(0, 8)) if (own() <= 40) await buy(x);
    /* The 2-minute undo: the second account first sells at whatever these buys did to the prices, then they go back. */
    Save.use(alt);
    await sell();
    Save.use(main);
    for (const s of me().slabs.filter((x: any) => x.undo).filter((_x: any, i: number) => i % 2 === 0)) {
      if ((await M.undoBuy(s.id)).coins != null) { delete basis[s.id]; seen.undone++; }
    }
    for (const o of (await M.getTradeOffers()).offers) {
      if (!slab(o.ask) || slab(o.ask).listing) continue;
      const before = (await M.quote(o.ask)).quick, worth = Pr.live(o.get.cardId, o.get.grade, o.get.finish, 1, false, true);
      if (o.coins + worth <= before) continue;
      const r = await M.acceptTrade(o.id);
      if (!r.slab) continue;
      const left = (basis[o.ask] || 0) - r.coins;
      delete basis[o.ask];
      if (left < 0) gains.trade -= left;
      basis[r.slab.id] = Math.max(0, left);
    }
    /* Pass a few slabs to the second account at the highest price allowed (can the stamp be washed off?). */
    for (const s of me().slabs.filter((x: any) => !x.listing).slice(0, 2)) {
      const price = (await M.quote(s.id)).maxList;
      Save.use(main);
      const l = (await M.listForPlayers(s.id, price, 1)).listing;
      if (!l) continue;
      Save.use(alt);
      const r = await M.buyListing(l.id);
      if (r.slab) { basis[r.slab.id] = basis[s.id]; seen.handedOver++; }
      Save.use(main);
    }
    await sell();
    Save.use(alt);
    await sell();
    seen.most = Math.max(seen.most, total() - 2 * START_COINS);
  }
  seen.rivalTakes = W.load().sales.filter((x: any) => x.kind === 'market' && String(x.buyer).startsWith('bot:npc-')).length;
  CFG.resaleWaitMinutes = hold; CFG.npcs.buyListings = false;
  return { gains, seen };
}

describe('the greediest possible player', () => {
  it('three weeks, two accounts: buying, trading, handing over and selling back never makes a coin', async () => {
    for (const seed of [7, 99]) {
      const { gains, seen } = await greedy(21, seed);
      // it really played: shelf slabs from the traders' boosters, the Lobby news, rivals striking, slabs passed over
      for (const k of ['bought', 'fromBooster', 'hot', 'away', 'rivalTakes', 'handedOver', 'undone'] as const) expect([k, seen[k] > 10]).toEqual([k, true]);
      expect(gains).toEqual({ quick: 0, listing: 0, trade: 0 });
      expect(seen.most).toBeLessThanOrEqual(0);   // the two accounts together never had more than they started with
    }
  }, 240000);
});

describe('the computer never pays for a price that was pushed up', () => {
  it('pumping a card (Heat 3) does not raise what the Market or a trader pays you', async () => {
    const s = give({ cardId: 'kannetje-melk', grade: 10, finish: 'holo' });
    const before = (await M.quote(s.id)).quick;
    W.load().heat['kannetje-melk'] = 3; W.save();
    expect((await M.quote(s.id)).quick).toBe(before);
  });
  it('a slab you bought at the computer stays capped after a friend takes it over', async () => {
    Save.changeMe((p: any) => { p.coins = 1e6; });
    W.load().stock.push({ id: 'x1', cardId: 'coert-tech-savant', grade: 9, finish: 'normal', scores: Cp.scoresFor(9, Math.random), cert: 5, at: 1 });
    W.save();
    const got = (await M.buy('x1')).slab;
    const paid = 1e6 - me().coins;
    clock += 25 * HOUR;
    const l = (await M.listForPlayers(got.id, 50, 7)).listing;
    const seller = me().id;
    Save.create('Friend');
    Save.changeMe((p: any) => { p.coins = 1e6; });
    const theirs = (await M.buyListing(l.id)).slab;
    expect(seller).not.toBe(me().id);
    clock += 25 * HOUR;
    W.load().trending = { friend: Pr.friendOf('coert-tech-savant'), starts: W.now() - HOUR, ends: W.now() + HOUR }; W.save();
    expect((await M.quote(theirs.id)).quick).toBeLessThanOrEqual(Math.floor(paid * 0.9));
  });
});

describe('moving coins to another account', () => {
  it('a listing can ask at most 3× the live price', async () => {
    const s = give({ cardId: 'kannetje-melk', grade: 9 });
    const q = await M.quote(s.id);
    expect(q.maxList).toBe(Math.ceil(q.live * 3));
    expect((await M.listForPlayers(s.id, q.maxList + 1, 1)).error).toMatch(/highest price/);
    expect((await M.listForPlayers(s.id, q.maxList, 1)).listing).toBeTruthy();
  });
});

describe('a Trade offer taken after your slab lost value', () => {
  it('brings fewer coins, never more than the slab is worth now', () => {
    const R = ctx.MosjesResale, o = { getValue: 700, coins: 250 };
    expect(R.settle(o, 1000)).toEqual({ coins: 250, paid: 700 });   // as offered
    expect(R.settle(o, 800)).toEqual({ coins: 100, paid: 700 });    // worth 150 less: 150 fewer coins
    expect(R.settle(o, 500)).toEqual({ coins: 0, paid: 500 });
  });
});

describe('opening boosters to grade and sell', () => {
  it('the cheap fallback is low enough that it loses coins on average (what the traders have is limited)', () => {
    expect(CFG.npcs.fallbackShare).toBeLessThanOrEqual(0.12);
    expect(CFG.quickSellShare).toBeLessThanOrEqual(0.12);   // the same with the traders switched off
  });
});
