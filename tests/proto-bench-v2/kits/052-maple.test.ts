// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Autoclicker: his attacks don’t discard Energy from him', () => {
  const go = (id: string, tools: string[]) => attack(board({ active: mos(id, ['D', 'D', 'D'], 0, tools) }, { active: mos('jeffrey-strongman') }), 1);
  it('Bossen keeps all 3 Energy; without it 2 are left', () => {
    expect([go('jeffrey-maple', ['autoclicker']), go('jeffrey-maple', [])].map((s) => s.players[0].active.energy.length)).toEqual([3, 2]);
    expect(go('jeffrey-maple', ['autoclicker']).players[1].active.damage).toBe(80);
  });
  it('no draw at the end of the turn any more; text', () => {
    const s = E.apply(board({ active: mos('jeffrey-maple', [], 0, ['autoclicker']) }, { active: mos('jeffrey-strongman') }), { type: 'endTurn' });
    expect(s.players[0].hand).toHaveLength(0);
    expect(E.def('autoclicker').text).toBe("Attach to a Jeffrey. His attacks don't discard Energy from him.");
  });
});
