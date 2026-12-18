// Bench v2: Michelle, Iron Tuk + Gandoe synergy (Gandalf, 19 Dec 2026: "make Michelle + Gandoe synergy a bit more useful").
// Ironman does +30 while you have a Gandoe in play; Iron Tuk's 10 less also covers your Gandoes (once, however many Iron Tuks).
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board } from './sets-load.mjs';

const FOE = () => mos('jeffrey-maple');   // Digital; attack 1 Bossen does 80
const tuk = () => mos('michelle-iron-tuk', ['P', 'P']);
/* Player 0's Active attacks player 1's Active. */
const hit = (s: any, idx = 0) => E.calcAttack(s, s.players[0].active, s.players[1].active, idx, { hits: 0 });
const part = (c: any, label: string) => { const p = c.parts.find(([l]: any) => l.indexOf(label) === 0); return p ? p[1] : undefined; };

describe('Ironman: +30 with a Gandoe in play', () => {
  it('30 alone', () => {
    const c = hit(board({ active: tuk() }, { active: mos('cless-grinder') }));
    expect(part(c, 'Gandoe in play')).toBe(undefined);
    expect(c.parts[0]).toEqual(['Ironman', 30]);
  });
  ['gandoe-destroyer', 'gandoe-cloude-wizard', 'dj-8020'].forEach((g) => it('60 with ' + g + ' on de Bank', () => {
    const c = hit(board({ active: tuk(), bench: [mos(g)] }, { active: mos('cless-grinder') }));
    expect(part(c, 'Gandoe in play')).toBe(30);
    expect(c.total - (part(c, 'weak') || 0)).toBe(60);
  }));
  it('a Gandoe on the opponent\'s side does not count', () => {
    const c = hit(board({ active: tuk() }, { active: mos('cless-grinder'), bench: [mos('gandoe-destroyer')] }));
    expect(part(c, 'Gandoe in play')).toBe(undefined);
  });
  it('card text says 30+ and names the Gandoe', () => {
    const a = E.def('michelle-iron-tuk').attacks[0];
    expect(a.damage).toBe('30+');
    expect(a.text).toBe('If you have a Gandoe in play: +30.');
  });
});

describe('Iron Tuk shields your Gandoes', () => {
  /* Player 1 (Jeffrey) attacks player 0's Active. */
  const taken = (s: any) => E.calcAttack(s, s.players[1].active, s.players[0].active, 1, { hits: 0 });
  it('a Gandoe takes 10 less with Iron Tuk in play (Bank)', () => {
    const c = taken(board({ active: mos('gandoe-destroyer'), bench: [tuk()] }, { active: FOE() }));
    expect(part(c, 'Iron Tuk')).toBe(-10);
  });
  it('no Iron Tuk, no cut', () => {
    const c = taken(board({ active: mos('gandoe-destroyer') }, { active: FOE() }));
    expect(part(c, 'Iron Tuk')).toBe(undefined);
  });
  it('the opponent\'s Iron Tuk does not shield your Gandoe', () => {
    const c = taken(board({ active: mos('gandoe-destroyer') }, { active: FOE(), bench: [tuk()] }));
    expect(part(c, 'Iron Tuk')).toBe(undefined);
  });
  it('two Iron Tuks: still 10 less, not 20', () => {
    const c = taken(board({ active: mos('gandoe-destroyer'), bench: [tuk(), tuk()] }, { active: FOE() }));
    expect(c.parts.filter(([l]: any) => l.indexOf('Iron Tuk') === 0).map((p: any) => p[1])).toEqual([-10]);
  });
  it('Michelle herself: still 10 less', () => {
    const c = taken(board({ active: tuk(), bench: [mos('gandoe-destroyer')] }, { active: FOE() }));
    expect(part(c, 'Iron Tuk')).toBe(-10);
  });
  it('stacks with Bowie & Stormey: 10 + 30 = 40 less', () => {
    const c = taken(board({ active: mos('gandoe-destroyer', [], 0, ['bowie-stormey']), bench: [tuk()] }, { active: FOE() }));
    expect([part(c, 'Iron Tuk'), part(c, 'Bowie')]).toEqual([-10, -30]);
    const plain = taken(board({ active: mos('gandoe-destroyer') }, { active: FOE() }));
    expect(plain.total - c.total).toBe(Math.min(40, plain.total));
  });
  it('ability text', () => {
    expect(E.def('michelle-iron-tuk').ability).toBe('Michelle and your Gandoes take 10 less damage from attacks.');
  });
});
