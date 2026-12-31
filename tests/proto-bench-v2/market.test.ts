// Bench v2 Slab Market (Gandalf's prompt, 2 Dec 2026): half grades, prices, Heat, Daily Deals, Trade offers, the listed-slab lock.
// 7 Dec 2026: one Sell price and one Buy price, and a price that swings (the swing is off here except in its own tests).
// Loads the real browser files into a vm (like engine.test.ts), with a fake localStorage and a fake clock.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const FILES = ['js/market/config.js', 'js/deck.js', 'js/packs-data.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js', 'js/app/copies.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/toppers.js', 'js/market/low-no.js', 'js/market/prices.js', 'js/market/resale.js',
  'js/market/heat.js', 'js/market/bargain.js', 'js/market/buy-hold.js', 'js/market/offers.js', 'js/market/catch-up.js', 'js/market/local-world.js', 'js/market/npcs.js', 'js/market/rivals.js', 'js/market/npcs-local.js', 'js/market/local-service.js', 'js/market/low-no-local.js', 'js/market/bots.js', 'js/market/service.js'];
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' } });
ctx.window = ctx; ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const { MosjesCopies: Cp, MosjesMarketConfig: CFG, MosjesMarketPrices: Pr, MosjesMarketHeat: Ht, MosjesMarketOffers: Of, MosjesMarketWorld: W, MosjesMarketTime: Tm, MosjesSave: Save } = ctx;
const M = ctx.MarketService;
const SWING = CFG.swing.amount;
CFG.swing.amount = 0;   // plain numbers below; 'the swing' switches it on
const sellOf = (id: string, g: number, f: string) => Pr.sellFor(Pr.live(id, g, f, 1, false), g, f);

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

describe('the shop bargains from 100.000 coins (Gandalf, 31 Dec 2026)', () => {
  it('shows today\'s offer next to the full price, pays exactly that, and a new day brings a new one', async () => {
    const s = giveSlab({ cardId: 'protector', grade: 10, finish: 'wavey' }), parts = new Set<number>();
    for (let i = 0; i < 10; i++) {
      const q = await M.quote(s.id);
      parts.add(Math.round(q.sell / q.full * 100)); expect(M.sellNow(s)).toBe(q.sell);
      expect(q.sell).toBeGreaterThanOrEqual(Math.floor(q.full * 0.7)); expect(q.sell).toBeLessThan(q.full);
      clock += 86400000;
    }
    expect(parts.size).toBeGreaterThan(3);
    const q = await M.quote(s.id), before = me().coins;
    expect((await M.quickSell(s.id, q.sell * 2)).error).toMatch(/changed its offer/);   // midnight passed while you were looking
    expect(me().slabs).toHaveLength(1);
    expect((await M.quickSell(s.id, q.sell)).coins).toBe(q.sell);
    expect(me().coins).toBe(before + q.sell);
  });
  it('an ordinary slab still sells for the whole Sell price', async () => {
    const q = await M.quote(giveSlab({ cardId: 'gym', grade: 9 }).id);
    expect(q.sell).toBe(q.full);
  });
});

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
  const flat = (v: any) => v == null || Math.abs(v - 1) < 1e-9;
  it('sold to the Market: this card ×0.94, same friend ×0.97, same type ×0.99; selling never lifts another card', () => {
    const x = ids(), h = Ht.applySale({}, x.self, 'sell');
    expect(h[x.self]).toBeCloseTo(0.94); expect(h[x.family]).toBeCloseTo(0.97); expect(h[x.type]).toBeCloseTo(0.99);
    expect([x.counter, x.other, x.piecie].every((id) => flat(h[id]))).toBe(true);
  });
  it('bought: that card ×1.06 and no other; a rival trader\'s buy: half of that', () => {
    const x = ids(), h = Ht.applySale({}, x.self, 'buy'), half = Ht.applySale({}, x.self, 'buy', true);
    expect(h[x.self]).toBeCloseTo(1.06);
    expect(half[x.self]).toBeCloseTo(1.03);
    expect([x.family, x.type, x.counter].every((id) => flat(h[id]) && flat(half[id]))).toBe(true);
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
  it('meta bonus: each card in the winning deck ×1.01, never past 1.1 (winning alone beats no markup)', async () => {
    await M.battleWon(['kannetje-melk', 'kannetje-melk']);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(1.01);
    for (let i = 0; i < 30; i++) await M.battleWon(['kannetje-melk']);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(CFG.heat.metaMax);
    expect(CFG.heat.metaMax).toBeLessThan(CFG.shopMarkup);
  });
});

describe('selling and buying', () => {
  it('one Sell price: a 10 gets the whole price, a Wavey 9.5 half, 9 / 9.5 / foils a quarter, the rest 8%; one Buy price: the price + a fifth', async () => {
    const at = async (grade: number, finish = 'normal') => { const q = await M.quote(giveSlab({ cardId: 'kannetje-melk', grade, finish }).id); return [q.sell, q.live]; };
    for (const [grade, finish, part] of [[10, 'normal', 1], [10, 'holo', 1], [9.5, 'normal', 0.25], [9, 'normal', 0.25], [8.5, 'holo', 0.25], [9, 'confetti', 0.25], [8.5, 'normal', 0.08], [7, 'normal', 0.08], [10, 'wavey', 1], [9.5, 'wavey', 0.5]] as [number, string, number][]) {
      const [sell, live] = await at(grade, finish);
      expect([grade, finish, sell]).toEqual([grade, finish, Math.floor(live * part)]);
    }
    expect(Pr.sellPart(9.5, 'dubbel')).toBe(0.5);
    for (const f of ['wavey', 'dubbel']) expect(Pr.sellFor(Math.ceil(1000 * CFG.heat.boughtFromMarket[0]), 9.5, f)).toBeLessThan(Pr.buyFor(1000));   // buy, sell straight back: a loss
    expect(Pr.buyFor(1000)).toBe(1200);
  });
  it('selling takes the slab, pays that one number, Heat ×0.94, and a trader puts it on the shelf for the Buy price', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
    const coins = me().coins, live = W.price('kannetje-melk', 10, 'normal');
    expect(live).toBe(600);
    const r = await M.quickSell(s.id);
    expect(r.coins).toBe(600);
    expect(me().coins).toBe(coins + 600);
    expect(me().slabs.length).toBe(0);
    expect(W.load().heat['kannetje-melk']).toBeCloseTo(0.94);
    const card = await M.getCard('kannetje-melk');
    expect(card.stock.length).toBe(1);
    expect(card.stock[0].ownerName).toMatch(/^Trader /);
    expect(card.stock[0].price).toBe(Math.round(564 * 1.2));
    Save.changeMe((p: any) => { p.coins += 1000; });
    const b = await M.buy(card.stock[0].id);
    expect(b.price).toBe(677);
    expect(me().slabs.length).toBe(1);
    expect(b.slab.owner).toBeUndefined();
    expect(me().coins).toBe(coins + 600 + 1000 - 677);
    expect((await M.quickSell(b.slab.id)).coins).toBeLessThan(677);   // straight back: a loss
  });
  it('dailySellLimit (off by default) caps quick sells per day', async () => {
    CFG.dailySellLimit = 1;
    try {
      const a = giveSlab({ cardId: 'kannetje-melk', grade: 8 }), b = giveSlab({ cardId: 'kannetje-melk', grade: 8 });
      expect((await M.quickSell(a.id)).error).toBeFalsy();
      expect((await M.quickSell(b.id)).error).toMatch(/per day/);
    } finally { CFG.dailySellLimit = 0; }
  });
  it('a listed slab is locked: no quick sell, no second listing, no trade; the showcase drops it; cancel frees it; no end: still listed a month later (18 Dec)', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 9 });
    Save.changeMe((p: any) => { p.slabVault = { featured: s.id, open: null, cert: 1 }; });
    expect((await M.listForPlayers(s.id, 0, 3)).error).toMatch(/lowest price is 1 coin\./);   // 18 Dec: 1 is the lowest price
    const l = (await M.listForPlayers(s.id, 300, 3)).listing;
    expect(me().slabs[0].listing).toBe(l.id);
    expect(me().slabVault.featured).toBe(null);
    expect((await M.quickSell(s.id)).error).toMatch(/listed/);
    expect((await M.listForPlayers(s.id, 300, 1)).error).toMatch(/already listed/);
    await M.cancelListing(l.id);
    expect(me().slabs[0].listing).toBeUndefined();
    await M.listForPlayers(s.id, 300, 1);
    clock += 30 * 24 * 3600e3;
    await M.getBoard();
    expect(me().slabs[0].listing).toBeTruthy();
    expect(W.load().listings.length).toBe(1);
    expect(W.load().listings[0].ends).toBeUndefined();
  });
  it('another player on this device buys a listing: coins move, the slab moves, no price moves', async () => {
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
    expect(W.load().heat['kannetje-melk'] == null ? 1 : W.load().heat['kannetje-melk']).toBeCloseTo(1);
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
  it('odds (100,000 deals): drop level 60/30/10, grade + finish per the table, price = what every shop seller asks', () => {
    const r = rng(21), n = 100000, lv: Record<string, number> = {}, gf: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const d = Of.rollDeal(r, (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false), 0);
      lv[Pr.levelOf(d.cardId)] = (lv[Pr.levelOf(d.cardId)] || 0) + 1;
      gf[d.finish + d.grade] = (gf[d.finish + d.grade] || 0) + 1;
      expect(Cp.gradeOf(d.scores)).toBe(d.grade);
      if (i < 2000) expect(d.price).toBe(Pr.buyFor(Pr.live(d.cardId, d.grade, d.finish, 1, false)));
    }
    expect(Math.abs(lv.common / n * 100 - 60)).toBeLessThan(1);
    expect(Math.abs(lv.rare / n * 100 - 30)).toBeLessThan(1);
    expect(Math.abs(lv.chase / n * 100 - 10)).toBeLessThan(1);
    CFG.deals.gradeFinish.forEach(([f, g, w]: [string, number, number]) => { expect(Math.abs((gf[f + g] || 0) / n * 100 - w)).toBeLessThan(0.6); });
  });
  it('a Daily Deal is frozen for the day; only when the card jumped so far that selling it back would earn, it asks that much more', async () => {
    const d = (await M.getWeeklyDeals()).deals.find((x: any) => x.finish !== 'confetti');
    const frozen = d.price;
    W.load().heat[d.cardId] = 0.6; W.save();
    expect((await M.getWeeklyDeals()).deals.find((x: any) => x.id === d.id).price).toBe(frozen);
    W.load().deals.find((x: any) => x.id === d.id).grade = 10;   // only a 10 sells for the whole price, so only a 10 can jump that far
    W.load().heat[d.cardId] = 3; W.save();
    const now = (await M.getWeeklyDeals()).deals.find((x: any) => x.id === d.id).price;
    expect(now).toBeGreaterThan(frozen);
    expect(now).toBe(Pr.dealFor({ price: frozen, grade: 10, finish: d.finish }, Math.round(Pr.live(d.cardId, 10, d.finish, 3, false) * CFG.lowNo.place[0])));   // it will be No. 1 (26 Dec)
    Save.changeMe((p: any) => { p.coins = 1e6; });
    const r = await M.buyDeal(d.id);
    expect(r.price).toBe(now);
    expect((await M.quickSell(r.slab.id)).coins).toBeLessThanOrEqual(now);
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
  it('never turns a slab into one that sells for more (a 9.5 never becomes a 10); same finish; a grade within ½; never a numbered topper', () => {
    const r = rng(31), pool = ctx.MOSJES_DECK.cards.filter((c: any) => !c.foilOnly).map((c: any) => c.id), fins = ['normal', 'holo', 'confetti'];
    expect(Of.makeTrade({ id: 'p', cardId: 'protector', grade: 9, finish: 'holo' }, r, sellOf, 0)).toBeNull();   // never offered for
    let close = 0, offers = 0;
    for (let i = 0; i < 3000; i++) {
      const slab = { id: 'x', cardId: pool[Math.floor(r() * pool.length)], grade: 7 + Math.floor(r() * 7) * 0.5, finish: fins[Math.floor(r() * 3)] };
      const o = Of.makeTrade(slab, r, sellOf, 0);
      if (slab.finish === 'confetti' && slab.grade === 10) { expect(o).toBeNull(); continue; }
      expect(o).toBeTruthy();
      const give = sellOf(slab.cardId, slab.grade, slab.finish);
      expect(o.getValue).toBeLessThanOrEqual(give);                          // the slab itself never sells for more
      expect(o.getValue + o.coins).toBeLessThanOrEqual(Math.ceil(give * 1.10));   // with the coins: at most +10% (20 Dec)
      expect(Pr.sellPart(o.get.grade, o.get.finish)).toBeLessThanOrEqual(Pr.sellPart(slab.grade, slab.finish));
      offers++; if (o.getValue + o.coins >= give * 0.8) close++;
      expect(o.get.cardId).not.toBe(slab.cardId);
      expect(o.get.finish).toBe(slab.finish);
      expect(o.get.grade).toBeLessThanOrEqual(slab.grade + 0.5);
      expect(o.get.finish === 'confetti' && o.get.grade === 10).toBe(false);
    }
    expect(close / offers).toBeGreaterThan(0.9);   // still a fair swap
  });
  it('every offer is worth 5–10% more to you than what you give (20 Dec: "at least make a small dime"), spread over that range', () => {
    const r = rng(77), pool = ctx.MOSJES_DECK.cards.filter((c: any) => !c.foilOnly).map((c: any) => c.id), fins = ['normal', 'holo', 'confetti'];
    const shares: number[] = [];
    for (let i = 0; i < 3000; i++) {
      const slab = { id: 'x', cardId: pool[Math.floor(r() * pool.length)], grade: 7 + Math.floor(r() * 6) * 0.5, finish: fins[Math.floor(r() * 3)] };
      const o = Of.makeTrade(slab, r, sellOf, 0);
      if (!o) continue;
      const give = sellOf(slab.cardId, slab.grade, slab.finish), get = sellOf(o.get.cardId, o.get.grade, o.get.finish);
      const shown = get + ctx.MosjesResale.settle(o, give, get).coins;   // what the screen shows: sells for + coins
      expect(shown).toBeGreaterThanOrEqual(give * 1.05);
      expect(shown).toBeLessThanOrEqual(Math.ceil(give * 1.10));
      shares.push(shown / give - 1);
    }
    expect(shares.length).toBeGreaterThan(2000);
    expect(Math.min(...shares)).toBeLessThan(0.06);   // random within the range, not always the same
    expect(Math.max(...shares)).toBeGreaterThan(0.09);
  });
  it('the offers on the Trade offers screen show +5–10%; an offer made before 20 Dec keeps its own coins', async () => {
    giveSlab({ cardId: 'kannetje-melk', grade: 9 }); giveSlab({ cardId: 'kleine-taks', grade: 8 });
    for (const o of (await M.getTradeOffers()).offers) {
      expect(o.getNow + o.coins).toBeGreaterThanOrEqual(o.askNow * 1.05);
      expect(o.getNow + o.coins).toBeLessThanOrEqual(Math.ceil(o.askNow * 1.10));
    }
    const old = { coins: 65, askGrade: 9, askFinish: 'confetti', get: { grade: 8.5, finish: 'confetti' } };   // no bonus: an old offer
    expect(ctx.MosjesResale.settle(old, 2719, 2639)).toEqual({ ok: true, coins: 65 });
    expect(ctx.MosjesResale.settle(old, 2700, 2639)).toEqual({ ok: true, coins: 61 });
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
    const later = (await M.getBoard()).trending;   // the week's own plan may have made the same friend trend again by now
    expect(later && later.starts === t.starts).toBeFalsy();
    if (!W.trendingNow(id)) expect(Math.abs(W.price(id, 9, 'normal') - before)).toBeLessThan(before * 0.1);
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
  it('how many exist counts for selling too: the price on screen is what you get from', async () => {
    const plain = Pr.gradePrice('gym', 8);
    set({ 'gym|normal': 1 });
    const a = giveSlab({ cardId: 'gym', grade: 8 });
    const q = await M.quote(a.id);
    expect(q.live).toBe(Math.round(plain * 1.3));
    expect(q.sell).toBe(Math.floor(q.live * 0.08));
    expect((await M.quickSell(a.id)).coins).toBe(q.sell);
    W.reset();
    set({ 'gym|normal': 50 });
    const b = giveSlab({ cardId: 'gym', grade: 8 });
    expect((await M.quickSell(b.id)).coins).toBe(Math.floor(Math.round(plain * 0.8) * 0.08));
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

describe('numbered 10s (Gandalf, 7 and 8 Dec): every 10 gets a number per card and version, with no limit', () => {
  const Tp = () => ctx.MosjesToppers;
  const top = (id: string, finish: string, grade = 10) => ({ id, cardId: 'gym', finish, grade });
  const claim = async (id: string, finish = 'confetti') => JSON.parse(JSON.stringify(await M.claimTopper(top(id, finish))));
  it('every 10 is numbered, in its own version’s list, and it reads as just the number', () => {
    expect([top('a', 'wavey'), top('a', 'confetti'), top('a', 'holo'), top('a', 'normal'), top('a', 'wavey', 9.5)].map((s) => Tp().numbered(s))).toEqual([true, true, true, true, false]);
    expect([top('a', 'normal'), top('a', 'holo'), top('a', 'wavey'), { cardId: 'gym', holo: true }, { cardId: 'gym' }].map((s) => Tp().key(s))).toEqual(['gym_normal', 'gym_holo', 'gym_vissa', 'gym_holo', 'gym_normal']);
    expect(Tp().text({ topper: { no: 2, of: 3 } })).toBe('2');   // a number given out while there was a limit
    expect(Tp().text({})).toBe('');
  });
  it('numbers are handed out in order, once per slab, and never run out', async () => {
    for (const [id, no] of [['a', 1], ['b', 2], ['a', 1], ['c', 3], ['d', 4], ['e', 5]] as const) expect(await claim(id)).toEqual({ no });
    expect(await claim('d', 'wavey')).toEqual({ no: 1 });
    expect(await claim('e', 'wavey')).toEqual({ no: 2 });
  });
  it('the online list goes on from the numbers given out before', () => {
    expect(Tp().listOf({ ids: ['a', 'b', 'c'] })).toEqual(['a', 'b', 'c']);
    expect(Tp().listOf({ list: ['a', 'b', 'c', 'd'] })).toEqual(['a', 'b', 'c', 'd']);
    expect(Tp().listOf(false)).toEqual([]);
  });
  it('the dev reset keeps the numbers: slabs stay, so their numbers do', async () => {
    await M.claimTopper(top('a', 'wavey'));
    await M.dev.reset();
    expect((await claim('b', 'wavey')).no).toBe(2);
  });
});

describe('the traders (Gandalf, 7 Dec): all pay the same and never run out of coins', () => {
  const N = () => ctx.MosjesNpcs;
  it('10 traders, and selling pays the same number however much you sell', async () => {
    expect(N().list().length).toBe(10);
    for (let i = 0; i < 40; i++) {
      const s = giveSlab({ cardId: 'gym', grade: 10 }), q = await M.quote(s.id);
      expect((await M.quickSell(s.id)).coins).toBe(q.sell);
      expect(q.sell).toBe(q.live);
    }
  });
  it('every shop seller asks the same: the price + a fifth', async () => {
    for (let i = 0; i < 8; i++) await M.quickSell(giveSlab({ cardId: 'kannetje-melk', grade: 10 }).id);
    const stock = (await M.getStock()).stock.filter((x: any) => x.cardId === 'kannetje-melk' && x.grade === 10 && x.finish === 'normal');
    expect(new Set(stock.map((x: any) => x.owner)).size).toBeGreaterThan(2);
    expect(new Set(stock.map((x: any) => x.price))).toEqual(new Set([Pr.buyFor(W.price('kannetje-melk', 10, 'normal'))]));
  });
  it('traders do not buy player listings (needs a server to be cheat-proof)', async () => {
    const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 }), coins = me().coins;
    await M.listForPlayers(s.id, 100, 3);
    await M.dev.jump(24 * 3600e3);
    expect([me().coins, W.load().listings.length]).toEqual([coins, 1]);
  });
  it('they open boosters and put the best card on the shelf, at the grade it rolls', () => {
    ctx.MosjesStore = { data: { packs: [{ id: 'booster', price: 100 }] }, roll: () => [{ id: 'gym', finish: 'normal' }, { id: 'kannetje-melk', finish: 'confetti' }, { id: 'gym', finish: 'wavey' }] };
    try {
      const state = N().state(null), value = (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false);
      const morning = Date.parse('2026-12-02') + 7 * 3600e3, night = Date.parse('2026-12-02') + 22.5 * 3600e3;
      const early = N().pulls(state, [], value, rng(3), morning);
      expect(early.length).toBe(4);   // each at its own hour: four by 8 o'clock
      const late = N().pulls(state, [], value, rng(4), night);
      expect(late.length).toBe(6);   // the rest later that day, nobody twice
      expect(early.concat(late).every((p: any) => p.slab.finish === 'wavey' && p.slab.grade >= 9.5)).toBe(true);   // the best card
      expect(early.concat(late).some((p: any) => p.slab.grade === 10)).toBe(true);   // a 10 stays a 10
      expect(early.every((p: any) => p.slab.inAt <= morning && p.slab.inAt > morning - 3600e3)).toBe(true);
    } finally { delete ctx.MosjesStore; }
  });
  it('a trader\'s booster slab is a 10 about 1 in 5 (20 Dec: "a nice change to see a 10"); foil minimum grades still hold', () => {
    const fins = ['normal', 'holo', 'confetti', 'wavey'];
    for (const fin of fins) {
      let n = 0, tens = 0;
      ctx.MosjesStore = { data: { packs: [{ id: 'booster', price: 100 }] }, roll: () => [{ id: 'gym', finish: fin }] };
      const dice = rng(fins.indexOf(fin) + 5);   // one dice for all days (fresh seeds a day apart roll alike)
      try {
        for (let d = 0; d < 300; d++) {
          const day = Date.parse('2026-12-02') + d * 86400e3 + 22.5 * 3600e3;
          for (const p of N().pulls(N().state(null), [], (id: string, g: number, f: string) => Pr.live(id, g, f, 1, false), dice, day)) {
            n++; if (p.slab.grade === 10) tens++;
            expect(p.slab.grade).toBeGreaterThanOrEqual((CFG.finishMinGrade || {})[fin] || 1);
            expect(ctx.MosjesCopies.gradeOf(p.slab.scores)).toBe(p.slab.grade);
          }
        }
      } finally { delete ctx.MosjesStore; }
      expect(n).toBeGreaterThan(1000);
      const min = (CFG.finishMinGrade || {})[fin] || 0, odds = ctx.MosjesCopies.ODDS.filter((o: any) => o[0] >= min);
      const own = odds.filter((o: any) => o[0] === 10)[0][1] / odds.reduce((a: number, o: any) => a + o[1], 0);   // a Wavey is a 10 more often already
      const want = Math.max(0.2, own);
      expect([fin, Math.abs(tens / n - want) < 0.03, tens / n]).toEqual([fin, true, expect.any(Number)]);
    }
    expect(CFG.npcs.tenChance).toBe(0.2);
  });
  it('switched off: selling pays the same, the slab goes to the Market\'s own shelf', async () => {
    CFG.npcs.on = false;
    try {
      const s = giveSlab({ cardId: 'kannetje-melk', grade: 10 });
      expect((await M.quickSell(s.id)).coins).toBe(600);
      const it = (await M.getStock()).stock[0];
      expect([it.owner, it.price]).toEqual([undefined, Math.round(564 * 1.2)]);
    } finally { CFG.npcs.on = true; }
  });
});

describe('the swing (7 Dec: "bigger price swings, medium"), and the 7-day line', () => {
  beforeEach(() => { CFG.swing.amount = SWING; });
  afterEach(() => { CFG.swing.amount = 0; });
  const DAY = 86400e3;
  it('the same card at the same time swings the same for everyone, between about 0.8 and 1.25', () => {
    for (let h = 0; h < 24 * 30; h += 5) {
      const v = Ht.swing('gym', START + h * 3600e3);
      expect(v).toBe(Ht.swing('gym', START + h * 3600e3));
      expect(v).toBeGreaterThan(0.77); expect(v).toBeLessThan(1.3);
    }
  });
  it('over a few days a card often moves 20–30% up or down', () => {
    const moves: number[] = [];
    Pr.cards().forEach((c: any) => {
      for (let d = 0; d < 40; d += 4) {
        const v = Array.from({ length: 17 }, (_x, i) => Ht.swing(c.id, START + d * DAY + i * 6 * 3600e3));
        moves.push(Math.max(...v) / Math.min(...v) - 1);
      }
    });
    const share = (min: number) => moves.filter((m) => m >= min).length / moves.length;
    expect(share(0.2)).toBeGreaterThan(0.35);
    expect(share(0.6)).toBeLessThan(0.01);
  });
  it('the line ends at the price now, and says high or low against its week', async () => {
    const s = giveSlab({ cardId: 'gym', grade: 10 }), q = await M.quote(s.id);
    expect(q.line.length).toBeGreaterThan(20);
    expect(q.line[q.line.length - 1][1]).toBe(q.sell);
    const at = (v: number[]) => Ht.mark(v.map((n, i) => [i, n]));
    expect([at([100, 100, 100, 130]), at([100, 100, 100, 80]), at([100, 101, 99, 100])]).toEqual(['high', 'low', '']);
  });
});

describe('rivals (Gandalf, 7 Dec: "suddenly another NPC maybe bought it"): a clock on the shelf', () => {
  const R = () => ctx.MosjesRivals;
  const slab = (o: any) => Object.assign({ cardId: 'kannetje-melk', grade: 10, finish: 'normal' }, o);
  it('a trader\'s 10 stays on the shelf 2 to 4 days before a rival takes it (20 Dec: so players get to see one)', () => {
    const left: number[] = [];
    for (let i = 1; i < 60; i++) {
      const e = R().eye(slab({ owner: 'bot:npc-finn', finish: ['normal', 'confetti', 'wavey'][i % 3] }), { value: 600, price: 720, from: 1000, rng: rng(i) });
      expect(e.rival).not.toBe('bot:npc-finn');
      left.push((e.takeAt - 1000) / 3600e3);
    }
    expect(Math.min(...left)).toBeGreaterThanOrEqual(48);
    expect(Math.max(...left)).toBeLessThanOrEqual(96);
    expect(CFG.npcs.takeHours.ten).toEqual([48, 96]);
  });
  it('a big slab always gets a rival who is not its seller, 2 to 12 hours from now', () => {
    for (let i = 1; i < 40; i++) {
      const e = R().eye(slab({ owner: 'bot:npc-finn', grade: 9.5, finish: 'confetti' }), { value: 600, price: 720, from: 1000, rng: rng(i) });
      expect(e.rival).not.toBe('bot:npc-finn');
      expect(e.takeAt - 1000).toBeGreaterThanOrEqual(2 * 3600e3);
      expect(e.takeAt - 1000).toBeLessThanOrEqual(12 * 3600e3);
    }
    expect(R().eye(slab({ grade: 8 }), { value: 90, price: 108, from: 0, rng: () => 0.9 })).toBeNull();   // an ordinary one is often left alone
  });
  it('a Wavey is a big slab like any other: a rival eyes it and it is announced (Gandalf, 7 Dec: not secret)', () => {
    const v = slab({ finish: 'wavey', owner: 'bot:npc-finn', price: 90, inAt: 2 });
    expect(R().eye(v, { value: 60, price: 72, from: 0, rng: rng(1) }).rival).toMatch(/^bot:npc-/);
    const n = R().news({ shelf: [v], sales: [], since: 1, now: 10 });
    expect(n.hot.length).toBe(1);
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
    await M.dev.jump(47 * 3600e3);
    expect((await M.getStock()).stock.length).toBe(1);   // a trader now sells it: a 10 stays at least 2 days (20 Dec)
    await M.dev.jump(50 * 3600e3);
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
