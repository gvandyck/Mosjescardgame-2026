// Bench v2, Elites (#1337, Gandalf, 31 Dec 2026): a Special Energy like The Protector: Top Tier, foil only, last in the Collection.
// Effect and odds are a proposal until Gandalf picks. Through the real engine, bot and Store.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
// @ts-ignore: plain .mjs helper
import { E, B, ROOT, mos, board, attack, respond, handUid, log, withDice, deck } from '../sets-load.mjs';

const tank = () => mos('jeffrey-strongman');
const attach = (s: any, target = s.players[0].active.uid) => E.apply(s, { type: 'attach', uid: handUid(s, 0, 'elites'), target });
const calc = (s: any, i: number) => E.calcAttack(s, s.players[0].active, s.players[1].active, i);

describe('Elites in battle', () => {
  it('pays for any attack of any Mosje by itself', () => {
    for (const c of deck.cards.filter((x: any) => x.kind === 'mosje')) {
      const m = mos(c.id, ['elites']);
      c.attacks.forEach((a: any) => expect(E.canPayAttack(m.energy, a.cost), c.id + ' ' + a.name).toBe(true));
    }
  });
  it('every attack that does damage does exactly 1337 on that turn, dice or not', () => {
    for (const c of deck.cards.filter((x: any) => x.kind === 'mosje')) {
      let s = board({ active: mos(c.id), hand: ['elites'] }, { active: mos('michelle-iron-tuk'), bench: [tank()] });
      s = attach(s);
      c.attacks.forEach((a: any, i: number) => { const x = calc(s, i); expect(x.noDamage ? 1337 : x.total, c.id + ' ' + a.name).toBe(1337); });
    }
  });
  it('Knocks Out, and rolls no dice for the damage', () => {
    let s = board({ active: mos('gandoe-cloude-wizard'), hand: ['elites'] }, { active: tank(), bench: [mos('ming-natural')] });
    const i = E.def('gandoe-cloude-wizard').attacks.findIndex((a: any) => a.name === 'Hocus Pocus');
    s = withDice([1], () => attack(attach(s), i));
    expect(s.players[0].ko).toHaveLength(1);
    expect(log(s)).toMatch(/Elites 1337.* damage to Jeffrey/);
  });
  it('The Protector sends all 1337 back', () => {
    let s = board({ active: mos('ming-natural'), bench: [tank()], hand: ['elites'] }, { active: tank(), bench: [tank()], hand: ['protector'] });
    s = attack(attach(s), 0);
    s = respond(s, 'protector');
    expect([s.players[0].ko.length, s.players[1].ko.length, s.players[1].active.damage]).toEqual([0, 1, 0]);
  });
  it('is only that turn; it keeps paying afterwards', () => {
    let s = board({ active: mos('ming-natural'), hand: ['elites'] }, { active: tank() });
    const plain = calc(board({ active: mos('ming-natural', ['elites']) }, { active: tank() }), 0).total;
    s = E.apply(attach(s), { type: 'endTurn' });
    expect(s.players[0].active.elites).toBe(false);
    expect(calc(s, 0).total).toBe(plain);
  });
  it('the bot keeps it until it Knocks Out, then attaches it to its Active', () => {
    const s = board({ active: mos('ming-natural'), bench: [tank()], hand: ['elites'] }, { active: tank(), bench: [tank()] });
    expect(B.next(s, 0)).toMatchObject({ type: 'attach', target: s.players[0].active.uid });
    const t = board({ active: mos('ming-natural', ['C', 'C', 'C']), hand: ['elites'] }, { active: mos('jeffrey-strongman', [], E.def('jeffrey-strongman').hp - 10) });
    expect(B.next(t, 0)?.type).not.toBe('attach');
  });
});

describe('Elites in the packs and the Collection', () => {
  const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop });
  const ctx: any = vm.createContext({ console, Date, Math, JSON, Intl, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '' }, setTimeout, document: noop });
  ctx.window = ctx; ctx.globalThis = ctx; ctx.Shell = noop;
  ['js/market/config.js', 'js/market/card-values.js', 'js/deck.js', 'js/packs-data.js', 'js/app/finish-names.js', 'js/app/recall.js', 'js/app/sinks-config.js', 'js/app/ledger.js', 'js/app/save.js',
    'js/app/copies.js', 'js/app/deck.js', 'js/app/store.js', 'js/market/supply.js', 'js/market/prices.js']
    .forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  const Store = ctx.MosjesStore, P = ctx.MosjesMarketPrices, pack = Store.data.packs.find((p: any) => !p.free).id;
  const prot = Store.foilShare('protector'), mine = Store.foilShare('elites');
  const pull = (card: number, version: number) => { let i = 0; Store.rng = () => (i++ % 2 ? version : card); return (Array.from(Store.roll(pack)) as any[]).find((c) => c.id === 'elites' || c.id === 'protector'); };

  it('is #1337, the last card, Top Tier, foil only, 1 in a deck', () => {
    const last = deck.cards.slice().sort((a: any, b: any) => b.number - a.number)[0];
    expect(last).toMatchObject({ id: 'elites', number: 1337, kind: 'energy', energy: 'special', limit: 1, foilOnly: true });
    expect(P.isTopTier('elites')).toBe(true);
  });
  it('comes out of 1 in 133.700 packs; The Protector keeps its own chance', () => {
    expect(Math.round(1 / Store.chance(pack, 'elites'))).toBe(133700);
    expect(Store.chance(pack, 'protector')).toBeCloseTo(1 / 25000 + 1 / 100000 + 1 / 1000000, 12);
    expect(pull(1 - prot * 0.99, 0.5)).toMatchObject({ id: 'protector' });
    expect(pull(1 - prot - mine * 0.01, 0.5)).toMatchObject({ id: 'elites', finish: 'holo' });
    expect(pull(1 - prot - mine * 0.99, 0)).toMatchObject({ id: 'elites', finish: 'wavey' });
    expect(pull(1 - prot - mine * 1.05, 0.5)).toBeUndefined();
  });
  it('is never the Weekend Trader\'s prize', () => {
    expect(ctx.MOSJES_DECK.cards.filter((c: any) => c.noPrize).map((c: any) => c.id)).toEqual(['elites']);
    expect(fs.readFileSync(path.join(ROOT, 'js/app/ruil.js'), 'utf8')).toContain('!c.altOf && !c.noPrize');
  });
});
