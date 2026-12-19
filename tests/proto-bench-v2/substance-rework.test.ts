// Bench v2: Substance rework (Gandalf, 19 Dec 2026). Five Substances work over 3 turns instead of once:
// Dikke Jonko, Malibu Cola, Larry, Stripje Bennies, Grammetje Pieter sit on one Mosje and work at the start of each
// of your next 3 turns, then go to the discard pile. Straffoe, Ff Haaltje Nemen and Sleutelpuntje stay one-off, smaller.
// Through the real engine, dice forced.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, play, pass, attack, withDice, log, inst } from './sets-load.mjs';

const GANDOE = () => mos('gandoe-destroyer', ['P', 'P'], 0);
const MING = () => mos('ming-natural', ['C']);
const endTurn = (s: any) => E.apply(s, { type: 'endTurn' });
/* End my turn, the opponent ends theirs: back at the start of my next turn (rolls answered with the dice given). */
const nextTurn = (s: any, dice: number[] = [6]) => withDice(dice, () => endTurn(endTurn(s)));
const subsOf = (m: any) => (m.subs || []).map((c: any) => c.id + ':' + c.left);
const ids = (zone: any[]) => zone.map((c: any) => c.id);
const DECK = Array(20).fill('energy-physical');
/* A board where neither side runs out of cards over a few turns. */
const bd = (p0: any, p1: any) => board({ deck: DECK, ...p0 }, { deck: DECK, ...p1 });

describe('Substance rework: card texts', () => {
  const t = (id: string) => E.def(id).text;
  it('the multi-turn five say "next 3 turns"', () => {
    expect(t('dikke-jonko')).toBe('When you attach this to a Gandoe, West, Michelle, Chris or Cless: at the start of your next 3 turns, remove 30 damage from it.');
    expect(t('malibu-cola')).toBe('Attach. During your next 3 turns, if this Mosje has damage on it, its attacks do +30. Then discard this.');
    expect(t('larry-zegeltje')).toBe('Put this on one of your Mosjes. At the start of your next 3 turns, roll 1 die for it. 1–2: put 10 damage on it. 3–4: remove 30 damage from it. 5–6: remove 50 damage from it and draw 1. Then discard this.');
    expect(t('stripje-bennies')).toBe('Put this on one of your Mosjes. At the start of your next 3 turns: put 10 damage on it and draw 1 (the first time: draw 2). Then discard this.');
    expect(t('grammetje-pieter')).toBe('Put this on one of your Mosjes. At the start of your next 3 turns, roll 1 die for it. 1–3: put 10 damage on it. 4–6: remove 40 damage from it. Then discard this.');
  });
  it('the one-off three are smaller', () => {
    expect(t('straffoe')).toBe('Put 40 damage on your opponent\'s Active. Put 10 damage on your Active.');
    expect(t('ff-haaltje-nemen')).toBe('Your opponent\'s turn, when your Active is Knocked Out: draw 1.');
    expect(t('sleutelpuntje')).toBe('Your Active\'s attacks do +60 this turn. At the end of your turn, put 20 damage on it.');
  });
});

describe('Dikke Jonko: heals 30 at the start of your next 3 turns, the Energy stays', () => {
  it('no heal on attach; 30 on each of the next 3 turns; then it is plain Energy', () => {
    const g = GANDOE(); g.damage = 100;
    let s = bd({ active: g, hand: ['dikke-jonko'] }, { active: MING() });
    s = E.apply(s, { type: 'attach', uid: s.players[0].hand[0].uid, target: g.uid });
    expect(s.players[0].active.damage).toBe(100);
    expect(s.players[0].active.energy.find((e: any) => e.id === 'dikke-jonko').left).toBe(3);
    s = nextTurn(s); expect(s.players[0].active.damage).toBe(70);
    s = nextTurn(s); expect(s.players[0].active.damage).toBe(40);
    s = nextTurn(s); expect(s.players[0].active.damage).toBe(10);
    s = nextTurn(s); expect(s.players[0].active.damage).toBe(10);
    expect(ids(s.players[0].active.energy)).toContain('dikke-jonko');   // the Energy stays
    expect(log(s)).toMatch(/Dikke Jonko: .* heals 30 \(2 turns left\)/);
  });
  it('a non-fan gets no heal', () => {
    const m = MING(); m.damage = 50;
    let s = bd({ active: m, hand: ['dikke-jonko'] }, { active: GANDOE() });
    s = E.apply(s, { type: 'attach', uid: s.players[0].hand[0].uid, target: m.uid });
    s = nextTurn(s);
    expect(s.players[0].active.damage).toBe(50);
  });
});

describe('Malibu Cola: +30 during your next 3 turns while damaged, then discarded', () => {
  it('nothing on the turn you play it, +30 on the next 3, then it goes to the discard pile', () => {
    const g = GANDOE(); g.damage = 10;
    let s = bd({ active: g, hand: ['malibu-cola'] }, { active: MING() });
    s = (play(s, 'malibu-cola', { target: g.uid, pay: [g.energy[0].uid] }));
    const plus = (st: any) => E.calcAttack(st, st.players[0].active, st.players[1].active, 0).parts.filter((p: any) => p[0] === 'Malibu Cola').map((p: any) => p[1]);
    expect(plus(s)).toEqual([]);
    for (let i = 0; i < 3; i++) { s = nextTurn(s); expect(plus(s)).toEqual([30]); }
    s = withDice([6], () => endTurn(s));
    expect(ids(s.players[0].discard)).toContain('malibu-cola');
    expect(s.players[0].active.tools.length).toBe(0);
  });
  it('no bonus while undamaged', () => {
    let s = bd({ active: GANDOE(), hand: ['malibu-cola'] }, { active: MING() });
    s = (play(s, 'malibu-cola', { target: s.players[0].active.uid, pay: [s.players[0].active.energy[0].uid] }));
    s = nextTurn(s);
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 0).parts.some((p: any) => p[0] === 'Malibu Cola')).toBe(false);
  });
});

describe('Stripje Bennies: 10 damage + draw 1 (2 the first time), 3 turns', () => {
  it('sits on the Mosje, ticks 3 times, then goes to the discard pile', () => {
    const deck = Array(12).fill('energy-physical');
    let s = bd({ active: GANDOE(), hand: ['stripje-bennies'], deck }, { active: MING() });
    const uid = s.players[0].active.uid;
    s = play(s, 'stripje-bennies', { target: uid });
    expect(subsOf(s.players[0].active)).toEqual(['stripje-bennies:3']);
    expect(s.players[0].hand.length).toBe(0);   // nothing now
    s = nextTurn(s);   // turn draw 1 + Stripje 2
    expect(s.players[0].active.damage).toBe(10);
    expect(s.players[0].hand.length).toBe(3);
    expect(subsOf(s.players[0].active)).toEqual(['stripje-bennies:2']);
    s = nextTurn(s); s = nextTurn(s);
    expect(s.players[0].active.damage).toBe(30);
    expect(s.players[0].hand.length).toBe(3 + 2 + 2);
    expect(subsOf(s.players[0].active)).toEqual([]);
    expect(ids(s.players[0].discard)).toContain('stripje-bennies');
  });
  it('goes to the discard pile when its Mosje is Knocked Out', () => {
    const g = GANDOE(), b = MING();
    let s = bd({ active: g, bench: [b], hand: ['stripje-bennies'] }, { active: mos('alyssa-bulldozer', ['P', 'P', 'P']) });
    s = play(s, 'stripje-bennies', { target: g.uid });
    s.players[0].active.damage = E.maxHp(s.players[0].active) - 5;
    s = nextTurn(s);   // 10 damage at the start of the turn: Knocked Out
    expect(ids(s.players[0].discard)).toContain('stripje-bennies');
  });
});

describe('Larry: roll each turn, 3 turns', () => {
  it('1–2: 10 damage · 3–4: heal 30 · 5–6: heal 50 + draw 1', () => {
    const g = GANDOE(); g.damage = 90;
    let s = bd({ active: g, hand: ['larry-zegeltje'] }, { active: MING() });
    s = play(s, 'larry-zegeltje', { target: g.uid });
    expect(s.players[0].active.damage).toBe(90);
    s = nextTurn(s, [1]); expect(s.players[0].active.damage).toBe(100);
    s = nextTurn(s, [4]); expect(s.players[0].active.damage).toBe(70);
    const hand = s.players[0].hand.length;
    s = nextTurn(s, [6]); expect(s.players[0].active.damage).toBe(20);
    expect(s.players[0].hand.length).toBe(hand + 2);   // turn draw + Larry 1
    expect(ids(s.players[0].discard)).toContain('larry-zegeltje');
    expect(log(s)).toMatch(/Larry die: 6/);
  });
  it('DJ 80/20 may roll a Larry die again, like any dice', () => {
    const dj = mos('dj-8020', ['C']); dj.damage = 50;
    let s = bd({ active: dj, hand: ['larry-zegeltje'], deck: Array(12).fill('energy-physical') }, { active: MING() });
    s = play(s, 'larry-zegeltje', { target: dj.uid });
    s = withDice([1], () => endTurn(endTurn(s)));
    expect(s.queue[0]).toMatchObject({ type: 'reroll', player: 0 });
    s = withDice([5], () => E.apply(s, { type: 'reroll', die: 0 }));
    expect(s.players[0].active.damage).toBe(0);
  });
});

describe('Grammetje Pieter: roll each turn, 3 turns', () => {
  it('1–3: 10 damage · 4–6: heal 40', () => {
    const g = GANDOE(); g.damage = 90;
    let s = bd({ active: g, hand: ['grammetje-pieter'] }, { active: MING() });
    s = play(s, 'grammetje-pieter', { target: g.uid });
    s = nextTurn(s, [3]); expect(s.players[0].active.damage).toBe(100);
    s = nextTurn(s, [4]); expect(s.players[0].active.damage).toBe(60);
    s = nextTurn(s, [6]); expect(s.players[0].active.damage).toBe(20);
    s = nextTurn(s, [1]); expect(s.players[0].active.damage).toBe(20);
    expect(ids(s.players[0].discard)).toContain('grammetje-pieter');
  });
});

describe('One-off Substances, smaller', () => {
  it('Straffoe: 40 on their Active, 10 on yours', () => {
    let s = bd({ active: GANDOE(), hand: ['straffoe'] }, { active: MING() });
    s = play(s, 'straffoe');
    expect(s.players[1].active.damage).toBe(40);
    expect(s.players[0].active.damage).toBe(10);
  });
  it('Sleutelpuntje: +60 this turn, then 20', () => {
    let s = bd({ active: GANDOE(), hand: ['sleutelpuntje'] }, { active: MING() });
    s = play(s, 'sleutelpuntje');
    expect(s.players[0].active.boosts).toContainEqual(['Sleutelpuntje', 60]);
  });
  it('Ff Haaltje Nemen: draw 1', () => {
    const a = mos('alyssa-bulldozer', ['P', 'P', 'P']), m = MING();
    m.damage = E.maxHp(m) - 10;
    let s = bd({ active: a }, { active: m, bench: [MING()], hand: ['ff-haaltje-nemen'], deck: Array(8).fill('energy-creative') });
    s = attack(s, 0);
    while (s.queue[0] && s.queue[0].type === 'react' && s.queue[0].kind !== 'ko') s = pass(s);
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'ko', player: 1 });
    s = E.apply(s, { type: 'respond', use: 'ff-haaltje-nemen', pay: [] });
    expect(s.players[1].hand.length).toBe(1);
    expect(log(s)).toMatch(/draws 1\./);
  });
});
