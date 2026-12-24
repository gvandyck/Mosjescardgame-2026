// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Alyssa, The Bulldozer: Charge! does +40 while she has 50 or more damage', () => {
  const c = (damage: number) => { const s = board({ active: mos('alyssa-bulldozer', ['P', 'P'], damage) }, { active: mos('jeffrey-strongman') }); return E.attackInfo(s, 0)[0].calc.total; };
  it('40 below 50 damage, 80 from 50 on', () => expect([c(40), c(50)]).toEqual([40, 80]));
  it('text', () => expect(E.def('alyssa-bulldozer').ability).toBe('While Alyssa has 50 or more damage on her, Charge! does +40.'));
});
