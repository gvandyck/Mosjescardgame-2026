// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Roast-boekje: 2 random cards', () => {
  const go = (n: number) => { const b = board({ active: mos('binti-sharp-tongue', ['C']), hand: ['roast-boekje'] }, { active: mos('jeffrey-strongman'), hand: Array(n).fill('mouse') }); return play(b, 'roast-boekje', { pay: [b.players[0].active.energy[0].uid] }); };
  it('discards 2, or what they have', () => {
    expect([3, 2, 1].map((n) => { const s = go(n); return [s.players[1].hand.length, s.players[1].discard.length]; })).toEqual([[1, 2], [0, 2], [0, 1]]);
    expect(E.def('roast-boekje').text).toBe('Play only with a Binti in play. Your opponent discards 2 random cards from their hand.');
  });
});
describe('Binti Brandt: 40, and 20 on de Bank', () => {
  it('hits both', () => {
    const s = attack(board({ active: mos('binti-sharp-tongue', ['C', 'C']) }, { active: mos('ming-natural'), bench: [mos('jeffrey-strongman')] }), 0);
    expect([s.players[1].active.damage, s.players[1].bench[0].damage]).toEqual([40, 20]);
    expect(E.def('binti-sharp-tongue').attacks[0].text).toBe("Also put 20 damage on one of your opponent's Mosjes on de Bank.");
  });
});
