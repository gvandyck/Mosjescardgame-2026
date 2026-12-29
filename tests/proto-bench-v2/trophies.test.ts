// Bench v2 Trofeeënkast (docs/coin-sinks/PLAN.md phase 3, with Gandalf's answers of 8 Dec).
import { describe, it, expect, beforeEach } from 'vitest';
// @ts-ignore: plain .mjs helper
import { load, player } from './flex-load.mjs';

let g: any, log: any[], R: any, T: any;
beforeEach(() => { ({ g, log } = load()); R = g.MosjesTrophyRules; T = g.MosjesTrophies; });
const ten = (cardId: string, finish = 'normal', o: any = {}) => ({ id: cardId + finish, cardId, grade: 10, finish, ...o });

describe('what you reach', () => {
  it('numbers: packs, wins (Vs bot + Auto battle), graded, sales to the shop', () => {
    const p = player({ stats: { packsOpened: 1000, wins: 30, auto: { wins: 20 }, graded: 24, salesCoins: 10000000 } });
    expect(R.reached(p, 'packs')).toBe(2);
    expect(R.reached(p, 'wins')).toBe(1);
    expect(R.reached(p, 'graded')).toBe(0);
    expect(R.reached(p, 'tycoon')).toBe(3);
    expect(R.progress(p, 'graded', 1)).toEqual({ have: 24, need: 25 });
  });
  it('the ObbyCasino: one trophy for winning, one for losing (Gandalf, 29 Dec)', () => {
    const p = player({ stats: { casino: { won: 1000000, lost: 99999 } } });
    expect([R.reached(p, 'casino-won'), R.reached(p, 'casino-lost')]).toEqual([2, 0]);
    expect(R.reached(player({ stats: { casino: { won: 0, lost: 10000000 } } }), 'casino-lost')).toBe(3);
    expect(R.reached(player(), 'casino-won')).toBe(0);
    const rich = player({ coins: 250000, stats: { casino: { won: 100000000, lost: 99999999 } } });   // Platina at 100 million
    expect([R.top('casino-won'), R.reached(rich, 'casino-won'), R.reached(rich, 'casino-lost')]).toEqual([4, 4, 3]);
    expect(T.place(rich, 'casino-won', 4).ok).toBe(true); expect(rich.coins).toBe(0);
  });
  it('collection: every card, every card as Holo, every card as Confetti', () => {
    const ids = g.MOSJES_DECK.cards.map((c: any) => c.id);
    const all = (finish: string) => ids.map((id: string) => ten(id, finish, { grade: 8 }));
    expect(R.reached(player({ slabs: all('normal') }), 'collection')).toBe(1);
    expect(R.reached(player({ slabs: all('holo') }), 'collection')).toBe(2);
    expect(R.reached(player({ slabs: all('confetti') }), 'collection')).toBe(3);
    expect(R.reached(player({ slabs: all('holo').slice(1) }), 'collection')).toBe(0);
  });
  it('Top Tier: Holo, Confetti, Wavey of The Protector', () => {
    const own = (finish: string) => R.reached(player({ copies: { protector: [{ finish }] } }), 'toptier');
    expect([own('holo'), own('confetti'), own('wavey')]).toEqual([1, 2, 3]);
    expect(R.reached(player(), 'toptier')).toBe(0);
  });
  it('a friend\'s set: a 10 of every Mosje; Silver all shiny, Gold all Confetti or better', () => {
    const coert = ['coert-tech-savant', 'fps-coert', 'flightsim-coert', 'coert-kasteluck'];   // + Coert, KasteLuck (9 Dec)
    const at = (finishes: string[]) => R.reached(player({ slabs: coert.map((c, i) => ten(c, finishes[i])) }), 'set-coert');
    expect(at(['normal', 'normal', 'normal', 'normal'])).toBe(1);
    expect(at(['holo', 'wavey', 'confetti', 'holo'])).toBe(2);
    expect(at(['confetti', 'wavey', 'confetti', 'wavey'])).toBe(3);
    expect(R.reached(player({ slabs: [ten(coert[0]), ten(coert[1]), ten(coert[2]), ten(coert[3], 'normal', { grade: 9.5 })] }), 'set-coert')).toBe(0);
  });
  it('every Mosje card is in exactly one friend\'s set', () => {
    const mosjes = g.MOSJES_DECK.cards.filter((c: any) => c.kind === 'mosje' && !c.altOf).map((c: any) => c.id).sort();
    expect(Object.values(g.MosjesSinks.flex.trophies.friends).flat().sort()).toEqual(mosjes);
  });
});

describe('West set: Martin and West are the same friend (Gandalf, 18 Dec)', () => {
  const west = ['martin-precision-driver', 'martin-senor-west', 'parkour-west', 'fps-west'];
  it('set-west needs all four West Mosjes; set-martin is gone', () => {
    expect(g.MosjesSinks.flex.trophies.friends.west.slice().sort()).toEqual(west.slice().sort());
    expect(R.ids()).not.toContain('set-martin');
    expect(R.reached(player({ slabs: west.map((c) => ten(c)) }), 'set-west')).toBe(1);
    expect(R.reached(player({ slabs: west.slice(2).map((c) => ten(c)) }), 'set-west')).toBe(0);
  });
  it('a placed set-martin moves to set-west at that tier; nothing refunded or charged', () => {
    const p = player({ coins: 7, flex: { trophies: { 'set-martin': 2, packs: 1 } } });
    expect(T.upgrade(p)).toBe(true);
    expect(p.flex.trophies).toEqual({ 'set-west': 2, packs: 1 });
    expect(p.coins).toBe(7);
    expect(log).toEqual([]);
    expect(T.upgrade(p)).toBe(false);
  });
  it('both placed: the higher tier stays', () => {
    const a = player({ flex: { trophies: { 'set-martin': 3, 'set-west': 1 } } });
    const b = player({ flex: { trophies: { 'set-martin': 1, 'set-west': 2 } } });
    T.upgrade(a); T.upgrade(b);
    expect(a.flex.trophies).toEqual({ 'set-west': 3 });
    expect(b.flex.trophies).toEqual({ 'set-west': 2 });
  });
  it('a friend\'s old profile with set-martin still shows it as the West set', () => {
    expect(T.fold({ 'set-martin': 2, hideMos: 1 })).toEqual({ 'set-west': 2, hideMos: 1 });
    expect(T.upgrade(player())).toBe(false);
  });
});

describe('Platina: every Mosje of a set as a Wavey 10 (Gandalf, 20 Dec)', () => {
  const west = ['martin-precision-driver', 'martin-senor-west', 'parkour-west', 'fps-west'];
  const at = (finishes: string[], o: any = {}) => player({ coins: 1e6, slabs: west.map((c, i) => ten(c, finishes[i])), ...o });
  it('set and casino trophies have 4 tiers, the others 3; Platina costs 250.000', () => {
    expect(R.top('set-west')).toBe(4);
    expect(R.top('packs')).toBe(3);
    expect(g.MosjesSinks.flex.trophies.price[3]).toBe(250000);
  });
  it('all four West Mosjes as Wavey 10s reach Platina; one Confetti among them stays at Goud', () => {
    expect(R.reached(at(['wavey', 'wavey', 'wavey', 'wavey']), 'set-west')).toBe(4);
    expect(R.reached(at(['wavey', 'wavey', 'wavey', 'confetti']), 'set-west')).toBe(3);
    expect(R.progress(at(['wavey', 'wavey', 'wavey', 'confetti']), 'set-west', 4)).toEqual({ have: 3, need: 4 });
    expect(R.reached(player({ slabs: west.slice(1).map((c) => ten(c, 'wavey')) }), 'set-west')).toBe(0);
  });
  it('placing Platina pays 250.000; a non-set trophy has no Platina', () => {
    const p = at(['wavey', 'wavey', 'wavey', 'wavey'], { flex: { trophies: { 'set-west': 3 } } });
    expect(T.view(p).find((x: any) => x.id === 'set-west')).toMatchObject({ placed: 3, reached: 4, next: { tier: 4, price: 250000, have: 4, need: 4 } });
    expect(T.place(p, 'set-west', 4).ok).toBe(true);
    expect(p.coins).toBe(1e6 - 250000);
    expect(T.view(p).find((x: any) => x.id === 'set-west').next).toBeNull();
    expect(T.place(player({ coins: 1e6, stats: { packsOpened: 1e6 } }), 'packs', 4).why).toBe('unknown');
  });
  it('a placed Platina survives the Martin to West fold', () => {
    expect(T.fold({ 'set-martin': 4, 'set-west': 3 })).toEqual({ 'set-west': 4 });
  });
});

describe('putting it in your cabinet', () => {
  it('costs the tier\'s price; a higher tier later costs its full price', () => {
    const p = player({ coins: 20000, stats: { packsOpened: 100 } });
    expect(T.place(p, 'packs', 2).why).toBe('locked');
    expect(T.place(p, 'packs', 1).ok).toBe(true);
    expect(T.place(p, 'packs', 1).why).toBe('placed');
    p.stats.packsOpened = 1000;
    expect(T.place(p, 'packs', 2).ok).toBe(true);
    expect(p.coins).toBe(20000 - 1000 - 10000);
    expect(log[1]).toMatchObject({ delta: -10000, reason: 'sink:trophy', extra: { trophy: 'packs', tier: 2 } });
  });
  it('without the coins nothing happens', () => {
    const p = player({ coins: 999, stats: { packsOpened: 100 } });
    expect(T.place(p, 'packs', 1).why).toBe('coins');
    expect(p.flex).toBeUndefined();
  });
  it('view: the empty outline (reached, not placed) and what comes next', () => {
    const p = player({ coins: 5000, stats: { packsOpened: 150 } });
    expect(T.view(p).find((x: any) => x.id === 'packs')).toMatchObject({ placed: 0, reached: 1, next: { tier: 1, price: 1000 } });
    T.place(p, 'packs', 1);
    expect(T.view(p).find((x: any) => x.id === 'packs')).toMatchObject({ placed: 1, next: { tier: 2, have: 150, need: 1000 } });
    expect(T.view(p).length).toBe(22);   // + the two casino ones (29 Dec); + set-jisca (9 Dec); Martin + West = one West set (18 Dec)
  });
});

describe('the new counts', () => {
  it('graded starts from the slabs you still have that you did not buy, plus the grader', () => {
    const p = player({ slabs: [{ id: 'a' }, { id: 'b', paid: 500 }], slabVault: { grading: [{ slab: {} }] } });
    expect(g.MosjesTrophyCount.graded(p)).toBe(2);
    expect(g.MosjesTrophyCount.seed(p)).toBe(true);
    p.slabs = [];
    expect(g.MosjesTrophyCount.graded(p)).toBe(2);
  });
  it('follows the ledger: shop sales and grading fees count, nothing else', () => {
    expect(g.MosjesTrophyCount.listen()).toBe(false);   // it hooked onto the ledger when it loaded, and only once
    const p = player({ coins: 1000 }), L = g.MosjesLedger;
    L.change(p, 500, 'sell'); L.change(p, 200, 'sell');
    L.change(p, 900, 'friend-sell'); L.change(p, 50, 'trade');
    L.change(p, 200, 'win');
    L.change(p, -400, 'grading'); L.change(p, -100, 'express');
    expect(L.change(p, -999999, 'grading')).toBe(false);
    expect(p.stats).toMatchObject({ salesCoins: 700, graded: 2 });
  });
});

/* PLAN.md §2.3: a placed trophy can't be sold, traded or taken out again. */
describe('no coin printer: phase 3 trophies', () => {
  it('placing every trophy only ever costs coins, and never counts as a sale', () => {
    g.MosjesTrophyCount.listen();
    const slabs = g.MOSJES_DECK.cards.flatMap((c: any) => ['normal', 'holo', 'confetti', 'wavey'].map((f) => ten(c.id, f)));
    const p = player({ coins: 1e9, slabs, stats: { packsOpened: 1e6, wins: 1e6, graded: 1e6, salesCoins: 1e8, casino: { won: 1e8, lost: 1e8 } } });
    const n = slabs.length;
    const ids = g.MosjesTrophyRules.ids(), top = (id: string) => g.MosjesTrophyRules.top(id);
    ids.forEach((id: string) => [1, 2, 3, 4].forEach((tier) => T.place(p, id, tier)));
    ids.forEach((id: string) => { expect(T.placed(p, id)).toBe(top(id)); expect(T.place(p, id, top(id)).why).toBe('placed'); });
    const sets = ids.filter((id: string) => /^(set|casino)-/.test(id)).length;   // 14 sets and 2 casino ones with Platina, 6 without
    expect(p.coins).toBe(1e9 - (ids.length - sets) * 111000 - sets * 361000);
    expect(log.every((x) => x.delta < 0 && x.reason === 'sink:trophy')).toBe(true);
    expect(p.slabs.length).toBe(n);
    expect(p.stats.salesCoins).toBe(1e8);
  });
});
