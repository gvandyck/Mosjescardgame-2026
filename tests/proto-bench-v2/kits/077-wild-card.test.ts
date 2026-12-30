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
  // 30 Dec 2026, Gandalf: Glute Day is Cless's own card, ChestPress a general Physical one and "less strong".
  it('Glute Day: +40 HP, ChestPress +20, the same as Dumbbells', () => {
    expect([['glute-day'], ['chestpress'], ['dumbbells'], ['glute-day', 'chestpress']].map((t) => E.maxHp(mos('azn-cless-wild-card', [], 0, t)))).toEqual([140, 120, 120, 160]);
    expect(E.def('glute-day').text).toBe('Attach to a Cless. He gets +40 HP.');
    expect(E.def('chestpress')).toMatchObject({ number: 79, cost: 1, onlyType: 'Physical', text: 'Attach to a Physical Mosje. It gets +20 HP.' });
  });
  it('Glute Day goes on every Cless, ChestPress on every Physical Mosje', () => {
    const fits = (tool: string, id: string) => E.toolFits(mos(id), tool);
    expect(['azn-cless-wild-card', 'cless-teacher', 'cless-grinder', 'jeffrey-strongman'].map((id) => fits('glute-day', id))).toEqual([true, true, true, false]);
    expect(['azn-cless-wild-card', 'cless-teacher', 'cless-grinder', 'jeffrey-strongman'].map((id) => fits('chestpress', id))).toEqual([true, false, false, true]);
  });
  it('playing them from the hand raises the HP', () => {
    for (const [id, hp] of [['glute-day', 140], ['chestpress', 120]] as const) {
      const s = board({ active: mos('azn-cless-wild-card', ['P', 'P']), hand: [id] }, { active: mos('jeffrey-strongman') });
      const me = s.players[0].active, r = play(s, id, { target: me.uid, pay: [me.energy[0].uid] });
      expect([id, E.maxHp(r.players[0].active)]).toEqual([id, hp]);
    }
  });
});
