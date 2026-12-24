// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Alyssa, Fissa Fissa!: heals 30 when you play a Place', () => {
  it('30, also from de Bank; not when they play one', () => {
    let s = board({ active: mos('jeffrey-strongman'), bench: [mos('alyssa-fissa-fissa', [], 40)], hand: ['gym'] }, { active: mos('alyssa-fissa-fissa', [], 40) });
    s = E.apply(s, { type: 'place', uid: handUid(s, 0, 'gym') });
    expect([s.players[0].bench[0].damage, s.players[1].active.damage]).toEqual([10, 40]);
    expect(E.def('alyssa-fissa-fissa').ability).toBe('When you play a Place: remove 30 damage from Alyssa.');
  });
});
