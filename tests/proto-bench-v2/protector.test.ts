// Gandalf, 7 Dec 2026: The Protector is made much stronger. Every copy of the old card ('the-protector') leaves every save
// (kept in a hidden backup), and the new one ('protector') only comes out as a foil, each foil a tier above Wavey:
// Holo 1 in 25.000 boosters, Confetti 1 in 100.000, Wavey 1 in 1.000.000. 31 Dec: also in the code rain (coderegen), 1 in 1.000.000.
// 1 Jan 2027: every foil: Trippy and Grinna 1 in 100.000, Fuzzy 1 in 1.000.000.
import { describe, it, expect } from 'vitest';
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
  'js/app/copies.js', 'js/app/deck.js', 'js/app/store.js', 'js/market/supply.js', 'js/market/prices.js', 'js/app/owned.js', 'js/app/coll-sort.js']
  .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
const Recall = ctx.MosjesRecall, Save = ctx.MosjesSave, Store = ctx.MosjesStore, Deck = ctx.MosjesDeck;
const OLD = 'the-protector', NEW = 'protector';
const copy = (uid: string, finish = 'normal') => ({ uid, finish, scores: { centering: 9, corners: 9, surface: 9, print: 9 } });
const holder = () => ({
  collection: { [OLD]: 2, [NEW]: 1, bodyguard: 1, gym: 1 },
  copies: { [OLD]: [copy('o1'), copy('o2', 'holo')], [NEW]: [copy('n1', 'holo')], bodyguard: [copy('b1')], gym: [copy('g1')] },
  seen: { [OLD]: true }, deck: ['o1', 'g1'], coins: 40,
  slabs: [{ id: 's1', cardId: OLD, grade: 10, listing: 'L1' }, { id: 's2', cardId: 'gym', grade: 9 }],
  slabVault: { featured: 's1', open: null, grading: [{ id: 'q1', slab: { id: 's3', cardId: OLD, grade: 9 }, back: 1 }] }
});

describe('taking the old card back', () => {
  it('moves copies, slabs and grading into the backup, fills the deck, once; new copies stay; restore undoes it', () => {
    const p: any = holder();
    expect(Recall.player(p)).toBe(true);
    expect(p.copies[OLD]).toBeUndefined();
    expect(p.collection[OLD]).toBeUndefined();
    expect(p.slabs.map((s: any) => s.id)).toEqual(['s2']);
    expect(p.slabVault.grading).toHaveLength(0);
    expect(p.slabVault.featured).toBeNull();
    expect(Array.from(p.deck)).toEqual(['g1', 'b1']);          // your own Bodyguard takes its place
    expect(p.coins).toBe(40);                                  // nothing back
    expect(p.copies[NEW]).toHaveLength(1);
    expect(Deck.check(p).reasons.join(' ')).not.toContain('empty');
    expect(Recall.player(p)).toBe(false);
    expect(Recall.restore(p)).toBe(4);
    expect(p.copies[NEW]).toHaveLength(3);
    expect(p.slabs.filter((s: any) => s.cardId === NEW).map((s: any) => s.id)).toEqual(['s1']);
    expect(p.slabVault.grading[0].slab.cardId).toBe(NEW);
  });
  it('happens by itself when a save on this device is read', () => {
    Save.create('Tester');
    Save.changeMe((p: any) => Object.assign(p, holder()));
    const me = Save.me();
    expect(me.copies[OLD]).toBeUndefined();
    expect(me.recalled.copies).toHaveLength(2);
    expect(me.copies[NEW]).toHaveLength(1);
  });
  it('is in no ready-made deck', () => {
    ctx.MOSJES_DECK.decks.forEach((d: any) => { expect(d.cards[OLD], d.id).toBeUndefined(); expect(d.cards[NEW], d.id).toBeUndefined(); });
  });
});

describe('pulling the new card', () => {
  const booster = Store.data.packs.find((p: any) => !p.free);
  /* Every slot: card roll `card`, then version roll `version`. */
  const open = (card: number, version: number) => { let i = 0; Store.rng = () => (i++ % 2 ? version : card); return Array.from(Store.roll(booster.id)) as any[]; };
  const share = 1 / 25000 + 3 / 100000 + 3 / 1000000;
  it('has its seven chances, from the foil slot only, and never a plain copy', () => {
    expect(Store.chance(booster.id, NEW)).toBeCloseTo(share, 12);
    /* The version roll cuts the share into 1/1.000.000 (code rain, Fuzzy, Wavey), 1/100.000 (Confetti, Grinna, Trippy) and 1/25.000. */
    for (const [v, finish] of [[0, 'coderegen'], [0.99e-6 / share, 'coderegen'], [1.01e-6 / share, 'dubbel'], [2.01e-6 / share, 'wavey'], [2.99e-6 / share, 'wavey'], [3.01e-6 / share, 'confetti'], [12.9e-6 / share, 'confetti'], [13.1e-6 / share, 'grinna'], [23.1e-6 / share, 'woozy'], [32.9e-6 / share, 'woozy'], [33.1e-6 / share, 'holo'], [0.999999, 'holo']] as const) {
      const hits = open(0.9999999, v).filter((c) => c.id === NEW);
      expect(hits, String(v)).toEqual([expect.objectContaining({ finish })]);
    }
    expect(open(1 - share * 1.01, 0.5).some((c) => c.id === NEW)).toBe(false);
    expect(open(1 - share * 0.99, 0.5).some((c) => c.id === NEW)).toBe(true);
  });
  it('ranks each of its foils above every Wavey and Dubbel zien, in the reveal and in the Collection sort', () => {
    const C = ctx.MosjesCopies;
    expect(['normal', 'holo', 'confetti', 'wavey', 'dubbel'].map((f) => C.rank('gym', f))).toEqual([0, 1, 4, 5, 6]);
    expect(['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'].map((f) => C.rank(NEW, f))).toEqual([7, 8, 9, 10, 11, 12, 12.5]);
    const p = { collection: { gym: 1, [NEW]: 1 }, copies: { gym: [copy('g', 'wavey')], [NEW]: [copy('n', 'holo')] } };
    const cards = ['gym', NEW].map((id) => ctx.MOSJES_DECK.cards.find((c: any) => c.id === id));
    expect(Array.from(ctx.MosjesCollSort.order(cards, p, 'rarity'), (c: any) => c.id)).toEqual([NEW, 'gym']);
  });
});

describe('what the new card is worth', () => {
  const P = ctx.MosjesMarketPrices;
  const others = ctx.MOSJES_DECK.cards.filter((c: any) => !c.foilOnly);
  it('is about 150.000 / 750.000 / 3.000.000 / 5.000.000 at grade 10, and dearer with 1 to 3 copies of that foil (Gandalf, 26 and 31 Dec)', () => {
    const ten = (n: number) => {
      ctx.MosjesSupply.source = () => ({ [NEW + '|holo']: n, [NEW + '|confetti']: n, [NEW + '|wavey']: n, [NEW + '|coderegen']: n });
      return ['holo', 'confetti', 'wavey', 'coderegen'].map((f) => P.live(NEW, 10, f, 1, false));
    };
    expect(ten(99)).toEqual([150000, 750000, 3000000, 5000000]);
    expect(ten(2)).toEqual([180000, 900000, 3600000, 6000000]);
    expect(ten(1)).toEqual([225000, 1125000, 4500000, 7500000]);
    ctx.MosjesSupply.source = null;
  });
  it('beats every ordinary card in any version at the same grade, even one with the only copy', () => {
    ctx.MosjesSupply.source = () => ({ [NEW + '|holo']: 99, [NEW + '|confetti']: 99, [NEW + '|wavey']: 99, [NEW + '|coderegen']: 99 });   // ordinary cards at their dearest, this one at its cheapest
    for (let g = 1; g <= 10; g += 0.5) {
      const dearest = Math.max(...others.flatMap((c: any) => ['normal', 'holo', 'confetti', 'wavey'].concat(c.altOf ? ['woozy', 'grinna'] : c.substance ? ['dubbel'] : []).map((f) => P.live(c.id, g, f, 1, false))));
      for (const f of ['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen']) expect(P.live(NEW, g, f, 1, false), f + ' ' + g).toBeGreaterThan(dearest);
    }
    ctx.MosjesSupply.source = null;
  });
  it('can not be bought and sold straight back for a profit', () => {
    const bump = ctx.MosjesMarketConfig.heat.boughtFromMarket[0];
    for (const f of ['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen']) {
      for (let g = 6; g <= 10; g += 0.5) {
        expect(P.sellFor(P.live(NEW, g, f, bump, false), g, f)).toBeLessThan(P.buyFor(P.live(NEW, g, f, 1, false)));
      }
    }
  });
});
