// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Checklist is an ability: draw 1', () => {
  const start = (deck = ['mouse', 'keyboard']) => board({ active: mos('jeffrey-strongman'), bench: [mos('flightsim-coert')], deck }, { active: mos('jeffrey-strongman') });
  const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'checklist');
  it('from de Bank, once per turn, still your turn', () => {
    let s = start();
    s = E.apply(s, { type: 'ability', uid: key(s).uid, key: 'checklist' });
    expect([s.players[0].hand.length, s.current, s.flow]).toEqual([1, 0, null]);
    expect(key(s)).toMatchObject({ ok: false, reason: 'Already used this turn' });
    expect(key(start([]))).toMatchObject({ ok: false, reason: 'Your deck is empty' });
  });
  it('the card', () => {
    expect(E.def('flightsim-coert').ability).toBe('Checklist. Once during your turn: draw 1.');
    expect(E.def('flightsim-coert').attacks.map((a: any) => a.name)).toEqual(['Butter Landing']);
  });
});
