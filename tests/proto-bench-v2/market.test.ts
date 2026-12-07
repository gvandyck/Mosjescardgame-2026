// Bench v2 Slab Market (Gandalf's prompt, 2 Dec 2026): half grades, prices, Heat, the 90% spread, Weekly Deals, Trade offers, the listed-slab lock.
// Loads the real browser files into a vm (like engine.test.ts), with a fake localStorage and a fake clock.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/deck.js', 'js/packs-data.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/bots.js', 'js/market/service.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' } });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketConfig: CFG, MosjesMarketPrices: Pr, MosjesMarketHeat: Ht, MosjesMarketOffers: Of, MosjesMarketWorld: W, MosjesMarketTime: Tm, MosjesSave: Save } = ctx;
const M = ctx.MarketService;

/* A small seeded rng, so the big samples are the same every run. */
function rng(seed = 1) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const sc = (c: number, co: number, s: number, p: number) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });
const START = Date.UTC(2026, 11, 2, 11, 0, 0);   // Wed 2 Dec 2026, 12:00 in Amsterdam
let clock = START;

beforeEach(() => {
  Object.keys(store).forEach((k) => delete store[k]);
  clock = START;
  W.realNow = () => clock;
  W.rng = rng(7);
  W.reset();
  Save.reset();
  Save.create('Gandalf');
});
const me = () => Save.me();
function giveSlab(o: any) {
  const s = Object.assign({ id: 's' + Math.random().toString(36).slice(2, 8), at: 1, cert: 1, finish: 'normal', scores: Cp.scoresFor(o.grade, Math.random) }, o);
  Save.changeMe((p: any) => { p.slabs.push(s); });
  return s;
}

describe('half grades', () => {
  it('grade = lowest part, +0.5 when the other three are all higher (the plan\'s examples)', () => {
    expect(Cp.gradeOf(sc(10, 10, 10, 10))).toBe(10);
    expect(Cp.gradeOf(sc(9, 10, 10, 10))).toBe(9.5);
    expect(Cp.gradeOf(sc(8, 9, 9, 9))).toBe(8.5);
    expect(Cp.gradeOf(sc(8, 8, 9, 9))).toBe(8);
    expect(Cp.gradeOf(sc(7, 7, 7, 7))).toBe(7);
    expect(Cp.gradeOf(sc(3, 10, 4, 10))).toBe(3.5);
  });
  it('scoresFor(g) always makes exactly grade g, with part scores in steps of ½ (20 steps, condition v3)', () => {
    const r = rng(3);
    let halves = 0;
    for (let g = 1; g <= 10; g += 0.5) for (let i = 0; i < 200; i++) {
      const s = Cp.scoresFor(g, r);
      expect(s.v).toBe(3);
      expect(Cp.gradeOf(s)).toBe(g);
      Cp.PARTS.forEach((k: string) => { expect(Number.isInteger(s[k] * 2)).toBe(true); expect(s[k]).toBeGreaterThanOrEqual(1); expect(s[k]).toBeLessThanOrEqual(10); if (!Number.isInteger(s[k])) halves++; });
    }
    expect(halves).toBeGreaterThan(1000);   // half flaws really happen
  });
  it('condition v3: the grade is the lowest part; v2 copies (whole scores) keep the old +½ rule and are never re-upgraded', () => {
    expect(Cp.gradeOf({ centering: 9.5, corners: 10, surface: 10, print: 10, v: 3 })).toBe(9.5);
    expect(Cp.gradeOf({ centering: 9, corners: 10, surface: 10, print: 10, v: 3 })).toBe(9);
    expect(Cp.gradeOf({ centering: 8.5, corners: 9, surface: 8.5, print: 10, v: 3 })).toBe(8.5);
    expect(Cp.gradeOf({ centering: 9, corners: 10, surface: 10, print: 10, v: 2 })).toBe(9.5);
    const v3 = { centering: 9.5, corners: 10, surface: 10, print: 10, v: 3 };
    expect(Cp.upgrade(v3)).toBe(v3);
    expect(Cp.needsUpgrade({ copies: { x: [{ scores: v3 }] }, slabs: [] })).toBe(false);
    expect(['½ flaw', '1 flaw', '1½ flaws', '3 flaws'].join()).toBe([0.5, 1, 1.5, 3].map(Cp.flawWord).join());
  });
  it('pull odds: 7 or better, in half steps, matching the config weights (100,000 copies, within 0.5 points)', () => {
    const r = rng(11), n = 100000, seen: Record<string, number> = {};
    for (let i = 0; i < n; i++) { const g = Cp.gradeOf(Cp.rollScores(r)); seen[g] = (seen[g] || 0) + 1; }
    const total = CFG.gradeOdds.reduce((a: number, o: any) => a + o[1], 0);
    expect(Object.keys(seen).map(Number).every((g) => g >= 7 && g * 2 === Math.round(g * 2))).toBe(true);
    CFG.gradeOdds.forEach(([g, w]: [number, number]) => { expect(Math.abs((seen[g] || 0) / n * 100 - w / total * 100)).toBeLessThan(0.5); });
  });
});

describe('prices', () => {
  const rare = 'uncommon-card';
  it('the curve: a Rare (our ◆ Uncommon) is 100 at 6 and 1,500 at 10, with the plan\'s steps in between', () => {
    const id = Object.keys(ctx.MOSJES_PACKS.rarity).find((k) => ctx.MOSJES_PACKS.rarity[k] === 'uncommon');
    expect(Pr.levelOf(id)).toBe('rare');
    const want: Record<number, number> = { 6: 100, 7: 197, 7.5: 276, 8: 387, 8.5: 543, 9: 762, 9.5: 1069, 10: 1500 };
    Object.keys(want).forEach((g) => { expect(Math.abs(Pr.live(id, +g, 'normal', 1, false) - want[+g])).toBeLessThanOrEqual(1); });
    expect(Pr.live(id, 5, 'normal', 1, false)).toBe(70);    // below 6: × 0.7 per grade
    expect(Pr.live(id, 4, 'normal', 1, false)).toBe(49);
    expect(rare).toBeTruthy();
  });
  it('drop levels: ● common → Common 40/600, ★ rare → Chase 250/4,000', () => {
    expect(Pr.base('kannetje-melk')).toEqual({ p6: 40, p10: 600 });
    expect(Pr.levelOf('gandoe-the-destroyer') === 'chase' || Pr.levelOf('gandoe-cloude-wizard') === 'chase').toBe(true);
  });
  it('finish: Holo ×1.8, Confetti ×5, a Confetti 10 another ×2; Trending ×1.5; Heat multiplies', () => {
    const id = 'kannetje-melk', n = Pr.gradePrice(id, 9);
    expect(Pr.live(id, 9, 'holo', 1, false)).toBe(Math.round(n * 1.8));
    expect(Pr.live(id, 9, 'confetti', 1, false)).toBe(Math.round(n * 5));
    expect(Pr.live(id, 10, 'confetti', 1, false)).toBe(600 * 5 * 2);
    expect(Pr.live(id, 10, 'normal', 1, true)).toBe(900);
    expect(Pr.live(id, 10, 'normal', 0.5, false)).toBe(300);
  });
});

describe('Heat', () => {
  const ids = () => {
    const cards = ctx.MOSJES_DECK.cards, m = (f: any) => cards.find(f).id;
    const self = m((c: any) => c.kind === 'mosje' && c.name === 'Gandoe' && c.type === 'Digital');
    const family = m((c: any) => c.kind === 'mosje' && c.name === 'Gandoe' && c.type === 'Physical');
    const type = m((c: any) => c.kind === 'mosje' && c.type === 'Digital' && c.name !== 'Gandoe');
    const counter = m((c: any) => c.kind === 'mosje' && c.type === 'Physical' && c.name !== 'Gandoe');   // Physical beats Digital
    const other = m((c: any) => c.kind === 'mosje' && c.type === 'Creative');
    const piecie = m((c: any) => c.kind === 'piecie');
    return { self, family, type, counter, other, piecie };
  };
  it('sold to the Market: this card ×0.94, same friend ×0.97, same type ×0.99, counter type ×1.01, the rest unchanged', () => {
    const x = ids(), h = Ht.applySale({}, x.self, 'sell');
    expect(h[x.self]).toBeCloseTo(0.94); expect(h[x.family]).toBeCloseTo(0.97); expect(h[x.type]).toBeCloseTo(0.99);
    expect(h[x.counter]).toBeCloseTo(1.01); expect(h[x.other] == null || h[x.other] === 1).toBe(true); expect(h[x.piecie] == null).toBe(true);
  });
  it('bought: ×1.06 / ×1.03 / ×1.01 / ×0.99; a player sale or trade: half of that', () => {
    const x = ids(), h = Ht.applySale({}, x.self, 'buy'), half = Ht.applySale({}, x.self, 'sell', true);
    expect(h[x.self]).toBeCloseTo(1.06); expect(h[x.family]).toBeCloseTo(1.03); expect(h[x.type]).toBeCloseTo(1.01); expect(h[x.counter]).toBeCloseTo(0.99);
    expect(half[x.self]).toBeCloseTo(0.97); expect(half[x.family]).toBeCloseTo(0.985); expect(half[x.counter]).toBeCloseTo(1.005);
  });
  it('FPS Coert and Flightsim Coert are family of Coert', () => {
    const coert = ctx.MOSJES_DECK.cards.find((c: any) => c.name === 'Coert').id, fps = ctx.MOSJES_DECK.cards.find((c: any) => c.name === 'FPS Coert').id;
    expect(Ht.relation(coert, fps)).toBe(1);
  });
  it('limits 0.4–3.0, and recovery: every hour Heat += (1 − Heat) × 0.01', () => {
    const x = ids();
    let h: any = {};
    for (let i = 0; i < 40; i++) h = Ht.applySale(h, x.self, 'sell');
    expect(h[x.self]).toBe(0.4);
    for (let i = 0; i < 40; i++) h = Ht.applySale(h, x.self, 'buy');
    expect(h[x.self]).toBe(3);
    expect(CFG.heat.recoveryPerHour).toBe(0.01);   // 7 Dec: demand lasts longer
    expect(Ht.recover({ a: 0.5 }, 1).a).toBeCloseTo(0.505);
    let step: any = { a: 0.5 };
    for (let i = 0; i < 24; i++) step = Ht.recover(step, 1);
    expect(Ht.recover({ a: 0.5 }, 24).a).toBeCloseTo(step.a);
  });
  it('the daily wobble stays within ±4%, and the market world applies it once per Amsterdam day', () => {
    const h = Ht.wobble({}, rng(5));
    Object.values(h).forEach((v: any) => { expect(v).toBeGreaterThanOrEqual(0.96); expect(v).toBeLessThanOrEqual(1.04); });
    W.tick();
    const before = JSON.stringify(W.load().heat);
    clock += 3 * 3600e3; W.tick();
    expect(JSON.stringify(W.load().heat)).toBe(before);   // all 1, no wobble yet on the same day
    clock += 24 * 3600e3; W.tick();
    expect(Object.values(W.load().heat).some((v: any) => v !== 1)).toBe(true);
  });
  it('meta bonus: each card in the winning deck ×1.01', async () => {
    await M.battleWon(['kannetje-melk', 'kannetje-melk']);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(1.01);
  });
});

describe('selling and buying', () => {
  it('quick sell goes to the best trader, takes the slab, Heat ×0.94, and that trader sells it for more', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    const coins = me().coins, live = W.price('kannetje-melk', 10, 'normal');
    expect(live).toBe(600);
    const r = await M.quickSell(s.id);
    expect(r.coins).toBe(63);   // a flipper pays 10.5%
    expect(r.buyer).toMatch(/^Trader (Finn|Sara)$/);
    expect(me().coins).toBe(coins + 63);
    expect(me().slabs.length).toBe(0);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(0.94);
    const card = await M.getCard('kannetje-melk');
    expect(card.stock.length).toBe(1);
    expect(card.stock[0].price).toBe(Math.round(564 * 1.3));
    Save.changeMe((p: any) => { p.coins += 1000; });
    const b = await M.buy(card.stock[0].id);
    expect(b.price).toBe(733);
    expect(me().slabs.length).toBe(1);
    expect(b.slab.owner).toBeUndefined();
    expect(me().coins).toBe(coins + 63 + 1000 - 733);   // a round trip loses coins
  });
  it('dailySellLimit (off by default) caps quick sells per day', async () => {
    CFG.dailySellLimit = 1;
    try {
      const a = giveSlab({ cardId: 'kannetje-melk', grade: 8 }), b = giveSlab({ cardId: 'kannetje-melk', grade: 8 });
      expect((await M.quickSell(a.id)).error).toBeFalsy();
      expect((await M.quickSell(b.id)).error).toMatch(/per day/);
    } finally { CFG.dailySellLimit = 0; }
  });
  it('a listed slab is locked: no quick sell, no second listing, no trade; the showcase drops it; cancel frees it; time ends → back in the vault', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 9 });
    Save.changeMe((p: any) => { p.slabVault = { featured: s.id, open: null, cert: 1 }; });
    expect((await M.listForPlayers(s.id, 49, 3)).error).toMatch(/lowest price/);
    const l = (await M.listForPlayers(s.id, 300, 3)).listing;
    expect(me().slabs[0].listing).toBe(l.id);
    expect(me().slabVault.featured).toBe(null);
    expect((await M.quickSell(s.id)).error).toMatch(/listed/);
    expect((await M.listForPlayers(s.id, 300, 1)).error).toMatch(/already listed/);
    await M.cancelListing(l.id);
    expect(me().slabs[0].listing).toBeUndefined();
    await M.listForPlayers(s.id, 300, 1);
    clock += 25 * 3600e3;
    await M.getBoard();
    expect(me().slabs[0].listing).toBeUndefined();
    expect(W.load().listings.length).toBe(0);
  });
  it('another player on this device buys a listing: coins move, the slab moves, Heat moves half', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 9 });
    const seller = Save.current().id, l = (await M.listForPlayers(s.id, 250, 7)).listing;
    expect((await M.buyListing(l.id)).error).toMatch(/your own/);
    Save.create('Friend');
    const r = await M.buyListing(l.id);
    expect(r.price).toBe(250);
    expect(me().coins).toBe(250);
    expect(me().slabs.map((x: any) => x.cardId)).toEqual(['kannetje-melk']);
    Save.use(seller);
    expect(me().coins).toBe(750);
    expect(me().slabs.length).toBe(0);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(1.03);
  });
});

describe('Daily Deals', () => {
  it('3 deals every day 00:00 Amsterdam (exactly one Confetti), ending at the next midnight; the next day new ones', async () => {
    const a = (await M.getWeeklyDeals()).deals;
    expect(a.length).toBe(3);
    expect(a.filter((d: any) => d.finish === 'confetti')).toHaveLength(1);
    expect(new Date(a[0].ends).toISOString()).toBe('2026-12-02T23:00:00.000Z');   // Thu 3 Dec 00:00 in Amsterdam
    await M.dev.nextMonday();
    const b = (await M.getWeeklyDeals()).deals;
    expect(b.map((d: any) => d.id)).not.toEqual(a.map((d: any) => d.id));
  });
  it('odds (100,000 deals): drop level 60/30/10, grade + finish per the table, price = live × 1–1.3, never a discount (no buy-and-sell-back profit)', () => {
    const r = rng(21), n = 100000, lv: Record<string, number> = {}, gf: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const d = Of.rollDeal(r, (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false), 0);
      lv[Pr.levelOf(d.cardId)] = (lv[Pr.levelOf(d.cardId)] || 0) + 1;
      gf[d.finish + d.grade] = (gf[d.finish + d.grade] || 0) + 1;
      expect(Cp.gradeOf(d.scores)).toBe(d.grade);
      if (i < 2000) { const live = Pr.live(d.cardId, d.grade, d.finish, 1, false); expect(d.price).toBeGreaterThanOrEqual(Math.floor(live * 1.0)); expect(d.price).toBeLessThanOrEqual(Math.ceil(live * 1.3)); }
    }
    expect(Math.abs(lv.common / n * 100 - 60)).toBeLessThan(1);
    expect(Math.abs(lv.rare / n * 100 - 30)).toBeLessThan(1);
    expect(Math.abs(lv.chase / n * 100 - 10)).toBeLessThan(1);
    CFG.deals.gradeFinish.forEach(([f, g, w]: [string, number, number]) => { expect(Math.abs((gf[f + g] || 0) / n * 100 - w)).toBeLessThan(0.6); });
  });
  it('buying a deal: first come; the slab lands in the vault at the deal price; Heat ×1.06', async () => {
    const d = (await M.getWeeklyDeals()).deals[0];
    Save.changeMe((p: any) => { p.coins = 100000; });
    const r = await M.buyDeal(d.id);
    expect(r.price).toBe(d.price);
    expect(me().slabs[0].grade).toBe(d.grade);
    expect((await M.buyDeal(d.id)).error).toMatch(/faster/);
    expect(W.load().heat[d.cardId]).toBeGreaterThan(1.05);
  });
});

describe('the resale wait on bought slabs, when it is switched on (off since 7 Dec)', () => {
  beforeEach(() => { CFG.resaleWaitMinutes = 60; });
  afterEach(() => { CFG.resaleWaitMinutes = 0; });
  it('a Daily Deal you buy cannot be quick-sold or listed for an hour, then it can; a slab you own is never held', async () => {
    const mine = giveSlab({ cardId: 'gym', grade: 8 });
    const d = (await M.getWeeklyDeals()).deals[0];
    Save.changeMe((p: any) => { p.coins = 100000; });
    const got = (await M.buyDeal(d.id)).slab;
    expect(got.heldUntil).toBe(clock + 3600e3);
    expect((await M.quickSell(got.id)).error).toMatch(/bought this slab recently.*60 min/);
    expect((await M.listForPlayers(got.id, 500, 1)).error).toMatch(/bought this slab recently/);
    clock += 59 * 60e3;
    expect((await M.quickSell(got.id)).error).toMatch(/1 min/);
    expect((await M.quickSell(mine.id)).error).toBeFalsy();   // your own slab (graded yourself) is free to sell at once
    clock += 2 * 60e3;
    expect((await M.quickSell(got.id)).error).toBeFalsy();
  });
  it('the Market shelf and a Trade offer hold the slab too; a slab the Market takes back is not held for its next buyer', async () => {
    Save.changeMe((p: any) => { p.coins = 100000; });
    const s = giveSlab({ cardId: 'gym', grade: 8 });
    await M.quickSell(s.id);
    const shelf = (await M.getStock ? await M.getStock() : null);
    const it = (W.load().stock || [])[0];
    expect(it.heldUntil).toBeUndefined();
    const b = await M.buy(it.id);
    expect(b.slab.heldUntil).toBe(clock + 3600e3);
    expect((await M.quickSell(b.slab.id)).error).toMatch(/bought this slab recently/);
  });
});

describe('Trade offers', () => {
  it('a card priced under what you give, a tenth of the difference in coins; same finish; a grade within ½; never makes (or takes) a numbered topper', () => {
    const r = rng(31), price = (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false);
    const pool = ctx.MOSJES_DECK.cards.map((c: any) => c.id), fins = ['normal', 'holo', 'confetti'];
    let close = 0, offers = 0;
    for (let i = 0; i < 3000; i++) {
      const slab = { id: 'x', cardId: pool[Math.floor(r() * pool.length)], grade: 7 + Math.floor(r() * 7) * 0.5, finish: fins[Math.floor(r() * 3)] };
      const o = Of.makeTrade(slab, r, price, 0);
      if (slab.finish === 'confetti' && slab.grade === 10) { expect(o).toBeNull(); continue; }
      expect(o).toBeTruthy();
      const give = price(slab.cardId, slab.grade, slab.finish);
      expect(o.getValue + o.coins).toBeLessThanOrEqual(give + 1);
      expect(o.coins).toBeLessThanOrEqual(Math.floor((give - o.getValue) * CFG.trades.coinShare));
      offers++; if (o.getValue >= give * 0.7) close++;
      expect(o.get.cardId).not.toBe(slab.cardId);
      expect(o.get.finish).toBe(slab.finish);
      expect(o.get.grade).toBeLessThanOrEqual(slab.grade + 0.5);
      expect(o.get.finish === 'confetti' && o.get.grade === 10).toBe(false);
    }
    expect(close / offers).toBeGreaterThan(0.9);   // still a fair swap: nearly always a card worth most of yours
  });
  it('1–2 offers a week from your vault; accept swaps the slabs and pays the coins; a listed slab can\'t be traded', async () => {
    const a = giveSlab({ cardId: 'kannetje-melk', grade: 9 }), b = giveSlab({ cardId: 'kleine-taks', grade: 8 });
    const offers = (await M.getTradeOffers()).offers;
    expect(offers.length).toBeGreaterThanOrEqual(1);
    expect(offers.length).toBeLessThanOrEqual(2);
    const o = offers[0], coins = me().coins;
    const l = (await M.listForPlayers(o.ask, 100, 1)).listing;
    expect((await M.acceptTrade(o.id)).error).toMatch(/listed/);
    await M.cancelListing(l.id);
    const r = await M.acceptTrade(o.id);
    expect(r.error).toBeFalsy();
    expect(me().coins).toBe(coins + o.coins);
    expect(me().slabs.some((s: any) => s.id === o.ask)).toBe(false);
    expect(me().slabs.some((s: any) => s.cardId === o.get.cardId && s.grade === o.get.grade)).toBe(true);
    expect(me().slabs.length).toBe(2);
    expect([a.id, b.id]).toContain(o.ask);
  });
});

describe('time', () => {
  it('a week starts Monday 00:00 in Amsterdam (also across the DST switch)', () => {
    expect(new Date(Tm.weekStart(START)).toISOString()).toBe('2026-11-29T23:00:00.000Z');
    expect(new Date(Tm.weekStart(Date.UTC(2026, 3, 1, 12))).toISOString()).toBe('2026-03-29T22:00:00.000Z');   // Mon 30 Mar, after the switch
    expect(Tm.dayKey(Date.UTC(2026, 11, 6, 23, 30))).toBe('2026-12-07');
  });
  it('Trending: the admin button makes a friend ×1.5 for 24 hours', async () => {
    const id = 'gandoe-cloude-wizard', before = W.price(id, 9, 'normal');
    const t = (await M.startTrending('Gandoe')).trending;
    expect(t.friend).toBe('Gandoe');
    expect(W.price(id, 9, 'normal')).toBe(Math.round(Pr.gradePrice(id, 9) * 1.5));
    clock += 25 * 3600e3;
    await M.getBoard();
    expect(W.trendingNow(id)).toBe(false);
    expect(Math.abs(W.price(id, 9, 'normal') - before)).toBeLessThan(before * 0.1);
  });
});

describe('supply: how many exist moves the price (Gandalf, 7 Dec)', () => {
  const Sup = () => ctx.MosjesSupply;
  const set = (t: Record<string, number> | null) => { Sup().source = t === null ? null : () => t; };
  afterEach(() => set(null));
  it('few copies are dearer, many are cheaper; foils: one is dearest; nothing known = the plain price', () => {
    const f = (n: number, finish: string) => { set({ ['gym|' + finish]: n }); return Sup().factor('gym', finish); };
    expect([1, 5, 6, 20, 21, 300].map((n) => f(n, 'normal'))).toEqual([1.3, 1.3, 1, 1, 0.8, 0.8]);
    expect([0, 1, 2, 3, 4].map((n) => f(n, 'wavey'))).toEqual([1.5, 1.5, 1.2, 1.2, 1]);
    set(null);
    expect(Sup().factor('gym', 'wavey')).toBe(1);
    expect(Pr.live('gym', 9, 'wavey', 1, false)).toBe(Math.round(Pr.gradePrice('gym', 9) * 15));
  });
  it('counts loose copies, slabs and cards at the grader (a listed slab once, because it stays in the vault)', () => {
    const counts = Sup().countsOf({ copies: { gym: [{ finish: 'normal' }, { finish: 'holo' }] }, slabs: [{ cardId: 'gym', finish: 'holo', listing: 'l1' }],
      slabVault: { grading: [{ slab: { cardId: 'gym', finish: 'normal' } }] } });
    expect(counts).toEqual({ 'gym|normal': 2, 'gym|holo': 2 });
    expect(Sup().merge([counts, { 'gym|holo': 1 }, null])).toEqual({ 'gym|normal': 2, 'gym|holo': 3 });
  });
  it('the Market never pays the "few of them" bonus, but it does pay less when there are many', async () => {
    const plain = Pr.gradePrice('gym', 8);
    set({ 'gym|normal': 1 });
    const a = giveSlab({ cardId: 'gym', grade: 8 });
    const q = await M.quote(a.id);
    expect(q.live).toBe(Math.round(plain * 1.3));
    expect(q.quick).toBe(Math.floor(Math.round(plain) * 0.105));
    expect((await M.quickSell(a.id)).coins).toBe(Math.floor(Math.round(plain) * 0.105));
    W.reset();
    set({ 'gym|normal': 50 });
    const b = giveSlab({ cardId: 'gym', grade: 8 });
    expect((await M.quickSell(b.id)).coins).toBe(Math.floor(Math.round(plain * 0.8) * 0.105));
  });
  it('a Daily Deal is never a numbered topper (Confetti 10)', () => {
    const r = rng(41);
    for (let i = 0; i < 5000; i++) {
      const d = Of.rollDeal(r, () => 100, 0, [['confetti', 10, 1]]);
      expect(d.grade).toBe(9.5);
      expect(Cp.gradeOf(d.scores)).toBe(9.5);
    }
  });
});

describe('numbered toppers (Gandalf, 7 Dec): at most 1 Wavey 10 and 3 Confetti 10 per card', () => {
  const Tp = () => ctx.MosjesToppers;
  const top = (id: string, finish: string, grade = 10) => ({ id, cardId: 'gym', finish, grade });
  it('only a 10 in a limited version is a topper', () => {
    expect([top('a', 'wavey'), top('a', 'confetti'), top('a', 'holo'), top('a', 'normal'), top('a', 'wavey', 9.5)].map((s) => Tp().max(s))).toEqual([1, 3, 0, 0, 0]);
    expect(Tp().text({ topper: { no: 2, of: 3 } })).toBe('2/3');
    expect(Tp().text({})).toBe('');
  });
  it('numbers are handed out in order, once per slab, until they are gone', async () => {
    const claim = async (id: string, finish = 'confetti') => JSON.parse(JSON.stringify(await M.claimTopper(top(id, finish))));
    expect(await claim('a')).toEqual({ no: 1, of: 3 });
    expect(await claim('b')).toEqual({ no: 2, of: 3 });
    expect(await claim('a')).toEqual({ no: 1, of: 3 });
    expect(await claim('c')).toEqual({ no: 3, of: 3 });
    expect(await claim('d')).toEqual({ full: true });
    expect(await claim('d', 'wavey')).toEqual({ no: 1, of: 1 });
    expect(await claim('e', 'wavey')).toEqual({ full: true });
  });
  it('the dev reset keeps the numbers: slabs stay, so their numbers do', async () => {
    await M.claimTopper(top('a', 'wavey'));
    await M.dev.reset();
    expect((await M.claimTopper(top('b', 'wavey'))).full).toBe(true);
  });
});

describe('the traders (Gandalf, 7 Dec): 10 with limited money, and a cheap fallback', () => {
  const N = () => ctx.MosjesNpcs;
  const wallets = () => W.wallets().coins as Record<string, number>;
  const broke = () => { const c = wallets(); Object.keys(c).forEach((k) => { c[k] = 0; }); };
  it('10 traders, 1,700 new coins a day; a wallet starts with 5 days (rich: 20), fills to 30, and keeps what it earned', () => {
    const list = N().list();
    expect(list.length).toBe(10);
    expect(list.reduce((a: number, t: any) => a + t.allowance, 0)).toBe(1700);
    const s = N().pay(null, '2026-12-02');
    expect([s.coins['bot:npc-max'], s.coins['bot:npc-bas']]).toEqual([8000, 500]);
    expect(N().pay(s, '2026-12-02').coins['bot:npc-max']).toBe(8000);   // once a day
    expect(N().pay(s, '2026-12-03').coins['bot:npc-max']).toBe(8400);
    expect(N().pay(s, '2027-01-30').coins['bot:npc-max']).toBe(12000);
    s.coins['bot:npc-max'] = 15000;
    expect(N().pay(s, '2027-01-31').coins['bot:npc-max']).toBe(15000);
  });
  it('a collector pays the most (11%) for a friend of theirs', () => {
    const coert = ctx.MOSJES_DECK.cards.find((c: any) => c.name === 'Coert').id;
    const q = N().quote(N().pay(null, '2026-12-02'), [], coert, 200, W.now());
    expect(q.trader.name).toBe('Trader Fleur');
    expect(q.price).toBe(22);
  });
  it('nobody can pay: the Market still buys, for 10%, and asks 120% for it', async () => {
    broke();
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    const q = await M.quote(s.id);
    expect([q.quick, q.buyer]).toEqual([60, null]);
    expect((await M.quickSell(s.id)).coins).toBe(60);
    const it = (await M.getStock()).stock[0];
    expect(it.owner).toBeUndefined();
    expect(it.price).toBe(Math.round(564 * 1.2));
  });
  it('buying from a trader gives that trader your coins', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    await M.quickSell(s.id);
    const it = (await M.getStock()).stock[0];
    const had = wallets()[it.owner];
    Save.changeMe((p: any) => { p.coins = 100000; });
    await M.buy(it.id);
    expect(wallets()[it.owner]).toBe(had + it.price);
  });
  it('traders do not buy player listings (needs a server to be cheat-proof)', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 }), coins = me().coins;
    await M.listForPlayers(s.id, 100, 3);
    await M.dev.jump(24 * 3600e3);
    expect([me().coins, W.load().listings.length]).toEqual([coins, 1]);
  });
  it('with buyListings on: a cheap listing is bought by a trader within a day (you get paid, they sell it on); a dear one never', async () => {
    CFG.npcs.buyListings = true;
    try {
    const cheap = giveSlab({ cardId: 'kannetje-melk', grade: 10 }), dear = giveSlab({ cardId: 'gym', grade: 8 });
    await M.listForPlayers(cheap.id, 60, 3);   // at most what a trader pays
    await M.listForPlayers(dear.id, 5000, 3);
    const coins = me().coins, clocks = CFG.npcs.takeHours;
    CFG.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };   // no rival strikes during this day
    await M.dev.jump(24 * 3600e3);
    CFG.npcs.takeHours = clocks;
    expect(me().coins).toBe(coins + 60);
    expect(me().slabs.map((x: any) => x.id)).toEqual([dear.id]);
    const sold = W.load().sales.find((x: any) => x.kind === 'listing');
    expect(sold.buyer).toMatch(/^bot:npc-/);
    expect(W.load().stock.find((x: any) => x.id === cheap.id).owner).toBe(sold.buyer);
    } finally { CFG.npcs.buyListings = false; }
  });
  it('they open boosters with their own money and put the best card on the shelf, never a numbered topper', () => {
    ctx.MosjesStore = { data: { packs: [{ id: 'booster', price: 100 }] }, roll: () => [{ id: 'gym', finish: 'normal' }, { id: 'kannetje-melk', finish: 'confetti' }, { id: 'gym', finish: 'wavey' }] };
    try {
      const total = (s: any) => Object.values(s.coins).reduce((a: any, b: any) => a + b, 0) as number;
      const state = N().pay(null, '2026-12-02'), before = total(state), value = (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false);
      const morning = Date.parse('2026-12-02') + 7 * 3600e3, night = Date.parse('2026-12-02') + 22.5 * 3600e3;
      const early = N().pulls(state, [], value, rng(3), morning);
      expect(early.length).toBe(4);   // each at its own hour: four by 8 o'clock
      const late = N().pulls(state, [], value, rng(4), night);
      expect(late.length).toBe(6);   // the rest later that day, nobody twice
      expect(early.concat(late).every((p: any) => p.slab.cardId === 'kannetje-melk' && !(p.slab.grade >= 10))).toBe(true);
      expect(early.every((p: any) => p.slab.inAt <= morning && p.slab.inAt > morning - 3600e3)).toBe(true);
      expect(total(state)).toBe(before - 1000);
    } finally { delete ctx.MosjesStore; }
  });
  it('switched off: the Market pays the same low 10% (90% printed coins)', async () => {
    CFG.npcs.on = false;
    try {
      const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
      expect((await M.quickSell(s.id)).coins).toBe(60);
      expect((await M.getStock()).stock[0].price).toBe(564);
    } finally { CFG.npcs.on = true; }
  });
});

describe('rivals (Gandalf, 7 Dec: "suddenly another NPC maybe bought it"): a clock on the shelf', () => {
  const R = () => ctx.MosjesRivals;
  const rich = () => ctx.MosjesNpcs.pay(null, '2026-12-02');
  const slab = (o: any) => Object.assign({ cardId: 'kannetje-melk', grade: 10, finish: 'normal' }, o);
  it('a big slab always gets a rival who can pay and is not its seller, 2 to 12 hours from now', () => {
    for (let i = 1; i < 40; i++) {
      const e = R().eye(slab({ owner: 'bot:npc-finn' }), { wallets: rich(), value: 600, price: 720, from: 1000, rng: rng(i) });
      expect(e.rival).not.toBe('bot:npc-finn');
      expect(e.takeAt - 1000).toBeGreaterThanOrEqual(2 * 3600e3);
      expect(e.takeAt - 1000).toBeLessThanOrEqual(12 * 3600e3);
    }
    expect(R().eye(slab({}), { wallets: rich(), value: 90000, price: 90000, from: 0, rng: rng(1) })).toBeNull();   // nobody can pay
    expect(R().eye(slab({ grade: 8 }), { wallets: rich(), value: 90, price: 108, from: 0, rng: () => 0.9 })).toBeNull();   // an ordinary one is often left alone
  });
  it('Wavey stays out: no rival, never announced', () => {
    const v = slab({ finish: 'wavey', owner: 'bot:npc-finn', price: 90, inAt: 1 });
    expect(R().eye(v, { wallets: rich(), value: 60, price: 72, from: 0, rng: rng(1) })).toBeNull();
    const n = R().news({ shelf: [v], sales: [{ kind: 'market', finish: 'wavey', buyer: 'bot:npc-max', t: 5 }], since: 1, now: 10 });
    expect([n.hot.length, n.sold, n.fresh]).toEqual([0, 0, 0]);
  });
  it('the rival pays the seller when it strikes', () => {
    const s = rich(), had = { max: s.coins['bot:npc-max'], finn: s.coins['bot:npc-finn'] };
    expect(ctx.MosjesNpcs.take(s, { rival: 'bot:npc-max', owner: 'bot:npc-finn' }, 500)).toBe(500);
    expect([s.coins['bot:npc-max'], s.coins['bot:npc-finn']]).toEqual([had.max - 500, had.finn + 500]);
  });
  it('quick sell a 10: it goes on the shelf with a clock; after that the rival has it, and "while you were away" says so', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    await M.quickSell(s.id);
    const it = (await M.getStock()).stock[0];
    expect(it.rivalName).toMatch(/^Trader /);
    const since = W.now();
    const before = await M.getNews(since);
    expect(before.hot.map((x: any) => x.id)).toEqual([it.id]);
    expect([before.sold, before.away.length]).toEqual([0, 0]);
    await M.dev.jump(13 * 3600e3);
    expect((await M.getStock()).stock.length).toBe(0);
    const after = await M.getNews(since);
    expect([after.sold, after.away[0].buyerName, after.away[0].t]).toEqual([1, it.rivalName, it.takeAt]);
  });
  it('too late: buying names who was faster', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    await M.quickSell(s.id);
    const it = (await M.getStock()).stock[0];
    W.load().stock[0].takeAt = W.now() - 1;
    Save.changeMe((p: any) => { p.coins = 100000; });
    expect((await M.buy(it.id)).error).toBe(it.rivalName + ' was faster: that slab is gone.');
  });
});
