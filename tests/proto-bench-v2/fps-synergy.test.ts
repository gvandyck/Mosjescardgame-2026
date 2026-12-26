// Bench v2: FPS West + FPS Coert synergy (Gandalf, 19 Dec 2026: "do the same for FPS West + FPS Coert, make them synergize").
// FPS West's attacks do +30 (was +10) while a Coert is in play; FPS Coert's Headshot: bank-abilities.test.ts.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board } from './sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
const part = (c: any, label: string) => { const p = c.parts.find(([l]: any) => l.indexOf(label) === 0); return p ? p[1] : undefined; };

describe('FPS West: +30 while a Coert is in play', () => {
  const west = (bench: any[] = [], opp: any[] = []) => board({ active: mos('fps-west', ['D', 'D', 'D']), bench }, { active: JEFF(), bench: opp });
  const calc = (s: any) => E.calcAttack(s, s.players[0].active, s.players[1].active, 1, { hits: 0 });
  it('Rush A 60 alone, 90 with FPS Coert on de Bank', () => {
    expect(calc(west()).total).toBe(60);
    const c = calc(west([mos('fps-coert')]));
    expect([part(c, 'Coert in play'), c.total]).toEqual([30, 90]);
  });
  it('any Coert counts (Coert, The Hawaiian Tech Savant)', () => {
    expect(part(calc(west([mos('coert-tech-savant')])), 'Coert in play')).toBe(30);
  });
  it("the opponent's Coert does not count", () => {
    expect(part(calc(west([], [mos('fps-coert')])), 'Coert in play')).toBe(undefined);
  });
  it('ability text', () => {
    expect(E.def('fps-west').ability).toBe("While a Coert is in play: this Mosje's attacks do +30.");
  });
});
