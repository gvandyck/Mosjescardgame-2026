// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Dubbele Dosis: every die of your next attack roll counts as a 6', () => {
  const wiz = (hand: string[] = []) => board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D', 'D']), hand: ['dubbele-dosis', ...hand] }, { active: mos('coert-tech-savant'), hand: ['je-weet-niet'] });
  const dosis = (s: any) => play(s, 'dubbele-dosis', { pay: [s.players[0].active.energy[3].uid] });
  it('three 1s are three hits, the attack shows one number, and nobody is asked about a reroll', () => {
    let s = dosis(wiz());
    expect(E.attackInfo(s, 0)[1].calc.total).toBe(120);
    s.players[0].bench = [mos('dj-8020')]; s.players[1].active.energy = [{ uid: 'x1', id: 'energy-physical' }, { uid: 'x2', id: 'energy-physical' }];
    s = withDice([1, 1, 1], () => attack(s, 1));
    expect([s.players[1].active.damage, s.queue.length, s.current]).toEqual([120, 0, 1]);
    expect(log(s)).toMatch(/Dubbele Dosis: every die of Hocus Pocus counts as a 6/);
  });
  it('only the next roll, and Perfect stepchart counts it as every die 4+', () => {
    const s = dosis(wiz());
    s.players[0].active.hyperOn = s.turn; s.players[0].active.extraAttack = true;
    s.players[1].hand = [];
    const t = withDice([1, 1, 1], () => attack(s, 1));
    expect(t.players[0].dosisOn).toBe(-1);
    expect(E.attackInfo(t, 0)[1].calc.range).toEqual([0, 120]);
    expect(E.def('dubbele-dosis').text).toBe('This turn, every die in your next attack roll counts as a 6. No effect on Full Combo.');
  });
});
