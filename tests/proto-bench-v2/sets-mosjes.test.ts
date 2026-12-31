// Bench v2: the 7 Mosjes of the sets plan (Gandalf, 9 Dec 2026), through the real engine: abilities and attacks.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');   // Physical: no weakness to Physical or Digital

describe('Alyssa, Fissa Fissa!', () => {
  it('Feestje 20; Tot De Ochtend 90 (29 Dec 2026, was 60) and 10 damage on Alyssa', () => {
    expect(attack(board({ active: mos('alyssa-fissa-fissa', ['P']) }, { active: JEFF() }), 0).players[1].active.damage).toBe(20);
    const s = attack(board({ active: mos('alyssa-fissa-fissa', ['P', 'P', 'P']) }, { active: JEFF() }), 1);
    expect([s.players[1].active.damage, s.players[0].active.damage]).toEqual([90, 10]);
  });
});

describe('AZN Cless, The Wild Card', () => {
  it('Benchpress 20; Wild Card: 3 dice, 30 for each 4+', () => {
    expect(attack(board({ active: mos('azn-cless-wild-card', ['P']) }, { active: JEFF() }), 0).players[1].active.damage).toBe(20);
    const s = withDice([4, 6, 1], () => attack(board({ active: mos('azn-cless-wild-card', ['P', 'P', 'P']) }, { active: JEFF() }), 1));
    expect(s.players[1].active.damage).toBe(60);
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

describe('FPS West', () => {
  it('+30 while a Coert is in play (19 Dec 2026, was +10); Flank 40 + 30 on de Bank (29 Dec 2026, was 20 + 20); Rush A 60', () => {
    const s = board({ active: mos('fps-west', ['D', 'D', 'D']) }, { active: JEFF(), bench: [mos('youri-speedrunner')] });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(60);
    s.players[0].bench = [mos('fps-coert')];
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(90);
    const f = attack(s, 0, { target: s.players[1].bench[0].uid });
    expect([f.players[1].active.damage, f.players[1].bench[0].damage]).toEqual([70, 30]);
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
  it('Dirigeren 30; Crescendo 50 + 20 per Piecie played this turn (max +80; 29 Dec 2026, was 30 + 10, max +40)', () => {
    const s = board({ active: mos('jisca-maestro', ['C', 'C', 'C']) }, { active: mos('ming-natural') });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 0).total).toBe(30);
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(50);
    s.players[0].piecesPlayed = 2;
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(90);
    s.players[0].piecesPlayed = 6;
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).total).toBe(130);
  });
  it('the count goes up when you play a Piecie and starts at 0 each turn', () => {
    let s = board({ active: mos('jisca-maestro', ['C']), hand: ['laat-me-chillen'] }, { active: JEFF() });
    s = withDice([1], () => play(s, 'laat-me-chillen'));
    expect(s.players[0].piecesPlayed).toBe(1);
    s = E.apply(s, { type: 'endTurn' });
    expect(s.players[1].piecesPlayed).toBe(0);
  });
});
