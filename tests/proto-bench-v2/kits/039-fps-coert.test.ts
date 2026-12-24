// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Headshot: 20, and 30 on de Bank', () => {
  const go = (bench: any[] = []) => attack(board({ active: mos('fps-coert', ['D', 'D']), bench }, { active: mos('jeffrey-strongman'), bench: [mos('youri-speedrunner')] }), 0).players[1];
  it('hits both; 50 on de Bank with a West', () => {
    expect([go().active.damage, go().bench[0].damage]).toEqual([20, 30]);
    expect([go([mos('parkour-west')]).active.damage, go([mos('parkour-west')]).bench[0].damage]).toEqual([20, 50]);
    expect(E.def('fps-coert').attacks[0]).toMatchObject({ damage: 20, text: "Also put 30 damage on one of your opponent's Mosjes on de Bank." });
  });
});
