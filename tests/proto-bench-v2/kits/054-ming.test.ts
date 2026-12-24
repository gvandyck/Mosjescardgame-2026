// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Zwoele Ming Power (attack): +40 after a Place this turn', () => {
  it('50, then 90', () => {
    let s = board({ active: mos('ming-natural', ['C', 'C', 'C']), hand: ['arcade'] }, { active: mos('dj-8020') });
    const total = () => E.attackInfo(s, 0)[1].calc.total;
    expect(total()).toBe(50);
    s = E.apply(s, { type: 'place', uid: handUid(s, 0, 'arcade') });
    expect(total()).toBe(90);
    expect(E.def('ming-natural').attacks[1].text).toBe('If you played a Place this turn: +40.');
  });
});
