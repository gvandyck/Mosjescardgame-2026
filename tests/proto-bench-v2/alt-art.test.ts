// Bench v2 Alt Art cards and their pack (Gandalf, 29 Dec 2026): a card with an older and a newer picture shows the older one again, and the new picture is
// a card of its own with the same #number and Alt Art on its left edge, that plays exactly the same. "4 normal cards + 1 Alt Art", now and then an extra Alt Art foil.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const read = (f: string) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const source = JSON.parse(read('data/deck.json'));
function seeded(seed: number) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
function load(files: string[]) {
  const ctx: any = vm.createContext({ console, Date, Math, JSON, localStorage: noop, location: { search: '' }, setTimeout, document: noop });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop; ctx.MosjesSave = {};
  files.forEach((f) => vm.runInContext(read(f), ctx, { filename: f }));
  return ctx;
}
const shop = load(['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/copies.js', 'js/app/store.js', 'js/app/deck.js', 'js/app/deck-finishes.js', 'js/market/prices.js']);
const S = shop.MosjesStore, D = shop.MosjesDeck, CARDS = shop.MOSJES_DECK.cards as any[];
const alts = CARDS.filter((c) => c.altOf), isAlt = (id: string) => !!S.card(id).altOf;

describe('Alt Art cards', () => {
  it('one for every line under alts, each with the #number of its card, right after it; each plays the same as its card and only the picture differs', () => {
    expect(alts).toHaveLength(source.alts.length);
    const order = CARDS.slice().sort((a, b) => a.number - b.number);
    alts.forEach((a) => { const c = S.card(a.altOf); expect(a.no).toBe(String(c.number).padStart(3, '0') + ' Alt'); expect(order[order.indexOf(a) - 1]).toBe(c); });
    ['straffoe', 'affoe', 'dikke-jonko', 'ff-haaltje-nemen'].forEach((id) => expect(alts.some((c) => c.altOf === id), id).toBe(true));
    alts.forEach((a) => {
      const c = S.card(a.altOf), same = (x: any) => { const y = JSON.parse(JSON.stringify(x)); ['id', 'altOf', 'number', 'no', 'title', 'epithet', 'art', 'artPos'].forEach((k) => delete y[k]); return y; };
      expect(same(a)).toEqual(same(c));
      expect(a.art).not.toBe(c.art);
      [a.art, c.art].forEach((p: string) => expect(fs.existsSync(path.resolve(ROOT, '../..', p)), p).toBe(true));
    });
  });
  it('the left edge says Alt Art; the face has the shared #number and the card\'s own second line; a normal card has no mark', () => {
    const g = load(['js/deck.js', 'js/mosjes-cards.js']), face = (c: any) => g.MosjesCards.renderCard(c, {});
    alts.forEach((a) => {
      expect(face(a)).toMatch(/class="elab l"><span>[^<]+ · <b class="altm">Alt Art</);
      expect(face(a)).toMatch(new RegExp('#' + a.no.slice(0, 3) + '( ✦)?<'));
      expect(face(a)).not.toMatch(/class="n2">[^<]*Alt Art/);
      expect(face(S.card(a.altOf))).not.toContain('altm');
    });
  });
  it('has a price: about twice its normal card, a Mosje 1.3 times (The Protector stays the dearest)', () => {
    const P = shop.MosjesMarketPrices;
    alts.forEach((a) => { const r = P.base ? P.base(a.id).p10 / P.base(a.altOf).p10 : shop.MosjesCardValues[a.id].p10 / shop.MosjesCardValues[a.altOf].p10; expect(r, a.id).toBeCloseTo(a.kind === 'mosje' ? 1.3 : 2, 1); });
    alts.forEach((a) => expect(P.levelOf(a.id)).toBe(P.levelOf(a.altOf)));
  });
});

describe('the Alt Art Booster', () => {
  const roll = (n: number, id = 'alt-art') => { S.rng = seeded(9); return Array.from({ length: n }, () => Array.from(S.roll(id)) as any[]); };
  const packs = roll(20000), pk = S.pack('alt-art');
  it('4 normal cards and 1 Alt Art, which is always the last card; no card twice', () => {
    packs.forEach((p) => { expect(p.length).toBe(5); expect(isAlt(p[4].id)).toBe(true); expect(new Set(p.map((c) => c.id)).size).toBe(5); });
  });
  it('now and then one of the other four is an extra Alt Art, always a foil', () => {
    const extra = packs.filter((p) => p.filter((c) => isAlt(c.id)).length === 2);
    expect(packs.every((p) => p.filter((c) => isAlt(c.id)).length <= 2)).toBe(true);
    expect(extra.length / packs.length * 100).toBeCloseTo(pk.extraAltPct, -0.3);
    extra.forEach((p) => expect(p.slice(3).some((c) => isAlt(c.id) && c.finish !== 'normal')).toBe(true));
  });
  it('a normal card in it is never a foil; the last card is a Holo about 1 in 4 times', () => {
    packs.forEach((p) => p.forEach((c) => { if (!isAlt(c.id)) expect(c.finish).toBe('normal'); }));
    const one = packs.filter((p) => p.filter((c) => isAlt(c.id)).length === 1);
    expect(one.filter((p) => p[4].finish === 'holo').length / one.length).toBeCloseTo(0.25, 1);
  });
  it('Trippy and Grinna come only on an Alt Art, about 2% each on the last card; an Alt Art is never Fuzzy', () => {
    const one = packs.filter((p) => p.filter((c) => isAlt(c.id)).length === 1), share = (f: string) => one.filter((p) => p[4].finish === f).length / one.length * 100;
    ['woozy', 'grinna'].forEach((f) => { expect(share(f)).toBeGreaterThan(1.5); expect(share(f)).toBeLessThan(2.5); expect(shop.MosjesCopies.NAMES[f]).toBeTruthy(); });
    expect(packs.flat().some((c) => c.finish === 'dubbel')).toBe(false);
    ['obby-crew', 'frosty', 'duure'].forEach((id) => expect(roll(5000, id).flat().some((c) => c.finish === 'woozy' || c.finish === 'grinna')).toBe(false));
  });
  it('the rules let a slab, a numbered 10 and an ask carry the two foils (firestore.rules)', () => {
    const lines = read('firestore.rules').split('\n').filter((l) => /'confetti'/.test(l) && /'dubbel'/.test(l) && !/'any'/.test(l));
    expect(lines).toHaveLength(3);
    lines.forEach((l) => expect(l).toMatch(/'woozy', 'grinna'/));
  });
  it('every Alt Art comes out of it, and none out of any other pack', () => {
    expect(new Set(packs.flat().filter((c) => isAlt(c.id)).map((c) => c.id)).size).toBe(alts.length);
    ['obby-crew', 'frosty', 'duure', 'free-weekly'].forEach((id) => {
      expect(roll(6000, id).flat().some((c) => isAlt(c.id)), id).toBe(false);
      expect(S.cardsIn(S.pack(id)).some((c: any) => c.altOf), id).toBe(false);
    });
    expect(S.dubbelCards().some((c: any) => c.altOf)).toBe(false);
  });
  it('a Basic Energy is no more than 1 in 6 of the Alt Arts that come out, so the last card is mostly a real surprise', () => {
    const last = packs.map((p) => S.card(p[4].id)), basic = last.filter((c) => c.energy === 'basic').length / last.length;
    expect(basic).toBeGreaterThan(0.05);
    expect(basic).toBeLessThan(1 / 6);
  });
  it('Store.chance matches what comes out', () => {
    const n = (id: string) => packs.filter((p) => p.some((c) => c.id === id)).length / packs.length;
    ['affoe-alt', 'perron-alt'].forEach((id) => expect(Math.abs(S.chance('alt-art', id) - n(id))).toBeLessThan(0.012));
    expect(S.chance('duure', 'affoe-alt')).toBe(0);
    expect(S.chance('alt-art', 'the-protector')).toBe(0);
  });
});

describe('Alt Arts in a deck', () => {
  const me = (ids: string[]) => { const p: any = { copies: {}, deck: [] }; ids.forEach((id, i) => (p.copies[id] = p.copies[id] || []).push({ uid: 'u' + i, finish: i ? 'normal' : 'holo', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 3 } })); return p; };
  it('a card and its Alt Art count together: never more than the card allows', () => {
    const p = me(['affoe-alt', 'affoe-alt', 'affoe', 'affoe']);
    expect(D.add(p, 'affoe-alt')).toBe(true);
    expect(D.add(p, 'affoe')).toBe(true);
    expect(D.blocked(p, 'affoe-alt')).toMatch(/Max 2/);
    expect(D.add(p, 'affoe')).toBe(false);
    expect(D.addCopy(p, 'u1')).toBe(false);
    p.deck = ['u0', 'u1', 'u2'];
    expect(D.check(p).reasons.join()).toMatch(/Too many Affoe/);
  });
});

describe('Alt Art Basic Energies', () => {
  it('no limit in a deck, like the normal Basic Energies', () => {
    const p: any = { copies: { 'energy-physical-alt': [], 'energy-physical': [] }, deck: [] };
    for (let i = 0; i < 12; i++) p.copies[i % 2 ? 'energy-physical' : 'energy-physical-alt'].push({ uid: 'e' + i, finish: 'normal', scores: { centering: 9, corners: 9, surface: 9, print: 9, v: 3 } });
    for (let i = 0; i < 6; i++) { expect(D.add(p, 'energy-physical-alt')).toBe(true); expect(D.add(p, 'energy-physical')).toBe(true); }
    expect(D.check(p).reasons.join()).not.toMatch(/Too many/);
  });
});

describe('Alt Arts in a battle', () => {
  const g = load(['js/deck.js', ...['core', 'effects-lib', 'setup', 'costs', 'damage', 'legal', 'actions', 'react', 'attack', 'attack-2', 'piecies', 'piecies-2', 'piecies-3', 'piecies-4', 'substance-ticks', 'sets', 'sets-snelle', 'sets-attacks', 'sets-piecies', 'sets-abilities', 'mosje-abilities', 'bank-abilities', 'effects', 'random-deck'].map((f) => 'js/engine/' + f + '.js'),
    'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js']);
  const E = g.MosjesEngine; E.setDeck(g.MOSJES_DECK);
  const plain = (x: any) => JSON.parse(JSON.stringify(x));
  const base = plain(g.MOSJES_DECK.decks.find((d: any) => d.id === 'sterke-jongens').cards);
  Object.assign(base, { affoe: 2, 'dikke-jonko': 1, perron: 1, straffoe: 1 });
  const swapped: any = {}; Object.keys(base).forEach((id) => { swapped[g.MOSJES_DECK.cards.some((c: any) => c.id === id + '-alt') ? id + '-alt' : id] = base[id]; });
  const game = (cards: any, seed: number) => {
    let s = E.newGame({ seed, decks: [{ id: 'a', cards }, { id: 'b', cards }], turnLimit: 25 });
    for (let i = 0; i < 1500 && s.phase !== 'over'; i++) { const a = E.actor(s); s = E.apply(s, g.MosjesBot.next(s, a) || { type: 'endTurn' }); }
    return s;
  };
  it('the whole game goes exactly the same as with the normal cards, and every card keeps its own picture', () => {
    let seen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const a = game(base, seed), b = game(swapped, seed);
      expect(b.log.map((l: any) => l.text)).toEqual(a.log.map((l: any) => l.text));
      const all = [...b.players.flatMap((p: any) => [...p.deck, ...p.hand, ...p.discard, ...p.ko, ...E.mosjesOf(p).flatMap((m: any) => [m, ...m.energy, ...m.tools, ...(m.subs || [])])]), ...(b.place ? [b.place] : []), ...b.lasting];
      all.forEach((c: any) => { if (swapped[c.id + '-alt']) { seen++; expect(c.alt, c.id).toBe(c.id + '-alt'); expect(E.def(c).art).toBe(S.card(c.id + '-alt').art); expect(E.def(c).id).toBe(c.id); } });
    }
    expect(seen).toBeGreaterThan(50);
  });
  it('a random deck never holds one', () => {
    for (let i = 0; i < 60; i++) expect(Object.keys(E.randomDeck('x' + i).cards).some((id) => /-alt$/.test(id))).toBe(false);
  });
});
