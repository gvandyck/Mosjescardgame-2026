// Gandalf, 26 Dec 2026: a No. 1 slab broke in the Slab Studio (10 → 9.5). The No. 2 keeps its No. 2, but it is now the
// lowest number left, so its price goes up. Numbers: js/market/config.js lowNo; the rule: js/market/low-no.js.
// Loads the real browser files into a vm, like market.test.ts.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/app/slab-extras.js', 'js/app/studio.js', 'js/app/profile-worth.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/bots.js', 'js/market/service.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' } });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => { const at = path.join(ROOT, f); if (fs.existsSync(at)) vm.runInContext(fs.readFileSync(at, 'utf8'), ctx, { filename: f }); });
const { MosjesMarketConfig: CFG, MosjesMarketPrices: Pr, MosjesMarketWorld: W, MosjesSave: Save, MosjesStudio: Studio, MosjesLowNo: Low } = ctx;
const M = ctx.MarketService, CARD = 'ff-haaltje-nemen', START = Date.UTC(2026, 11, 26, 13, 0, 0);
CFG.swing.amount = 0;
CFG.supply.on = false;
CFG.npcs.on = false;
CFG.wobble = [1, 1];
const ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
const plain = (g = 10, f = 'wavey') => Pr.live(CARD, g, f, 1, false);

/* Slabs of one card, numbered by the game's own list, all in one vault. */
async function own(n: number, finish = 'wavey') {
  for (let i = 1; i <= n; i++) {
    const s: any = { id: 'h' + i, cardId: CARD, grade: 10, finish, holo: true, scores: ten, cert: i, at: i };
    const no = (await M.claimTopper(s)).no;
    s.topper = { no, of: no };
    Save.changeMe((p: any) => { p.slabs.push(s); });
  }
}
const slab = (id: string) => Save.me().slabs.find((s: any) => s.id === id);
const sells = (id: string) => M.sellNow(slab(id));
function crack(id: string) { Studio.rng = () => 0; const r = Studio.buy(id, { case: slab(id).studio ? 'frost' : 'red' }); expect(r.damaged).toBeTruthy(); }

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  W.realNow = () => START;
  W.rng = () => 0.5;
  W.reset();
  Save.reset();
  Save.create('Gandalf');
  Save.changeMe((p: any) => { p.coins = 1e7; Object.assign(p.xp || (p.xp = {}), { total: 1e6 }); });
});

describe('the lowest numbers left are worth more', () => {
  it('No. 1 +50%, No. 2 +25%, No. 3 +10%, the rest the plain price', async () => {
    await own(5);
    const base = plain();
    expect(['h1', 'h2', 'h3', 'h4', 'h5'].map(sells)).toEqual([1.5, 1.25, 1.1, 1, 1].map((x) => Math.round(base * x)));
  });
  it('No. 1 breaks: No. 2 keeps its number and takes the top price', async () => {
    await own(4);
    crack('h1');
    expect(slab('h1')).toMatchObject({ grade: 9.5 });
    expect(slab('h1').topper).toBeUndefined();
    expect(slab('h2').topper.no).toBe(2);
    expect(['h2', 'h3', 'h4'].map(sells)).toEqual([1.5, 1.25, 1.1].map((x) => Math.round(plain() * x)));
    expect(sells('h1')).toBe(Pr.sellFor(plain(9.5), 9.5, 'wavey'));   // the broken one gets nothing extra
  });
  it('a higher number breaking does nothing for a lower one, and a new 10 never gets a broken number', async () => {
    await own(3);
    const was = sells('h1');
    crack('h2');
    expect(sells('h1')).toBe(was);
    expect(sells('h3')).toBe(Math.round(plain() * 1.25));
    expect((await M.claimTopper({ id: 'new', cardId: CARD, grade: 10, finish: 'wavey' })).no).toBe(4);
  });
  it('each foil has its own row', async () => {
    await own(1, 'holo');
    const holo = sells('h1');
    W.breakNo({ cardId: CARD, finish: 'wavey' }, 1);
    expect(sells('h1')).toBe(holo);
  });
  it('a sold No. 1 still counts: the others stay where they are', async () => {
    await own(2);
    const two = sells('h2');
    await M.quickSell('h1');
    expect(Low.factor(slab('h2'))).toBe(1.25);
    expect(sells('h2')).toBeLessThanOrEqual(two);   // only the usual dip after a sale
  });
});

describe('one price everywhere, and no free coins', () => {
  it('the vault, the Sell page and the coins you get agree', async () => {
    await own(2);
    const q = await M.quote('h1'), now = sells('h1');
    expect(q.sell).toBe(now);
    expect(q.line[q.line.length - 1][1]).toBe(now);
    expect(ctx.MosjesWorth.slab(slab('h1'))).toBe(now);
    expect(M.priceNow(slab('h1'))).toBe(now);
    expect((await M.quickSell('h1')).coins).toBe(now);
  });
  it('sold and bought straight back costs coins, at the No. 1 price both ways', async () => {
    await own(1);
    const got = (await M.quickSell('h1')).coins, x = W.load().stock[0];
    const shown = (await M.getStock()).stock[0].price, paid = (await M.buy(x.id)).price;
    expect(paid).toBe(shown);
    expect(paid).toBeGreaterThan(got);
    expect(sells(x.id)).toBeLessThan(paid);
  });
  it('a Daily Deal 10 that would be No. 1 asks for that, so selling it on never earns', async () => {
    W.tick();
    W.load().deals = [{ id: 'd1', cardId: CARD, grade: 10, finish: 'holo', scores: ten, price: Pr.buyFor(plain(10, 'holo')), at: START, ends: START + 1e7, soldTo: null }];
    const shown = (await M.getWeeklyDeals()).deals[0].price, r = await M.buyDeal('d1');
    expect(r.price).toBe(shown);
    expect(r.slab.topper.no).toBe(1);
    expect(sells(r.slab.id)).toBeLessThanOrEqual(r.price);
  });
  it('switched off, a number is only for show, as before', async () => {
    await own(1);
    CFG.lowNo.on = false;
    try { expect(sells('h1')).toBe(plain()); } finally { CFG.lowNo.on = true; }
  });
});

/* Gandalf, 26 Dec: "let them also count No.": the Market's Trade offers keep 10s, and the No. counts on both sides. */
describe('Trade offers count the No.', () => {
  /* Every card's Holo row starts at this next number. */
  const row = (n: number) => { Pr.cards().forEach((c: any) => { W.load().toppers[c.id + '_holo'] = Array.from({ length: n - 1 }, (_x, i) => c.id + i); }); };
  const offers = () => M.getTradeOffers().then((r: any) => r.offers);

  it('your No. 1 is worth its full price in the offer', async () => {
    await own(1, 'holo'); row(9);
    const o = (await offers())[0], worth = sells('h1');
    expect(worth).toBe(Math.round(plain(10, 'holo') * 1.5));
    expect(o.askNow).toBe(worth);
    expect(o.getNow + o.coins).toBeGreaterThanOrEqual(worth);
    expect(o.getNow + o.coins).toBeLessThanOrEqual(Math.ceil(worth * 1.1));
  });
  it('a 10 that will be No. 1 counts as one, shows it, and is worth what the offer said', async () => {
    await own(1, 'holo');
    const o = (await offers()).find((x: any) => x.get.grade === 10), before = Save.me().coins;
    expect(o.get.topper.no).toBe(1);
    const r = await M.acceptTrade(o.id);
    expect(r.slab.topper.no).toBe(1);
    expect(sells(r.slab.id)).toBe(o.getNow);
    expect(Save.me().coins - before).toBe(o.coins);
  });
  it('a slab that broke after the offer was made: the offer is off', async () => {
    await own(1, 'holo'); row(9);
    const o = (await offers())[0];
    crack('h1');
    expect((await offers()).length).toBe(0);
    expect((await M.acceptTrade(o.id)).error).toMatch(/off/);
  });
});

describe('an autograph on a No. 1 is worth 10.000 (Gandalf, 29 Dec 2026)', () => {
  const sign = (id: string, by = 'player') => Save.changeMe((p: any) => {
    const s = p.slabs.find((x: any) => x.id === id);
    s.signedBy = by; s.sign = { x: .5, y: .5, at: 1, name: 'Gandalf' };
  });
  const unsign = (id: string) => Save.changeMe((p: any) => { const s = p.slabs.find((x: any) => x.id === id); delete s.signedBy; delete s.sign; });
  it('No. 1: +10.000 on the Sell price; without the autograph the plain price again', async () => {
    await own(3);
    const was = sells('h1');
    sign('h1');
    expect(sells('h1')).toBe(was + 10000);
    unsign('h1');
    expect(sells('h1')).toBe(was);
  });
  it('any foil and also a plain 10, always the same 10.000', async () => {
    await own(1, 'normal');
    const was = sells('h1');
    sign('h1');
    expect(sells('h1')).toBe(was + 10000);
  });
  it('sold to the Market and back on its shelf: the autograph is still counted, so buying it and selling it on never earns', async () => {
    await own(1);
    sign('h1');
    const price = sells('h1'), before = Save.me().coins;
    await M.quickSell('h1');
    expect(Save.me().coins - before).toBe(price);
    const back = W.load().stock.find((x: any) => x.id === 'h1' || x.cert === 1);
    expect(back.signedBy).toBe('player');
    expect(Pr.buyFor(W.slabPrice(back))).toBeGreaterThan(price);
  });
  it('nothing on a No. 2 or 3, also not once No. 1 broke; and the broken slab itself loses it', async () => {
    await own(3);
    sign('h1'); sign('h2'); sign('h3');
    const base = plain();
    expect([sells('h2'), sells('h3')]).toEqual([1.25, 1.1].map((x) => Math.round(base * x)));
    crack('h1');
    expect(sells('h2')).toBe(Math.round(base * 1.5));
    expect(sells('h1')).toBe(Pr.sellFor(plain(9.5), 9.5, 'wavey'));
  });
  it('a made-up autograph, a Traded Slab and a slab without a number get nothing', () => {
    const s = { cardId: CARD, grade: 10, finish: 'wavey', topper: { no: 1, of: 1 } }, name = { x: .5, y: .5, at: 1, name: 'Gandalf' };
    expect(Low.signed({ ...s, signedBy: 'player', sign: name })).toBe(10000);
    expect(Low.signed({ ...s, signedBy: 'someone', sign: name })).toBe(0);
    expect(Low.signed({ ...s, signedBy: 'player', sign: {} })).toBe(0);
    expect(Low.signed({ ...s, signedBy: 'obby', sign: name, ruil: { week: 1, at: 1 } })).toBe(0);
    expect(Low.signed({ ...s, topper: undefined, signedBy: 'player', sign: name })).toBe(0);
    expect(Low.signed({ ...s, grade: 9.5, signedBy: 'player', sign: name })).toBe(0);
  });
  it('an autograph never pays for itself, and the price is a plain 10.000 on top, not multiplied', () => {
    expect(CFG.lowNo.signed).toBe(10000);
    expect(CFG.lowNo.signed).toBeLessThan(ctx.MosjesSinks.sign.prices.silver);
    const s = { cardId: CARD, grade: 10, finish: 'wavey', topper: { no: 1, of: 1 }, signedBy: 'player', sign: { x: .5, y: .5, at: 1, name: 'Gandalf' } };
    expect(Low.price(1000, s)).toBe(1500 + 10000);
  });
});
