// Bench v2, Elites (#1337, Gandalf, 31 Dec 2026): a Special Energy like The Protector: Top Tier, foil only, last in the Collection.
// Effect and odds: Gandalf, 31 Dec. Through the real engine, bot and Store.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
// @ts-ignore: plain .mjs helper
import { E, B, ROOT, mos, board, attack, handUid, deck } from '../sets-load.mjs';

const tank = () => mos('jeffrey-strongman');
const attach = (s: any, target = s.players[0].active.uid) => E.apply(s, { type: 'attach', uid: handUid(s, 0, 'elites'), target });
const calc = (s: any, i: number) => E.calcAttack(s, s.players[0].active, s.players[1].active, i);

describe('Elites in battle', () => {
  it('is all the Energy for any attack of any Mosje on that turn, and changes no damage', () => {
    for (const c of deck.cards.filter((x: any) => x.kind === 'mosje')) {
      const s = attach(board({ active: mos(c.id), hand: ['elites'] }, { active: tank() }));
      const m = s.players[0].active;
      c.attacks.forEach((a: any) => expect(E.canPayAttack(m.energy, a.cost), c.id + ' ' + a.name).toBe(true));
      expect(E.canPayAttack(mos(c.id).energy, c.attacks[0].cost)).toBe(false);
    }
    const s = attach(board({ active: mos('ming-natural'), hand: ['elites'] }, { active: tank() }));
    expect(calc(s, 1).total).toBe(calc(board({ active: mos('ming-natural', ['C', 'C', 'C']) }, { active: tank() }), 1).total);
  });
  it('the big attack really goes off with only this card', () => {
    let s = board({ active: mos('ming-natural'), hand: ['elites'] }, { active: tank() });
    expect(() => attack(s, 1)).toThrow();
    s = attack(attach(s), 1);
    expect(s.players[1].active.damage).toBeGreaterThanOrEqual(50);
    expect(s.players[0].active.energy.map((e: any) => e.id)).toEqual(['elites']);
  });
  it('after that turn it counts as 1 Energy of any type', () => {
    const s = E.apply(attach(board({ active: mos('ming-natural'), hand: ['elites'] }, { active: tank() })), { type: 'endTurn' });
    const en = s.players[0].active.energy, pays = (extra: string[], cost: string[]) => E.canPayAttack(en.concat(mos('ming-natural', extra).energy), cost);
    for (const sym of ['P', 'D', 'C', '*']) expect(pays([], [sym]), sym).toBe(true);
    expect([pays([], ['*', '*']), pays([], ['P', 'P']), pays([], ['P', '*'])]).toEqual([false, false, false]);   // 1 Energy, not more
    expect([pays(['D'], ['P', 'D']), pays(['D'], ['P', '*']), pays(['D'], ['P', 'P']), pays(['D'], ['P', 'D', '*'])]).toEqual([true, true, false, false]);
    expect(pays(['turblow'], ['P', '*', '*'])).toBe(true);
    expect(E.canPayAttack(mos('ming-natural', ['turblow']).energy, ['C'])).toBe(false);   // other Special Energy: as before
  });
  it('the bot uses it for a big attack now, and keeps it when it already has the Energy', () => {
    const s = board({ active: mos('ming-natural'), hand: ['elites'] }, { active: mos('jeffrey-strongman', [], E.def('jeffrey-strongman').hp - 50) });
    expect(B.next(s, 0)).toMatchObject({ type: 'attach', target: s.players[0].active.uid });
    const t = board({ active: mos('ming-natural', ['C', 'C', 'C']), hand: ['elites'] }, { active: tank() });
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
  const prot = Store.foilShare('protector'), mine = Store.foilShare('elites'), before = prot + Store.foilShare('lichten-aan');
  const pull = (card: number, version: number) => { let i = 0; Store.rng = () => (i++ % 2 ? version : card); return (Array.from(Store.roll(pack)) as any[]).find((c) => c.id === 'elites' || c.id === 'protector'); };

  it('is #1337, the last card, Top Tier, foil only, 1 in a deck', () => {
    const last = deck.cards.slice().sort((a: any, b: any) => b.number - a.number)[0];
    expect(last).toMatchObject({ id: 'elites', name: '1337', number: 1337, kind: 'energy', energy: 'special', limit: 1, foilOnly: true });
    expect(P.isTopTier('elites')).toBe(true);
  });
  it('comes in every foil, each as rare as on The Protector (Gandalf, 1 Jan 2027: "all types besides common. just like protector")', () => {
    expect(Store.chance(pack, 'elites')).toBeCloseTo(1 / 25000 + 3 / 100000 + 3 / 1000000, 12);
    expect(Store.chance(pack, 'protector')).toBeCloseTo(1 / 25000 + 3 / 100000 + 3 / 1000000, 12);
    expect(pull(1 - prot * 0.99, 0.5)).toMatchObject({ id: 'protector' });
    expect(pull(1 - before - mine * 0.01, 0.99e-6 / mine)).toMatchObject({ id: 'elites', finish: 'coderegen' });
    expect(pull(1 - before - mine * 0.99, 1.01e-6 / mine)).toMatchObject({ id: 'elites', finish: 'dubbel' });
    expect(pull(1 - before - mine * 1.05, 0.5)).toBeUndefined();
  });
  it('only The Protector and 1337 come in the Elite foil, worth 5 million as a 10', () => {
    const ALL = ['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'];
    expect(deck.cards.filter((c: any) => c.foils).map((c: any) => [c.id, Array.from(c.foils)])).toEqual([['protector', ALL], ['lichten-aan', ALL.slice(0, -1)], ['elites', ALL]]);   // Lichten Aan! (2 Jan 2027) in all but the Elite foil
    for (const id of ['protector', 'elites']) expect(P.live(id, 10, 'coderegen', 1, false)).toBe(5000000);
    expect(ctx.MosjesCopies.NAMES.coderegen).toBe('Elite');
    expect(P.worth('elites', 10, 'normal')).toBe(P.worth('elites', 10, 'holo'));
    const seen = new Set<string>(); Store.rng = Math.random;
    for (let i = 0; i < 4000; i++) for (const p of Store.data.packs.filter((x: any) => !x.free)) for (const c of Array.from(Store.roll(p.id)) as any[]) if (c.id !== 'elites' && c.id !== 'protector') seen.add(c.finish);
    expect(seen.has('coderegen')).toBe(false);
    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8').split('\n').filter((l) => /'grinna'/.test(l));
    expect(rules).toHaveLength(3); rules.forEach((l) => expect(l).toContain("'grinna', 'coderegen'"));
  });
  it('and The Protector are never the Weekend Trader\'s prize', () => {
    expect(ctx.MOSJES_DECK.cards.filter((c: any) => c.noPrize).map((c: any) => c.id)).toEqual(['protector', 'lichten-aan', 'elites']);   // both only from boosters and boxes (Gandalf, 31 Dec, 22:30)
    expect(fs.readFileSync(path.join(ROOT, 'js/app/ruil.js'), 'utf8')).toContain('!c.altOf && !c.noPrize');
  });
});
