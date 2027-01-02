// Bench v2: Michelle, Iron Tuk + Gandoe synergy (Gandalf, 19 Dec 2026: "make Michelle + Gandoe synergy a bit more useful").
// Ironman did +30 with a Gandoe until the kits of 24 Dec 2026; now it is a plain 50. Iron Tuk's 10 less also covers your Gandoes (once, however many Iron Tuks).
import { describe, it, expect } from 'vitest';
// 2 Jan 2027 (Gandalf): the 10 less only counts while a Michelle, Iron Tuk and a Gandoe are on the same side; new first attack Grote mond, same as Grinden.
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, attack } from './sets-load.mjs';

const FOE = () => mos('jeffrey-maple');   // Digital; attack 1 Bossen does 80
const tuk = () => mos('michelle-iron-tuk', ['P', 'P']);
/* Player 0's Active attacks player 1's Active. */
const hit = (s: any, idx = 0) => E.calcAttack(s, s.players[0].active, s.players[1].active, idx, { hits: 0 });
const part = (c: any, label: string) => { const p = c.parts.find(([l]: any) => l.indexOf(label) === 0); return p ? p[1] : undefined; };

describe('Ironman: 50, with or without a Gandoe (the kits of 24 Dec 2026)', () => {
  it.each([[[]], [['gandoe-destroyer']]])('bench %j', (bench: any) => {
    const c = hit(board({ active: tuk(), bench: bench.map((g: string) => mos(g)) }, { active: mos('dj-8020') }), 1);
    expect(c.parts[0]).toEqual(['Ironman', 50]);
    expect(part(c, 'Gandoe in play')).toBe(undefined);
  });
  it('the card says 50 and nothing else', () => {
    const a = E.def('michelle-iron-tuk').attacks[1];
    expect(a).toEqual({ name: 'Ironman', cost: ['P', '*'], damage: 50 });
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
  it.each([['no one on de Bank', []], ['another Mosje', ['alyssa-bulldozer']], ['a second Iron Tuk', ['michelle-iron-tuk']]])('Michelle without a Gandoe takes the full damage: %s', (_, bench: any) => {
    const c = taken(board({ active: tuk(), bench: bench.map((g: string) => mos(g)) }, { active: FOE() }));
    expect(part(c, 'Iron Tuk')).toBe(undefined);
  });
  it('a Gandoe on the other side does not count', () => {
    const c = taken(board({ active: tuk() }, { active: FOE(), bench: [mos('gandoe-destroyer')] }));
    expect(part(c, 'Iron Tuk')).toBe(undefined);
  });
  it('another Mosje next to Michelle and Gandoe takes the full damage', () => {
    const c = taken(board({ active: mos('alyssa-bulldozer'), bench: [tuk(), mos('gandoe-destroyer')] }, { active: FOE() }));
    expect(part(c, 'Iron Tuk')).toBe(undefined);
  });
  it('Michelle with a Gandoe on de Bank: 10 less', () => {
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
    expect(E.def('michelle-iron-tuk').ability).toBe('While you have a Gandoe in play, Michelle and your Gandoes take 10 less damage from attacks.');
  });
});

describe('Grote mond: 20 for 1 Energy, same as Grinden (Gandalf, 2 Jan 2027)', () => {
  const start = (discard: string[]) => {
    const s = board({ active: mos('michelle-iron-tuk', ['P']) }, { active: mos('dj-8020') });
    s.players[0].discard = discard.map((id, i) => ({ uid: 'dis' + i, id }));
    return s;
  };
  it('the card: Grinden with a Physical Energy, before Ironman', () => {
    const [a, b] = E.def('michelle-iron-tuk').attacks, g = E.def('cless-grinder').attacks[0];
    expect(a).toEqual({ ...g, name: 'Grote mond', cost: ['P'] });
    expect(b.name).toBe('Ironman');
  });
  it('does 20 and puts a Basic Energy from the discard pile on Michelle', () => {
    const s = attack(start(['gym', 'energy-physical']), 0);
    expect(s.players[1].active.damage).toBe(20);
    expect(s.players[0].active.energy.map((e: any) => e.id)).toEqual(['energy-physical', 'energy-physical']);
    expect(s.players[0].discard.map((c: any) => c.id)).toEqual(['gym']);
  });
  it('no Energy in the discard pile: just 20', () => {
    const s = attack(start(['gym']), 0);
    expect(s.players[1].active.damage).toBe(20);
    expect(s.players[0].active.energy).toHaveLength(1);
  });
  it('the bot uses it with 1 Energy', () => {
    const s = start(['energy-physical']);
    let t = s, a: any;
    for (let i = 0; i < 10; i++) { a = B.next(t, 0); if (!a || a.type === 'attack' || a.type === 'endTurn') break; t = E.apply(t, a); }
    expect(a).toMatchObject({ type: 'attack', index: 0 });
  });
});
