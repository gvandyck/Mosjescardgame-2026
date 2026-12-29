// The "Fuzzy" finish (Gandalf, 7 Dec 2026): substance cards only, 1 in 1000 packs, the dearest ordinary version,
// under The Protector. Only a player's own pack makes one. Look and screens: dubbel-zien.spec.js.
import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const store: Record<string, string> = {};
const localStorage = { getItem: (k: string) => (k in store ? store[k] : null), setItem: (k: string, v: string) => { store[k] = String(v); }, removeItem: (k: string) => { delete store[k]; } };
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage, location: { search: '' }, setTimeout, document: noop });
ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/finish-names.js', 'js/app/recall.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js',
  'js/app/copies.js', 'js/app/deck.js', 'js/app/store.js', 'js/market/time.js', 'js/market/supply.js', 'js/market/prices.js', 'js/market/offers.js',
  'js/market/toppers.js', 'js/market/low-no.js', 'js/market/npcs.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const Store = ctx.MosjesStore, Copies = ctx.MosjesCopies, Prices = ctx.MosjesMarketPrices, Packs = ctx.MOSJES_PACKS, Config = ctx.MosjesMarketConfig;
const DECK = ctx.MOSJES_DECK.cards as any[];
const card = (id: string) => DECK.find((c) => c.id === id);
const booster = Store.data.packs.find((p: any) => !p.free), free = Store.data.packs.find((p: any) => p.free);
const rng = (seed = 1) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
/* One pack: every card roll `c`, every version roll `v` (0..1). */
const open = (packId: string, c: number, v: number, opts?: any) => { let i = 0; Store.rng = () => (i++ % 2 ? v : c); return Array.from(Store.roll(packId, opts)) as any[]; };
const hit = Packs.dubbelPct / 100;   // a version roll under this is a Fuzzy

const SUBSTANCES = ['Dikke Jonko', 'Te Hard Gaan', 'Redbouleh', 'Kan het?!', 'Ff Haaltje Nemen', "Coert's Bong", "Ronald's Fles Fireman",
  'Bong Hit Demolition', 'Malibu Cola', 'Larry', 'Pot of Weed', 'Stripje Bennies', 'Tikker', 'Grammetje Pieter', 'Sloepoe', 'Blikje Monsteros',
  'Straffoe', 'Turblow', 'Affoe', 'Warm Kannetje Melk'];   // 26 Dec: Warm Kannetje Melk (and not Kannetje Melk); 20 Dec: Affoe (Doorroken); 9 Dec: Straffoe, and Turblow (Aad's dad's homemade bong); 19 Dec: Dobbeltje is no Substance any more

describe('the substance tag', () => {
  it('is on exactly the 20 cards Gandalf approved', () => {
    expect(DECK.filter((c) => c.substance && !c.altOf).map((c) => c.name).sort()).toEqual([...SUBSTANCES].sort());
  });
  it('a card without art yet cannot get the finish: there is nothing to double', () => {
    const can = Array.from(Store.dubbelCards()) as any[];
    expect(can.map((c) => c.name).sort()).toEqual(SUBSTANCES.filter((n) => DECK.find((c) => c.name === n).art).sort());
    expect(can.every((c) => c.substance && c.art)).toBe(true);
    expect(can.length).toBeGreaterThanOrEqual(14);
  });
});

describe('the odds', () => {
  it('are in the pack config: 1 in 1000 packs, rarer than Wavey', () => {
    expect(Packs.dubbelPct).toBe(0.1);
    expect(Packs.dubbelPct).toBeLessThan(Packs.waveyPct);
  });
  it('on a hit the last card of the pack is a substance card in Fuzzy, in both packs', () => {
    for (const pack of [booster, free]) {
      const cards = open(pack.id, 0.5, 0);
      expect(cards).toHaveLength(pack.slots.length);
      expect(cards.filter((c) => c.finish === 'dubbel')).toHaveLength(1);
      const last = cards[cards.length - 1];
      expect(last.finish).toBe('dubbel');
      expect(card(last.id).substance).toBe(true);
      expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);   // no card twice in one pack
    }
  });
  it('the hit is exactly the first 0,1% of the version roll; Wavey, Confetti and Holo keep their own share', () => {
    const last = (v: number) => open(booster.id, 0.5, v).pop().finish;
    const w = Packs.waveyPct / 100, c = booster.slots[4].confetti / 100, h = booster.slots[4].holo / 100;
    expect([0, hit * 0.999].map(last)).toEqual(['dubbel', 'dubbel']);
    expect([hit * 1.001, hit + w * 0.999].map(last)).toEqual(['wavey', 'wavey']);
    expect([hit + w * 1.001, hit + w + c * 0.999].map(last)).toEqual(['confetti', 'confetti']);
    expect([hit + w + c * 1.001, hit + w + c + h * 0.999].map(last)).toEqual(['holo', 'holo']);
    expect(last(hit + w + c + h * 1.001)).toBe('normal');
  });
  it('every substance card with art can come out, about as often as the others', () => {
    // 9 Dec: a pack only doubles the substance cards in its own pool (Eclipse holds the substances, PACKS-SPLIT-9-dec-2026.md)
    const pool = Store.pool(booster), mine = (Array.from(Store.dubbelCards()) as any[]).filter((c) => pool.indexOf(c) >= 0);
    const n = mine.length, got: Record<string, number> = {};
    for (let i = 0; i < n * 20; i++) { const x = open(booster.id, 0, hit * (i + 0.5) / (n * 20)).find((c) => c.finish === 'dubbel'); got[x.id] = (got[x.id] || 0) + 1; }
    expect(Object.keys(got).sort()).toEqual(mine.map((c) => c.id).sort());
    expect(Math.min(...Object.values(got))).toBeGreaterThanOrEqual(19);
  });
  it('a free booster for winning is the same booster as a bought one, so it can hit too', () => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/app/game-rewards.js'), 'utf8'), ctx);
    expect(ctx.MosjesRewards.PACK).toBe(booster.id);
    expect(open(ctx.MosjesRewards.PACK, 0.5, 0).pop().finish).toBe('dubbel');
  });
  it('over many packs: about 1 in 1000, never on a card without the tag', () => {
    Store.rng = rng(11);
    let packs = 0, hits = 0;
    for (; packs < 30000; packs++) for (const c of Store.roll(booster.id) as any[]) if (c.finish === 'dubbel') { hits++; expect(card(c.id).substance).toBe(true); }
    expect(hits / packs).toBeGreaterThan(0.0006);
    expect(hits / packs).toBeLessThan(0.0015);
  });
  it('a trader never gets one: their booster rolls without it', () => {
    expect(open(booster.id, 0.5, 0, { noDubbel: true }).pop().finish).toBe('wavey');
    const asked: any[] = [], roll = Store.roll;
    Store.roll = (id: string, opts: any) => { asked.push(opts); return roll(id, opts); };
    ctx.MosjesNpcs.pulls({ packed: {} }, [], () => 1, rng(3), Date.UTC(2026, 11, 7, 22));
    Store.roll = roll;
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((o) => o && o.noDubbel)).toBe(true);
  });
});

describe('rank and value', () => {
  it('Common < Holo < Woozy < Grinna < Confetti < Wavey < Fuzzy < The Protector foils', () => {
    expect(['normal', 'holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel'].map((f) => Copies.rank('kan-het', f))).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(Math.min(...['holo', 'confetti', 'wavey'].map((f) => Copies.rank('protector', f)))).toBeGreaterThan(6);
    expect(Copies.NAMES.dubbel).toBe('Fuzzy');
  });
  it('is worth 30 times the plain card: more than its Wavey, less than any Protector', () => {
    expect(Config.finish.dubbel).toBe(30);
    for (const c of Store.dubbelCards() as any[]) for (const g of [9.5, 10]) {
      expect(Prices.live(c.id, g, 'dubbel', 1, false), c.name).toBeGreaterThan(Prices.live(c.id, g, 'wavey', 1, false));
      expect(Prices.live(c.id, g, 'dubbel', 1, false), c.name).toBeLessThan(Prices.live('protector', g, 'holo', 1, false));
    }
  });
  it('never comes out below grade 9.5, and a 10 gets a number', () => {
    const r = rng(5);
    let low = 10;
    for (let i = 0; i < 3000; i++) low = Math.min(low, Copies.rollGrade(r, 'dubbel'));
    expect(low).toBe(9.5);
    expect(ctx.MosjesToppers.numbered({ grade: 10, finish: 'dubbel' })).toBe(true);
    expect(ctx.MosjesToppers.key({ cardId: 'kan-het', finish: 'dubbel' })).toBe('kan-het_dubbel');
  });
  it('the Market makes no trade offer for one, so no offer can hand one out', () => {
    const sellOf = (id: string, g: number, f: string) => Prices.sellFor(Prices.live(id, g, f, 1, false), g, f);
    expect(ctx.MosjesMarketOffers.makeTrade({ id: 's', cardId: 'kan-het', grade: 9.5, finish: 'dubbel' }, rng(2), sellOf, 0)).toBeNull();
  });
});
