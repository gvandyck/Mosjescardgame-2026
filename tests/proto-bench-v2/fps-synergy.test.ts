// Bench v2: FPS West + FPS Coert synergy (Gandalf, 19 Dec 2026: "do the same for FPS West + FPS Coert, make them synergize").
// FPS West's attacks do +30 (was +10) while a Coert is in play; FPS Coert's Headshot puts 50 (not 30) while a West is in play.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, attack } from './sets-load.mjs';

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

describe('FPS Coert: Headshot puts 50 while a West is in play', () => {
  const coert = (bench: any[] = []) => board({ active: mos('fps-coert', ['D', 'D']), bench }, { active: JEFF(), bench: [mos('youri-speedrunner')] });
  it('30 alone', () => {
    expect(attack(coert(), 0).players[1].bench[0].damage).toBe(30);
  });
  it('50 with FPS West on de Bank, and the log says 50', () => {
    const s = attack(coert([mos('fps-west')]), 0);
    expect(s.players[1].bench[0].damage).toBe(50);
    expect(s.log.map((l: any) => l.text).join('\n')).toContain('takes 50 damage');
  });
  it('any West counts (Parkour West)', () => {
    expect(attack(coert([mos('parkour-west')]), 0).players[1].bench[0].damage).toBe(50);
  });
  it('E.headshotN is what the bot and the bench-pick prompt use', () => {
    const s0 = coert(), s1 = coert([mos('fps-west')]);
    expect([E.headshotN(s0, 0), E.headshotN(s1, 0)]).toEqual([30, 50]);
    const v = (s: any) => B.attackValue(s, 0, E.attackInfo(s, 0)[0]);
    expect(v(s1) - v(s0)).toBe(20);
  });
  it('ability text', () => {
    expect(E.def('fps-coert').ability).toBe('While a West is in play: Headshot puts 50 damage instead of 30.');
  });
});
