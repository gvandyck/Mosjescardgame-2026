// Bench v2: the 7 Mosjes of the sets plan (Gandalf, 9 Dec 2026), through the real engine: abilities and attacks.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');   // Physical: no weakness to Physical or Digital

describe('Alyssa, Fissa Fissa!', () => {
  it('when you play a Place she heals 10', () => {
    let s = board({ active: mos('alyssa-fissa-fissa', [], 30), hand: ['gym'] }, { active: JEFF() });
    s = E.apply(s, { type: 'place', uid: handUid(s, 0, 'gym') });
    expect(s.players[0].active.damage).toBe(20);
  });
  it('Feestje 20; Tot De Ochtend 60 and 10 damage on Alyssa', () => {
    expect(attack(board({ active: mos('alyssa-fissa-fissa', ['P']) }, { active: JEFF() }), 0).players[1].active.damage).toBe(20);
    const s = attack(board({ active: mos('alyssa-fissa-fissa', ['P', 'P', 'P']) }, { active: JEFF() }), 1);
    expect([s.players[1].active.damage, s.players[0].active.damage]).toEqual([60, 10]);
  });
});

describe('AZN Cless, The Wild Card', () => {
  it('Benchpress 20; Wild Card: 3 dice, 20 for each 4+', () => {
    expect(attack(board({ active: mos('azn-cless-wild-card', ['P']) }, { active: JEFF() }), 0).players[1].active.damage).toBe(20);
    const s = withDice([4, 6, 1], () => attack(board({ active: mos('azn-cless-wild-card', ['P', 'P', 'P']) }, { active: JEFF() }), 1));
    expect(s.players[1].active.damage).toBe(40);
  });
});

describe('Cless, The Teacher', () => {
  it('once during your turn: discard 1 to draw 1, or keep the hand', () => {
    let s = board({ active: mos('cless-teacher'), hand: ['gym', 'koksmes'] }, { active: JEFF() });
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'cless-teacher');
    expect(ab.ok).toBe(true);
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'cless-teacher' });
    s = choose(s, handUid(s, 0, 'gym'));
    expect(s.players[0].hand.map((c: any) => c.id).sort()).toEqual(['energy-physical', 'koksmes']);
    expect(E.abilities(s, 0).find((a: any) => a.key === 'cless-teacher').ok).toBe(false);
  });
  it('Overhoren 10 and draw 1; Proefwerk 50', () => {
    const s = attack(board({ active: mos('cless-teacher', ['C']) }, { active: mos('ming-natural') }), 0);
    expect(s.players[1].active.damage).toBe(10);
    expect(s.players[0].hand).toHaveLength(1);
    expect(attack(board({ active: mos('cless-teacher', ['C', 'C', 'C']) }, { active: mos('ming-natural') }), 1).players[1].active.damage).toBe(50);
  });
});

describe('Martin, Señor West', () => {
  it('Siësta removes 20 damage from him', () => {
    const s = attack(board({ active: mos('martin-senor-west', ['P'], 50) }, { active: JEFF() }), 0);
    expect([s.players[0].active.damage, s.players[1].active.damage]).toEqual([30, 0]);
  });
  it('¡Olé! 20, and the Defending Mosje can’t attack during their next turn (retreating ends it)', () => {
    const s = attack(board({ active: mos('martin-senor-west', ['P', 'P', 'P']) }, { active: mos('jeffrey-strongman', ['P']), bench: [mos('youri-speedrunner', ['D'])] }), 1);
    expect(s.players[1].active.damage).toBe(20);
    expect(s.current).toBe(1);
    expect(E.attackInfo(s, 1).every((x: any) => !x.ok && /Olé/.test(x.reason))).toBe(true);
    s.players[1].active.energy.push({ uid: 'r1', id: 'energy-physical' });
    const r = E.apply(s, { type: 'retreat', target: s.players[1].bench[0].uid, pay: [s.players[1].active.energy[0].uid, 'r1'] });
    expect(r.players[1].bench[0].oleOn).toBe(-1);
  });
});

describe('FPS West', () => {
  it('+30 while a Coert is in play (19 Dec 2026, was +10); Flank 20 + 10 on de Bank; Rush A 60', () => {
    const s = board({ active: mos('fps-west', ['D', 'D', 'D']) }, { active: JEFF(), bench: [mos('youri-speedrunner')] });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(60);
    s.players[0].bench = [mos('fps-coert')];
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(90);
    const f = attack(s, 0, { target: s.players[1].bench[0].uid });
    expect([f.players[1].active.damage, f.players[1].bench[0].damage]).toEqual([50, 10]);
  });
});

describe('Jisca, The Maestro', () => {
  it('once during your turn, after you play a Piecie: roll 1 die, 5–6: draw 1', () => {
    let s = board({ active: mos('jisca-maestro', ['C']), hand: ['super-saiyan-mos', 'laat-me-chillen'] }, { active: JEFF() });
    s = withDice([5], () => play(s, 'super-saiyan-mos'));
    expect(s.players[0].hand.map((c: any) => c.id).sort()).toEqual(['energy-physical', 'laat-me-chillen']);
    s = withDice([6], () => play(s, 'laat-me-chillen'));
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['energy-physical']);   // only once per turn
    let t = board({ active: mos('jisca-maestro'), hand: ['laat-me-chillen'] }, { active: JEFF() });
    t = withDice([4], () => play(t, 'laat-me-chillen'));
    expect(t.players[0].hand).toHaveLength(0);
  });
  it('Dirigeren 30; Crescendo 30 + 10 per Piecie played this turn (max +40)', () => {
    const s = board({ active: mos('jisca-maestro', ['C', 'C', 'C']) }, { active: mos('ming-natural') });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total).toBe(30);
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(30);
    s.players[0].piecesPlayed = 2;
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(50);
    s.players[0].piecesPlayed = 6;
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(70);
  });
  it('the count goes up when you play a Piecie and starts at 0 each turn', () => {
    let s = board({ active: mos('jisca-maestro', ['C']), hand: ['laat-me-chillen'] }, { active: JEFF() });
    s = withDice([1], () => play(s, 'laat-me-chillen'));
    expect(s.players[0].piecesPlayed).toBe(1);
    s = E.apply(s, { type: 'endTurn' });
    expect(s.players[1].piecesPlayed).toBe(0);
  });
});

describe('Coert, KasteLuck', () => {
  it('Lucky Pull: a Mosje or Special Energy on top may go into the hand; anything else stays', () => {
    let s = board({ active: mos('coert-kasteluck'), deck: ['youri-speedrunner', 'gym'] }, { active: JEFF() });
    const ab = E.abilities(s, 0).find((a: any) => a.key === 'lucky-pull');
    s = E.apply(s, { type: 'ability', uid: ab.uid, key: 'lucky-pull' });
    expect(s.queue[0]).toMatchObject({ kind: 'luckypull', optional: true });
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['youri-speedrunner']);
    let t = board({ active: mos('coert-kasteluck'), deck: ['gym'] }, { active: JEFF() });
    t = E.apply(t, { type: 'ability', uid: t.players[0].active.uid, key: 'lucky-pull' });
    expect(t.queue[0].options).toEqual([]);
    t = choose(t, null);
    expect(t.players[0].deck.map((c: any) => c.id)).toEqual(['gym']);
  });
  it('Pakje Openen: draw 2', () => {
    const s = attack(board({ active: mos('coert-kasteluck', ['P']) }, { active: JEFF() }), 0);
    expect(s.players[0].hand).toHaveLength(2);
    expect(s.players[1].active.damage).toBe(0);
  });
  it('God Pack: show the top 3, +20 for each Mosje or Special Energy, then to the bottom', () => {
    const s = board({ active: mos('coert-kasteluck', ['P', 'P', 'P']), deck: ['youri-speedrunner', 'coerts-bong', 'gym', 'energy-physical'] }, { active: JEFF() });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).range).toEqual([20, 80]);
    const t = attack(s, 1);
    expect(t.players[1].active.damage).toBe(60);
    expect(t.players[0].deck.map((c: any) => c.id)).toEqual(['energy-physical', 'youri-speedrunner', 'coerts-bong', 'gym']);
    expect(log(t)).toMatch(/God Pack shows/);
  });
});

describe('The bot uses the new Mosjes', () => {
  it('presses Lucky Pull and takes the card', () => {
    let s = board({ active: mos('coert-kasteluck'), deck: ['youri-speedrunner', 'gym'] }, { active: JEFF() });
    s.turn = 1;   // no attack yet: it looks for something else to do
    let a = B.next(s, 0);
    for (let i = 0; i < 4 && !(a.type === 'ability'); i++) { s = E.apply(s, a); a = B.next(s, 0); }
    expect(a).toMatchObject({ type: 'ability', key: 'lucky-pull' });
    s = E.apply(s, a);
    s = E.apply(s, B.next(s, 0));
    expect(s.players[0].hand.some((c: any) => c.id === 'youri-speedrunner')).toBe(true);
  });
});
