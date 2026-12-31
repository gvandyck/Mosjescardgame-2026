// Coin sinks phase 1 (8 Dec 2026): the player level. Every XP source and its daily cap, the curve, the free booster every
// 5 levels, the head start for old players, and no XP for a buy-then-sell loop (with the real market buttons, in a vm).
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/level-rules.js', 'js/app/level-xp.js', 'js/app/level-track-config.js', 'js/app/level-reward.js', 'js/app/level.js', 'js/app/save.js', 'js/app/copies.js',
  'js/app/packs-opened.js', 'js/app/owned.js', 'js/app/game-rewards.js', 'js/app/wheel-rules.js', 'js/app/wheel.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/bargain.js',
  'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js',
  'js/market/loose.js', 'js/market/loose-local.js', 'js/market/bots.js', 'js/market/service.js', 'js/app/store.js', 'js/app/sell-raw.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesLedger: L, MosjesLevel: V, MosjesLevelRules: R, MosjesSave: Save, MosjesMarketWorld: W, MosjesCopies: Cp, MosjesRewards: G } = ctx;
const M = ctx.MarketService;

const NOW = Date.UTC(2026, 11, 8, 11, 0, 0), HOUR = 3600e3, DAY = 24 * HOUR;
let clock = NOW;
beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = NOW;
  L.now = () => clock;
  W.realNow = () => clock;
  W.reset();
});

/* A player object as the game keeps it, level started. */
const player = (o: any = {}): any => {
  const p = Object.assign({ coins: 0, packs: {}, daily: {}, stats: {}, slabs: [], copies: {}, collection: {} }, o);
  V.settle(p);
  return p;
};
const game = (p: any, result: string, mode?: string) => G.give(p, result, false, L.day(clock), mode);
const gained = (p: any, fn: () => void) => { const before = p.xp.total; fn(); return p.xp.total - before; };
const ev = (p: any, kind: string, extra?: any) => gained(p, () => { L.event(p, kind, extra); });

describe('the curve', () => {
  it('60 × level ^ 0.9 to the nearest 10, no top level (22 Dec base 50; 27 Dec base 60, +20%)', () => {
    expect(R.need(1)).toBe(60);
    expect(R.need(10)).toBe(480);
    expect(R.need(50)).toBe(2030);
    expect(R.progress(0)).toEqual({ level: 1, into: 0, need: 60 });
    expect(R.progress(59).level).toBe(1);
    expect(R.progress(60)).toEqual({ level: 2, into: 0, need: 110 });
    expect(R.progress(60 + 110 + 5)).toMatchObject({ level: 3, into: 5 });
  });
  it('a middle player (393 XP a day, the real w3st save) reaches 5 in about 1.4 days, 10 in about 6, 20 in about 23, 30 in about 50, 50 in about 133', () => {
    const total = (L: number) => { let t = 0; for (let l = 1; l < L; l++) t += R.need(l); return t; };
    const days = (L: number) => total(L) / 393;
    expect(days(5)).toBeLessThanOrEqual(2);
    expect(days(10)).toBeLessThanOrEqual(7);
    expect(days(20)).toBeGreaterThan(20);
    expect(days(20)).toBeLessThan(26);
    expect(days(30)).toBeGreaterThan(45);
    expect(days(30)).toBeLessThan(55);
    expect(days(50)).toBeGreaterThan(100);
    expect(days(50)).toBeLessThan(150);
  });
  it('the split adds up to 100 and the play style names you', () => {
    // Gandalf, 18 Dec: Trader no longer counts toward a play style (trader stays 0 so the shared profile shape holds).
    expect(R.split({ duelist: 1, trader: 1, collector: 1 })).toEqual({ duelist: 50, trader: 0, collector: 50 });
    expect(R.split({ duelist: 600, trader: 250, collector: 150 })).toEqual({ duelist: 80, trader: 0, collector: 20 });
    expect(R.split({ trader: 9 })).toEqual({ duelist: 0, trader: 0, collector: 0 });
    expect(R.split({})).toEqual({ duelist: 0, trader: 0, collector: 0 });
    expect(R.title({ duelist: 5, trader: 9, collector: 2 }, 35)).toBe('De Taksert');   // every title: rank-titles.test.ts
    expect([R.badge(9), R.badge(10), R.badge(25)]).toEqual([0, 1, 2]);
  });
});

describe('Duelist', () => {
  it('Vs bot: win 100, loss or draw 40, +50 on every 3rd win in a row', () => {
    const p = player();
    expect(gained(p, () => game(p, 'loss'))).toBe(40);
    expect(gained(p, () => game(p, 'draw'))).toBe(40);
    expect([1, 2, 3, 4, 5, 6].map(() => gained(p, () => game(p, 'win')))).toEqual([100, 100, 150, 100, 100, 150]);
    game(p, 'loss');
    expect(gained(p, () => game(p, 'win'))).toBe(100);   // the streak started again
    expect(p.xp.road.duelist).toBe(p.xp.total);
  });
  it('only the first 20 games a day; a new day counts again', () => {
    const p = player();
    for (let i = 0; i < 20; i++) expect(gained(p, () => game(p, 'loss'))).toBe(40);
    expect(gained(p, () => game(p, 'win'))).toBe(0);
    clock += DAY;
    expect(gained(p, () => game(p, 'loss'))).toBe(40);
  });
  it('Auto battle: 60 / 25, no streak (it only reports its paid fights: autobattle-rules.js)', () => {
    const p = player();
    expect([1, 2, 3].map(() => gained(p, () => game(p, 'win', 'auto')))).toEqual([60, 60, 60]);
    expect(gained(p, () => game(p, 'loss', 'auto'))).toBe(25);
    expect(ev(p, 'game', { mode: 'hot', result: 'win' })).toBe(0);
  });
});

describe('Trader', () => {
  it('selling a slab: 1 XP per 500 coins, max 10, only your own grading or held 24 h', () => {
    const p = player();
    expect(ev(p, 'sell-slab', { price: 2550, own: true, held: 0 })).toBe(5);
    expect(ev(p, 'sell-slab', { price: 99999, own: true, held: 0 })).toBe(10);
    expect(ev(p, 'sell-slab', { price: 2000, own: false, held: DAY - 1 })).toBe(0);
    expect(ev(p, 'sell-slab', { price: 2000, own: false, held: DAY })).toBe(4);
  });
  it('a Daily Deal 5 (an undo takes it back), a Trade offer 5, a Weekend Trader request 50 once', () => {
    const p = player();
    expect(ev(p, 'take-deal', { ref: 'd1' })).toBe(5);
    expect(ev(p, 'undo-buy', { how: 'deal', ref: 'd1' })).toBe(-5);
    expect(ev(p, 'undo-buy', { how: 'deal', ref: 'd1' })).toBe(0);
    expect(ev(p, 'undo-buy', { how: 'market', ref: 'x' })).toBe(0);
    expect(ev(p, 'take-trade', { ref: 't1' })).toBe(5);
    expect(ev(p, 'ruil-trade', { request: 'w1-a' })).toBe(50);
    expect(ev(p, 'ruil-trade', { request: 'w1-a' })).toBe(0);
  });
  it('all trading together stops at 50 XP a day: half a Vs bot win', () => {
    const p = player();
    const sales = Array.from({ length: 30 }, () => ev(p, 'sell-slab', { price: 99999, own: true, held: 0 }));
    expect(sales.reduce((a, b) => a + b, 0)).toBe(50);
    expect(ev(p, 'take-trade', { ref: 't1' })).toBe(0);
    expect(ev(p, 'take-deal', { ref: 'd9' })).toBe(0);
    expect(ev(p, 'undo-buy', { how: 'deal', ref: 'd9' })).toBe(0);   // it gave nothing, so it takes nothing back
    expect(gained(p, () => game(p, 'win'))).toBe(100);   // playing still pays
    clock += DAY;
    expect(ev(p, 'take-trade', { ref: 't2' })).toBe(5);
  });
});

describe('Collector and sinks', () => {
  it('packs, grading, the daily spin', () => {
    const p = player();
    expect(ev(p, 'open-pack', { free: false })).toBe(5);
    expect(ev(p, 'open-pack', { free: true })).toBe(2);
    expect(ev(p, 'grade', { grade: 9.5 })).toBe(5);
    expect(ev(p, 'grade', { grade: 10 })).toBe(20);
    expect(ev(p, 'daily-spin')).toBe(5);
    expect(ev(p, 'daily-spin')).toBe(0);
    clock += DAY;
    expect(ev(p, 'daily-spin')).toBe(5);
  });
  it('boosters give XP up to 50 a day; the free daily pack stays outside that', () => {
    const p = player();
    for (let i = 0; i < 10; i += 1) expect(ev(p, 'open-pack', { free: false })).toBe(5);
    expect(ev(p, 'open-pack', { free: false })).toBe(0);
    expect(ev(p, 'open-pack', { free: true })).toBe(2);
    clock += DAY;
    expect(ev(p, 'open-pack', { free: false })).toBe(5);
  });
  it('a Traded Slab is its own version of a card', () => {
    const p = player();
    Cp.add(p, 'gym', 'normal');
    ev(p, 'got-cards');
    p.slabs.push({ cardId: 'gym', grade: 10, finish: 'normal', ruil: { week: 'w1' } });
    expect(ev(p, 'got-cards')).toBe(10);
  });
  it('the first copy of a card, once per card and version', () => {
    const p = player();
    Cp.add(p, 'gym', 'normal');
    expect(ev(p, 'got-cards')).toBe(10);
    Cp.add(p, 'gym', 'normal');
    expect(ev(p, 'got-cards')).toBe(0);
    Cp.add(p, 'gym', 'holo');
    expect(ev(p, 'got-cards')).toBe(10);
    p.copies = {};
    ev(p, 'got-cards');
    Cp.add(p, 'gym', 'holo');   // sold and bought back
    expect(ev(p, 'got-cards')).toBe(0);
  });
  it('the starter deck gives nothing', () => {
    const p = player();
    Cp.add(p, 'gym', 'normal');
    expect(ev(p, 'starter')).toBe(0);
    expect(ev(p, 'got-cards')).toBe(0);
  });
  it('a coin sink: 1 XP per 1000 coins, for the level but no road; other spending nothing', () => {
    const p = player({ coins: 100000 });
    expect(gained(p, () => L.change(p, -5000, 'sink:studio'))).toBe(5);
    expect(gained(p, () => L.change(p, -40000, 'sink:rent'))).toBe(40);
    expect(gained(p, () => L.change(p, -300, 'pack'))).toBe(0);
    expect(p.xp.road).toEqual({ duelist: 0, trader: 0, collector: 0 });
  });
  it('a friend’s sale writes no XP at all', () => {
    const p: any = { coins: 0 };
    L.change(p, 500, 'friend-sell');
    expect(p.xp).toBeUndefined();
  });
});

describe('level-ups', () => {
  it('a free booster at every level, never twice; coins start at level 6', () => {
    const p = player({ coins: 100 });
    const to = (level: number) => { let t = 0; for (let i = 1; i < level; i++) t += R.need(i); return t; };
    p.xp.total = to(5) - 5;
    p.xp.rewarded = p.xp.seen = 4;
    ev(p, 'open-pack', {});
    expect(V.of(p)).toBe(5);
    expect(p.packs['obby-crew']).toBe(1);
    expect(p.coins).toBe(100);
    p.xp.total -= 10;   // an undo can drop you back under the line
    ev(p, 'open-pack', {});
    ev(p, 'open-pack', {});
    expect(p.packs['obby-crew']).toBe(1);
    p.xp.total = to(15);
    ev(p, 'open-pack', {});
    expect(p.packs['obby-crew']).toBe(11);
    expect(V.news(p)).toEqual({ from: 4, to: 15, packs: 11, title: 'De Pakjesscheurder' });
    V.markSeen(p);
    expect(V.news(p)).toBe(null);
    expect([V.unlocked(p, 'studioCase'), V.unlocked(p, 'vitrine6')]).toEqual([true, false]);
  });
  it('an old player starts with half of what the save knows, and gets those boosters', () => {
    const p: any = { coins: 0, packs: {}, daily: {}, copies: {}, collection: {},
      stats: { games: 500, wins: 400, losses: 100, packsOpened: 300, auto: { wins: 20, losses: 4, draws: 0 } },
      slabs: [{ cardId: 'gym', grade: 10, finish: 'normal' }, { cardId: 'gym', grade: 8, finish: 'holo' }, { cardId: 'gym', grade: 10, finish: 'normal', paid: 900 }] };
    V.settle(p);
    expect(p.xp.road).toEqual({ duelist: (400 * 30 + 100 * 10 + 20 * 15 + 4 * 5) / 2, trader: 0, collector: Math.floor((300 * 5 + 2 * 10 + 25) / 2) });
    expect(V.of(p)).toBeGreaterThanOrEqual(5);
    expect(p.packs['obby-crew']).toBe(V.of(p) - 1);   // one for every level above 1
    expect(V.info(p)).toMatchObject({ level: V.of(p), title: R.title(p.xp.road, V.of(p)) });
    expect(V.pending(p)).toBe(false);   // what they own is remembered, without XP
    const total = p.xp.total;
    V.settle(p);
    expect(p.xp.total).toBe(total);
  });
});

describe('with the market’s own buttons', () => {
  const start = () => { Save.create('Greedy'); Save.changeMe((p: any) => { p.coins = 1e7; V.settle(p); }); };
  /* The shop's shelf starts empty: another player sells it some slabs first. */
  const stocked = async () => {
    Save.create('Seller');
    for (const [i, card] of ['gym', 'arcade', 'gym'].entries()) {
      Save.changeMe((p: any) => { p.slabs.push({ id: 'seed' + i, cardId: card, at: 1, cert: i, grade: 9, finish: 'normal', scores: Cp.scoresFor(9, Math.random) }); });
      await M.quickSell('seed' + i);
    }
    start();
  };
  const xp = () => Save.me().xp.total;
  const cards = () => Object.keys(Save.me().xp.firsts).length;

  it('buying and selling straight on gives no XP (only a card you never had counts, once)', async () => {
    await stocked();
    let loops = 0;
    for (let round = 0; round < 6; round++) {
      const x = (await M.getStock()).stock[0];
      if (!x) break;
      const got = (await M.buy(x.id)).slab;
      const before = xp(), had = cards();
      clock += HOUR;   // past the undo and the resale wait, still the same day
      expect((await M.quickSell(got.id)).coins).toBeGreaterThan(0);
      expect(xp() - before).toBe(10 * (cards() - had));
      expect(cards() - had).toBeLessThanOrEqual(1);
      loops++;
    }
    expect(loops).toBeGreaterThan(0);
    expect(Save.me().xp.road.trader).toBe(0);
  });
  it('a bought slab counts as a first copy only after its undo', async () => {
    await stocked();
    const x = (await M.getStock()).stock[0];
    const got = (await M.buy(x.id)).slab;
    expect(V.pending(Save.me())).toBe(false);
    expect(xp()).toBe(0);
    await M.undoBuy(got.id);
    expect(xp()).toBe(0);
    await M.buy((await M.getStock()).stock[0].id);
    clock += HOUR;
    expect(V.pending(Save.me())).toBe(true);
    Save.changeMe((p: any) => { V.settle(p); });
    expect(xp()).toBe(10);
  });
  it('a slab you graded yourself pays Trader XP at once', async () => {
    start();
    const s = { id: 's1', cardId: 'gym', at: clock, cert: 1, grade: 9, finish: 'normal', own: true, scores: Cp.scoresFor(9, Math.random) };
    Save.changeMe((p: any) => { p.slabs.push(s); V.settle(p); });
    const before = Save.me().xp.road.trader;
    const pay = (await M.quickSell('s1')).coins;
    expect(Save.me().xp.road.trader - before).toBe(Math.min(10, Math.floor(pay / 500)));
    expect((await M.getStock()).stock.some((x: any) => 'own' in x)).toBe(false);   // the mark leaves with the slab
  });
  it('a pack from the shop and the daily spin', () => {
    start();
    ctx.MosjesStore.buy('obby-crew', 1);
    const had = cards();
    ctx.MosjesStore.open('obby-crew');
    expect(xp()).toBe(5 + 10 * (cards() - had));
    const before = xp(), prize = ctx.MosjesWheelRules.PRIZES.find((x: any) => x.kind === 'coins');
    Save.changeMe((p: any) => { ctx.MosjesWheel.give(p, { prize, inner: { prize: null } }, L.day(clock)); });
    expect(xp() - before).toBe(5);
  });
});
