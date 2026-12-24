// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Late Night clicks: attach 1 Basic Energy from your discard pile', () => {
  const go = (discard: string[], id = 'cless-grinder') => {
    const s = board({ active: mos(id), hand: ['late-night-clicks'] }, { active: mos('jeffrey-strongman') });
    s.players[0].discard = discard.map((x, i) => ({ uid: 'd' + i, id: x }));
    return E.apply(s, { type: 'attach', uid: handUid(s, 0, 'late-night-clicks'), target: s.players[0].active.uid });
  };
  it('any Cless; only a Basic Energy; no card drawn', () => {
    ['cless-grinder', 'cless-teacher'].forEach((id) => {
      const s = go(['gym', 'shadowboxen', 'energy-digital'], id);
      expect(s.players[0].active.energy.map((e: any) => e.id)).toEqual(['late-night-clicks', 'energy-digital']);
      expect(s.players[0].discard.map((c: any) => c.id)).toEqual(['gym', 'shadowboxen']);
      expect(s.players[0].hand).toHaveLength(0);
    });
  });
  it('nothing in the discard pile: only itself; text', () => {
    expect(go(['gym']).players[0].active.energy).toHaveLength(1);
    expect(E.def('late-night-clicks').text).toBe('Attach only to a Cless. When you attach this: attach 1 Basic Energy from your discard pile to him.');
  });
});
