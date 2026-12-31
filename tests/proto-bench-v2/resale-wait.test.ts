// Bench v2 (7 Dec 2026, Coert's playtest, handoff section 4): a bought slab can be sold 1 hour later (was 24), and a buy can
// be taken back for 2 minutes. The undo must never make money (Gandalf, 7 Dec: "close loopholes pls").
// The real browser files in a vm with a fake localStorage and a fake clock (like market.test.ts).
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js',
  'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js', 'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js',
  'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js', 'js/market/bots.js', 'js/market/service.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' } });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketConfig: CFG, MosjesMarketPrices: Pr, MosjesMarketWorld: W, MosjesSave: Save } = ctx;
const M = ctx.MarketService;
CFG.swing.amount = 0;   // the price stands still unless a move of ours pushes it

function rng(seed = 1) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const START = Date.UTC(2026, 11, 2, 11, 0, 0);
const MIN = 60e3, HOUR = 3600e3;
let clock = START;

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = START;
  W.realNow = () => clock;
  W.rng = rng(7);
  W.reset();
  Save.reset();
  Save.create('Gandalf');
  Save.changeMe((p: any) => { p.coins = 100000; });
});
const me = () => Save.me();
const heat = () => W.load().heat;
const h = (id: string) => (heat()[id] == null ? 1 : heat()[id]);
let n = 0;
const slabData = (cardId: string, grade: number, id = 'x' + (++n)) => ({ id, cardId, grade, finish: 'normal', holo: false, at: 1, cert: 1, scores: Cp.scoresFor(grade, Math.random) });
function giveSlab(cardId: string, grade = 8) {
  const s = slabData(cardId, grade);
  Save.changeMe((p: any) => { p.slabs.push(s); });
  return s;
}
/* A slab on the Market's shelf. */
function shelf(cardId: string, grade = 8) {
  const s: any = Object.assign(slabData(cardId, grade), { inAt: clock - HOUR });
  W.tick(); W.load().stock.push(s); W.save();
  return s;
}
const cards = () => Pr.cards();
const MOSJE = 'michelle-iron-tuk';
const sameType = () => cards().find((c: any) => c.id !== MOSJE && c.type === Pr.typeOf(MOSJE) && Pr.friendOf(c.id) !== Pr.friendOf(MOSJE)).id;

describe('the resale wait, when it is switched on (1 hour; off since 7 Dec)', () => {
  beforeEach(() => { CFG.resaleWaitMinutes = 60; });
  afterEach(() => { CFG.resaleWaitMinutes = 0; });
  it('config: off, and the buy undo stays 2 minutes', () => {
    CFG.resaleWaitMinutes = 0;
    expect(CFG.buyUndoMinutes).toBe(2);
  });
  it('a bought slab cannot be sold or listed before 1 hour, and can after it', async () => {
    const got = (await M.buy(shelf(MOSJE).id)).slab;
    clock += 18 * MIN;
    expect((await M.quickSell(got.id)).error).toMatch(/in 42 min/);
    expect((await M.listForPlayers(got.id, 500, 1)).error).toMatch(/in 42 min/);
    clock += 42 * MIN;
    expect((await M.quickSell(got.id)).error).toBeFalsy();
  });
  it('a slab still waiting under the old 24-hour rule can be sold 1 hour after it was bought', async () => {
    const old: any = giveSlab(MOSJE);
    Save.changeMe((p: any) => { const s = p.slabs.find((x: any) => x.id === old.id); s.at = clock - 2 * HOUR; s.heldUntil = s.at + 24 * HOUR; });
    expect((await M.quickSell(old.id)).error).toBeFalsy();
    const fresh: any = giveSlab(MOSJE);
    Save.changeMe((p: any) => { const s = p.slabs.find((x: any) => x.id === fresh.id); s.at = clock - 30 * MIN; s.heldUntil = s.at + 24 * HOUR; });
    expect((await M.quickSell(fresh.id)).error).toMatch(/in 30 min/);
  });
});

describe('undo a buy for 2 minutes', () => {
  it('a Market slab: full price back, Heat back, the slab back on the shelf, the sale gone from the history', async () => {
    const x = shelf(MOSJE), other = sameType();
    const before = { coins: me().coins, own: h(MOSJE), type: h(other), sales: W.load().sales.length };
    const r = await M.buy(x.id);
    expect(h(MOSJE)).toBeGreaterThan(1.05);
    clock += MIN;
    expect(await M.undoBuy(r.slab.id)).toMatchObject({ coins: r.price });
    expect(me().coins).toBe(before.coins);
    expect(me().slabs).toHaveLength(0);
    expect(h(MOSJE)).toBeCloseTo(before.own, 2);
    expect(h(other)).toBeCloseTo(before.type, 2);
    expect(W.load().sales).toHaveLength(before.sales);
    const back = W.load().stock.find((s: any) => s.id === x.id);
    expect(back).toBeTruthy();
    expect(back.undo).toBeUndefined();
    expect(back.heldUntil).toBeUndefined();
    expect(back.inAt).toBe(x.inAt);
    expect((await M.buy(x.id)).error).toBeFalsy();   // and it can be bought again
  });
  it('Heat at the ceiling: buy + undo leaves it where it was', async () => {
    const x = shelf(MOSJE);
    W.load().heat[MOSJE] = CFG.heat.max; W.save();
    const r = await M.buy(x.id);
    await M.undoBuy(r.slab.id);
    expect(h(MOSJE)).toBeCloseTo(CFG.heat.max, 6);
  });
  it('a Daily Deal: money back and the deal is for sale again', async () => {
    const d = (await M.getWeeklyDeals()).deals[0], coins = me().coins;
    const r = await M.buyDeal(d.id);
    await M.undoBuy(r.slab.id);
    expect(me().coins).toBe(coins);
    expect(W.load().deals.find((x: any) => x.id === d.id).soldTo).toBeFalsy();
    expect((await M.buyDeal(d.id)).error).toBeFalsy();
  });
  it('a friend\'s listing: the friend gets the slab and the listing back, and gives the coins back', async () => {
    const seller = Save.current().id;
    const s = giveSlab(MOSJE);
    const l = (await M.listForPlayers(s.id, 500, 3)).listing;
    const sellerCoins = me().coins;
    Save.logout(); Save.create('Coert');
    const coins = me().coins;
    const r = await M.buyListing(l.id);
    expect((await M.undoBuy(r.slab.id)).error).toBeFalsy();
    expect(me().coins).toBe(coins);
    expect(me().slabs).toHaveLength(0);
    expect(W.load().listings.map((x: any) => x.id)).toContain(l.id);
    Save.use(seller);
    expect(me().coins).toBe(sellerCoins);
    expect(me().slabs.find((x: any) => x.id === s.id).listing).toBe(l.id);
  });
  it('gone after 2 minutes', async () => {
    const r = await M.buy(shelf(MOSJE).id), coins = me().coins;
    clock += 2 * MIN + 1000;
    expect((await M.undoBuy(r.slab.id)).error).toBeTruthy();
    expect(me().coins).toBe(coins);
    expect(me().slabs).toHaveLength(1);
  });
  it('only a slab you bought has an undo', async () => {
    expect((await M.undoBuy(giveSlab(MOSJE).id)).error).toBeTruthy();
  });
});

describe('a slab bought from a trader', () => {
  const TRADER = 'bot:npc-fleur';
  function traderSlab(more: any = {}) {
    const x = shelf(MOSJE);
    Object.assign(W.load().stock.find((s: any) => s.id === x.id), { owner: TRADER, ownerName: 'Fleur', markup: 1.2, rival: 'bot:npc-sem', rivalName: 'Sem', takeAt: clock + 3 * HOUR }, more);
    W.save();
    return JSON.parse(JSON.stringify(W.load().stock.find((s: any) => s.id === x.id)));
  }
  it('goes back as it stood (seller, markup, rival, clock)', async () => {
    const was = traderSlab(), coins = me().coins;
    const r = await M.buy(was.id);
    expect((await M.undoBuy(r.slab.id)).error).toBeFalsy();
    expect(me().coins).toBe(coins);
    expect(W.load().stock.find((s: any) => s.id === was.id)).toEqual(was);
  });
  it('an undo never chases a rival away: when its time passed meanwhile, the rival gets the slab', async () => {
    const was = traderSlab({ takeAt: clock + MIN });
    const r = await M.buy(was.id);
    clock += 90e3;
    expect((await M.undoBuy(r.slab.id)).error).toBeFalsy();
    expect((await M.buy(was.id)).error).toMatch(/Sem was faster|gone/);
  });
});

describe('the undo never makes money', () => {
  it('buy to push the price up, sell your older copy, undo the buys: the sale makes the buys final', async () => {
    const mine = giveSlab(MOSJE, 9);
    const a = await M.buy(shelf(MOSJE).id), b = await M.buy(shelf(MOSJE).id);
    expect((await M.quickSell(mine.id)).error).toBeFalsy();
    expect((await M.undoBuy(a.slab.id)).error).toBeTruthy();
    expect((await M.undoBuy(b.slab.id)).error).toBeTruthy();
  });
  it('listing a slab makes your open buys final', async () => {
    const mine = giveSlab(MOSJE, 9), a = await M.buy(shelf(MOSJE).id);
    await M.listForPlayers(mine.id, 900, 1);
    expect((await M.undoBuy(a.slab.id)).error).toBeTruthy();
  });
  it('a Trade offer you accept makes your open buys final', async () => {
    giveSlab(MOSJE, 9);
    const offer = (await M.getTradeOffers()).offers[0];
    const a = await M.buy(shelf(sameType()).id);
    expect((await M.acceptTrade(offer.id)).error).toBeFalsy();
    expect((await M.undoBuy(a.slab.id)).error).toBeTruthy();
  });
  it('a friend sells the card your buy pushed up: your buy is final', async () => {
    const first = Save.current().id;
    const a = await M.buy(shelf(MOSJE).id);
    Save.logout(); Save.create('Coert');
    const theirs = giveSlab(MOSJE, 9);
    expect((await M.quickSell(theirs.id)).error).toBeFalsy();
    Save.use(first);
    expect((await M.undoBuy(a.slab.id)).error).toMatch(/sold a card like this/);
  });
  it('a friend selling another card does not: your buy only pushed its own card', async () => {
    const first = Save.current().id;
    const a = await M.buy(shelf(MOSJE).id);
    Save.logout(); Save.create('Coert');
    expect((await M.quickSell(giveSlab(sameType(), 9).id)).error).toBeFalsy();
    Save.use(first);
    expect((await M.undoBuy(a.slab.id)).error).toBeFalsy();
  });
  it('a sale from BEFORE your buy does not block the undo', async () => {
    const old = giveSlab(MOSJE, 9);
    await M.quickSell(old.id);
    const a = await M.buy(shelf(MOSJE).id);
    expect((await M.undoBuy(a.slab.id)).error).toBeFalsy();
  });
  it('a Trade offer made during the push pays no more once the buys are taken back', async () => {
    const mine = giveSlab(MOSJE, 9);
    heat()[MOSJE] = 0.6; W.save();   // below normal: this is where a push counts for a Trade offer
    const bought: any[] = [];
    for (let i = 0; i < 3; i++) bought.push((await M.buy(shelf(MOSJE).id)).slab);
    const keep = me().slabs.filter((s: any) => s.id !== mine.id);
    Save.changeMe((p: any) => { p.slabs = p.slabs.filter((s: any) => s.id === mine.id); });
    await M.getTradeOffers();   // made now, while the price is up
    Save.changeMe((p: any) => { p.slabs = p.slabs.concat(keep); });
    for (const x of bought) expect((await M.undoBuy(x.id)).error).toBeFalsy();
    const offer = (await M.getTradeOffers()).offers[0];
    const had = (await M.quote(mine.id)).sell, coins = me().coins;
    if (!offer) return;   // it no longer stands: nothing to take
    const t = await M.acceptTrade(offer.id);
    expect(t.error).toBeFalsy();
    expect(me().coins - coins + (await M.quote(t.slab.id)).sell).toBeLessThanOrEqual(had);
  });
  it('at most 5 buys can be taken back at once (more could push the other type down far enough to pay)', async () => {
    const got: any[] = [];
    for (let i = 0; i < 6; i++) got.push((await M.buy(shelf(MOSJE, 7).id)).slab);
    expect((await M.undoBuy(got[0].id)).error).toBeTruthy();
    expect(me().slabs.filter((s: any) => s.undo)).toHaveLength(5);
  });
  it('the undo record never travels with the slab', async () => {
    const a = await M.buy(shelf(MOSJE).id);
    clock += HOUR;
    await M.listForPlayers(a.slab.id, 500, 1);
    expect(W.load().listings[0].slab.undo).toBeUndefined();
  });
});
