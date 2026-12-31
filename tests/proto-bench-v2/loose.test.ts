// Bench v2: loose cards on the Market (Gandalf, 7 Dec 2026: "selling raw cards: they should end up in the market too").
// The core moves and the money check: buying and selling back loses, buying to grade never earns on average, a copy is
// bought only once. Loads the real browser files into a vm. Online rules: cloud/loose-rules.cloud.mjs.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/undo-local.js',
  'js/market/loose.js', 'js/market/loose-local.js', 'js/market/service.js', 'js/app/store.js', 'js/app/sell-raw.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketPrices: Pr, MosjesMarketWorld: W, MosjesSave: Save, MosjesLoose: L, MosjesSellRaw: Raw, MarketService: M, MosjesMarketConfig: C } = ctx;
const ID = 'michelle-iron-tuk';
const me = () => Save.me();
const own = (finish: string) => { let c: any; Save.changeMe((p: any) => { c = Cp.add(p, ID, finish); }); return JSON.parse(JSON.stringify(c)); };

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  W.reset(); Save.reset(); Save.create('Seller');
  Save.changeMe((p: any) => { p.coins = 100000; });
});

describe('selling puts the card on the Market', () => {
  it('pays as before, and the shop offers card, finish and count at one price: no scores', async () => {
    const a = own('holo'), b = own('holo');
    const r = await M.sellRaw([{ id: ID, uid: a.uid }, { id: ID, uid: b.uid }]);
    expect(r.coins).toBe(2 * Raw.price(ID, 'holo'));
    expect(me().coins).toBe(100000 + r.coins);
    expect(me().collection[ID]).toBeUndefined();
    const { loose } = await M.getStock();
    expect(JSON.parse(JSON.stringify(loose))).toEqual([{ cardId: ID, finish: 'holo', count: 2, price: L.ask(ID, 'holo') }]);
    expect((await M.getCard(ID)).loose).toHaveLength(1);
    expect((await M.getBoard({})).cards.find((c: any) => c.cardId === ID).loose).toBe(2);
  });
  it('the buyer gets that very copy, and it can be bought only once', async () => {
    const a = own('normal');
    await M.sellRaw([{ id: ID, uid: a.uid }]);
    const coins = me().coins, price = (await M.getStock()).loose[0].price;
    const [first, second] = [await M.buyRaw(ID, 'normal', price), await M.buyRaw(ID, 'normal', price)];
    expect(first.price).toBe(price);
    expect(second.error).toMatch(/faster/);
    expect(me().coins).toBe(coins - price);
    expect(me().copies[ID]).toHaveLength(1);
    expect(me().copies[ID][0].scores).toEqual(a.scores);
    expect(me().slabs).toHaveLength(0);
  });
  it('never costs more than the button said, and not without the coins', async () => {
    await M.sellRaw([{ id: ID, uid: own('normal').uid }]);
    expect((await M.buyRaw(ID, 'normal', 1)).error).toMatch(/went up/);
    Save.changeMe((p: any) => { p.coins = 0; });
    expect((await M.buyRaw(ID, 'normal')).error).toMatch(/need/);
    expect((await M.getStock()).loose[0].count).toBe(1);
  });
});

describe('no money loop', () => {
  /* The best anyone can do with a bought copy, even knowing its grade: grade and sell it, or sell it back loose. */
  const best = (id: string, f: string, heat: number, trending: boolean) => {
    let sum = 0, weight = 0;
    for (const [g, w] of Raw.pulled(f)) {
      const slab = Pr.sellFor(Pr.live(id, g, f, heat, trending), g, f) - Pr.gradingFee(id, f);
      sum += w * Math.max(Raw.price(id, f), slab); weight += w;
    }
    return sum / weight;
  };
  it('for every card and finish, at a quiet and at the hottest market: dearer than selling back or grading brings', () => {
    const top = C.heat.max * (1 + C.swing.amount * 2);
    let normalPrice = 0, all = 0;
    for (const card of Pr.cards()) for (const f of Cp.FINISHES) {
      for (const [heat, trending] of [[1, false], [1.5, false], [top, true]] as [number, boolean][]) {
        const price = L.price({ cardId: card.id, finish: f }, (id: string, g: number, fin: string) => Pr.live(id, g, fin, heat, trending));
        expect(price, card.id + ' ' + f + ' ×' + heat).toBeGreaterThan(Raw.price(card.id, f));
        expect(price, card.id + ' ' + f + ' ×' + heat).toBeGreaterThan(best(card.id, f, heat, trending));
        if (heat === 1) { all++; if (price === L.ask(card.id, f)) normalPrice++; }
      }
    }
    expect(normalPrice / all).toBeGreaterThan(0.95);   // a quiet market asks the normal price: the value plus a fifth
  });
  it('a buy moves no price (no Heat) and cannot be undone', async () => {
    await M.sellRaw([{ id: ID, uid: own('normal').uid }]);
    const heat = JSON.stringify(W.load().heat);
    await M.buyRaw(ID, 'normal');
    expect(JSON.stringify(W.load().heat)).toBe(heat);
    expect(W.load().sales).toHaveLength(0);
  });
});
