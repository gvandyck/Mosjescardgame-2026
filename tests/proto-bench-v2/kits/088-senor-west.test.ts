// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Martin, Señor West', () => {
  const them = (energy: string[]) => ({ active: mos('jeffrey-strongman', energy) });
  it('¡Olé! 20, +40 when the Defending Mosje has 3 or more Energy; the lock stays', () => {
    const total = (e: string[]) => E.attackInfo(board({ active: mos('martin-senor-west', ['P', 'P', 'P']) }, them(e)), 0)[0].calc.total;
    expect([total([]), total(['P', 'P']), total(['P', 'P', 'P']), total(['P', 'turblow'])]).toEqual([20, 20, 60, 60]);   // Turblow counts as 2
    const s = attack(board({ active: mos('martin-senor-west', ['P', 'P', 'P']) }, them(['P', 'P', 'P'])), 0);
    expect(s.players[1].active.damage).toBe(60);
    expect(E.attackInfo(s, 1).every((x: any) => /Olé/.test(x.reason))).toBe(true);
  });
  it('Siësta: an ability on de Bank, 20 damage off, once per turn, and he only has ¡Olé! left', () => {
    let s = board({ active: mos('jeffrey-strongman'), bench: [mos('martin-senor-west', [], 50)] }, them([]));
    const ab = () => E.abilities(s, 0).find((a: any) => a.key === 'siesta');
    expect(ab()).toMatchObject({ ok: true, short: 'Siësta' });
    s = E.apply(s, { type: 'ability', uid: ab().uid, key: 'siesta' });
    expect(s.players[0].bench[0].damage).toBe(30);
    expect([ab().ok, s.current, s.flow]).toEqual([false, 0, null]);
    expect(E.def('martin-senor-west').attacks.map((a: any) => a.name)).toEqual(['¡Olé!']);
    expect(E.def('martin-senor-west').ability).toBe('Siësta. Once during your turn, while Martin is on de Bank: remove 20 damage from him.');
  });
  it('off as the Active and when he has no damage', () => {
    const why = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'siesta').reason;
    expect(why(board({ active: mos('martin-senor-west', [], 50) }, them([])))).toBe('Only on de Bank');
    expect(why(board({ active: mos('jeffrey-strongman'), bench: [mos('martin-senor-west')] }, them([])))).toBe('Martin has no damage');
  });
});
