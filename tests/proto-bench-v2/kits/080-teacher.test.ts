// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Proefwerk: 50, +10 for each card in your hand (max +40)', () => {
  it('0, 2, 4 and 6 cards', () => {
    const total = (n: number) => { const s = board({ active: mos('cless-teacher', ['C', 'C', 'C']), hand: Array(n).fill('gym') }, { active: mos('ming-natural') }); return E.attackInfo(s, 0)[1].calc.total; };
    expect([0, 2, 4, 6].map(total)).toEqual([50, 70, 90, 90]);
    expect(E.def('cless-teacher').attacks[1]).toMatchObject({ damage: '50+', text: '+10 for each card in your hand (max +40).' });
  });
});
