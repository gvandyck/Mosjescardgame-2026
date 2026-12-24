// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('AZN Cless, The Wild Card and ChestPress', () => {
  it('Wild Card: 30 for each 4+', () => {
    const s = withDice([4, 6, 1], () => attack(board({ active: mos('azn-cless-wild-card', ['P', 'P', 'P']) }, { active: mos('jeffrey-strongman') }), 1));
    expect(s.players[1].active.damage).toBe(60);
    expect(E.def('azn-cless-wild-card').attacks[1]).toMatchObject({ damage: '30×', text: 'Roll 3 dice. 30 damage for each 4+.' });
  });
  it('ChestPress: +40 HP, Dumbbells still +20', () => {
    expect([['chestpress'], ['dumbbells'], ['chestpress', 'dumbbells']].map((t) => E.maxHp(mos('cless-teacher', [], 0, t)))).toEqual([130, 110, 150]);
    expect(E.def('chestpress').text).toBe('Attach to a Cless. He gets +40 HP.');
  });
});
