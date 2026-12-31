// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Alyssa, The Bulldozer: Charge! does +40 while she has 30 or more damage (29 Dec 2026, was 50)', () => {
  const c = (damage: number) => { const s = board({ active: mos('alyssa-bulldozer', ['P', 'P'], damage) }, { active: mos('jeffrey-strongman') }); return E.attackInfo(s, 0)[0].calc.total; };
  it('40 below 30 damage, 80 from 30 on', () => expect([c(20), c(30)]).toEqual([40, 80]));
  it('text', () => expect(E.def('alyssa-bulldozer').ability).toBe('While Alyssa has 30 or more damage on her, Charge! does +40.'));
  it('120 HP', () => expect(E.def('alyssa-bulldozer').hp).toBe(120));
});
