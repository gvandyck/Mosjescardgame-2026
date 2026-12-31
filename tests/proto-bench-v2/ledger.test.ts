// Coin sinks phase 0 (8 Dec 2026): the coin ledger. Every coin change carries a reason, and the day totals add up to what
// happened to your coins. Loads the real browser files into a vm, like market-loops.test.ts.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/app/packs-opened.js', 'js/app/owned.js',
  'js/app/gifts.js', 'js/app/game-rewards.js', 'js/app/wheel-rules.js', 'js/app/wheel.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js',
  'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js', 'js/market/loose.js', 'js/market/loose-local.js',
  'js/market/bots.js', 'js/market/service.js', 'js/app/store.js', 'js/app/sell-raw.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesLedger: L, MosjesSave: Save, MosjesMarketWorld: W, MosjesCopies: Cp } = ctx;
const M = ctx.MarketService;

const NOW = Date.UTC(2026, 11, 8, 11, 0, 0), DAY = 864e5;
let clock = NOW;
beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = NOW;
  L.now = () => clock;
  W.realNow = () => clock;
  W.reset();
});

describe('MosjesLedger.change', () => {
  it('adds and takes coins and writes the day totals per reason', () => {
    const p: any = { coins: 500 };
    expect(L.change(p, 200, 'win')).toBe(true);
    expect(L.change(p, -300, 'pack')).toBe(true);
    expect(L.change(p, -100, 'sink:studio')).toBe(true);
    expect(L.change(p, -50, 'sink:rent')).toBe(true);
    expect(p.coins).toBe(250);
    expect(p.ledger.days[L.day(NOW)]).toEqual({ in: 200, out: 450, by: { win: 200, pack: -300, 'sink:studio': -100, 'sink:rent': -50 } });
  });
  it('never goes below 0: false, and nothing changes', () => {
    const p: any = { coins: 100 };
    expect(L.change(p, -101, 'pack')).toBe(false);
    expect(p).toEqual({ coins: 100 });
    expect(L.change(p, -100, 'pack')).toBe(true);
    expect(p.coins).toBe(0);
  });
  it('refuses a change without a known reason', () => {
    const p: any = { coins: 100 };
    [undefined, '', 'because', 'sink:', 'sink:Studio'].forEach((r) => expect(() => L.change(p, 1, r)).toThrow());
    expect(() => L.change(p, NaN, 'win')).toThrow();
    expect(p).toEqual({ coins: 100 });
  });
  it('godmode top-ups stay out of the totals', () => {
    const p: any = { coins: 0 };
    L.change(p, 9999, 'godmode');
    expect(p).toEqual({ coins: 9999 });
  });
  it('keeps 30 days and sums the last 7', () => {
    const p: any = { coins: 0 };
    for (let i = 39; i >= 0; i--) { clock = NOW - i * DAY; L.change(p, 10, 'win'); }
    clock = NOW;
    expect(Object.keys(p.ledger.days)).toHaveLength(30);
    expect(L.sum(p.ledger, 7)).toMatchObject({ in: 70, out: 0, by: { win: 70 } });
    expect(L.sum(p.ledger, 7).days[0].day).toBe(L.day(NOW));
  });
});

describe('every coin change goes through the ledger', () => {
  const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  it('no file but ledger.js writes a player’s coins', () => {
    const bad: string[] = [];
    files(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && !f.endsWith('ledger.js')).forEach((f) => {
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        const text = line.replace('total.coins += r.coins;', '')   // loose-fire.js: a tally for the screen, not a player
          .replace('r.coins += a.coins || 0;', '');               // vault-sell-run.js: the same, a run's tally (the market wrote the coins)
        const direct = /(\.coins|\[['"]coins['"]\])\s*([-+*/]?=)(?!=)/.test(text);
        const saved = /Save\.update\(.*\bcoins:(?!\s*p\.coins\b)/.test(text);
        if (direct || saved) bad.push(path.relative(ROOT, f) + ':' + (i + 1) + '  ' + line.trim());
      });
    });
    expect(bad).toEqual([]);
  });
});

/* What happened to a player’s coins must be exactly what their totals say. */
const adds = (p: any, start: number) => expect(p.coins - start).toBe(Object.values(L.sum(p.ledger, 30).by).reduce((a: number, b: any) => a + b, 0));
const START = 1e7;
const player = (name: string) => {
  Save.create(name);
  Save.changeMe((p: any) => { p.coins = START; });
  return Save.current().id;
};
const give = (grade = 9) => {
  const s = { id: 's' + Math.random().toString(36).slice(2, 8), cardId: 'gym', at: 1, cert: 1, grade, finish: 'normal', scores: Cp.scoresFor(grade, Math.random) };
  Save.changeMe((p: any) => { p.slabs.push(s); });
  return s;
};
const by = () => L.sum(Save.me().ledger, 30).by;

describe('the reasons, with the game’s own buttons', () => {
  it('shop, deals, undo, quick sell and loose cards', async () => {
    player('Gandoe');
    expect(ctx.MosjesStore.buy('obby-crew', 1).ok).toBe(true);
    expect(by().pack).toBeLessThan(0);

    const deal = (await M.getWeeklyDeals()).deals[0];
    const got = (await M.buyDeal(deal.id)).slab;
    expect(by().deal).toBeLessThan(0);
    expect((await M.undoBuy(got.id)).coins).toBeGreaterThan(0);
    expect(by().undo).toBe(-by().deal);

    expect((await M.quickSell(give().id)).coins).toBeGreaterThan(0);
    expect(by().sell).toBeGreaterThan(0);

    const pulled = ctx.MosjesStore.open('obby-crew').cards;
    expect(pulled.length).toBeGreaterThan(0);
    const before = by().sell;
    const card = pulled.find((c: any) => c.finish === 'normal') || pulled[0];
    expect((await M.sellRaw([{ id: card.id, uid: card.uid }])).copies).toBe(1);
    expect(by().sell).toBeGreaterThan(before);
    expect((await M.buyRaw(card.id, card.finish)).price).toBeGreaterThan(0);
    expect(by().buy).toBeLessThan(0);
    adds(Save.me(), START);
  });
  it('a friend’s listing: one side is friend-sell, the other friend-buy', async () => {
    const seller = player('Gandoe');
    const l = (await M.listForPlayers(give().id, 500, 1)).listing;
    const buyer = player('Coert');
    expect((await M.buyListing(l.id)).price).toBe(500);
    expect(by()).toEqual({ 'friend-buy': -500 });
    adds(Save.me(), START);
    Save.use(seller);
    expect(by()).toEqual({ 'friend-sell': 500 });
    adds(Save.me(), START);
    expect(buyer).not.toBe(seller);
  });
  it('game rewards, the daily spin and presents', () => {
    player('Gandoe');
    Save.changeMe((p: any) => { ctx.MosjesRewards.give(p, 'win', false, L.day(NOW)); });
    Save.changeMe((p: any) => { ctx.MosjesRewards.give(p, 'win', false, L.day(NOW), 'auto'); });
    const prize = ctx.MosjesWheelRules.PRIZES.find((x: any) => x.kind === 'coins');
    Save.changeMe((p: any) => { ctx.MosjesWheel.give(p, { prize, inner: { prize: null } }, L.day(NOW)); });
    expect(by()).toMatchObject({ win: 200, auto: 200, spin: prize.coins });
    const coert: any = { name: 'Coert', createdAt: 0, coins: 60, stats: {} };
    const given = ctx.MosjesGifts.apply(coert);
    expect(given.length).toBeGreaterThan(0);
    expect(coert.coins).toBe(1337);
    expect(L.sum(coert.ledger, 30).by).toEqual({ gift: 1337 - 60 });
    adds(Save.me(), START);
  });
});
