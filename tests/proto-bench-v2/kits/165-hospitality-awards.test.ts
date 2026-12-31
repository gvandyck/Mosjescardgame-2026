// Bench v2, Hospitality Awards (31 Dec 2026): Ming's own Energy. +30 while a Place is in play. Through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board } from '../sets-load.mjs';

const tank = () => mos('jeffrey-strongman');
const field = (energy: string[], place: string | null, id = 'ming-natural') =>
  board({ active: mos(id, energy) }, { active: tank() }, place ? { place: { uid: 'pl', id: place, owner: 1 } } : {});
const part = (s: any, i = 0) => (E.calcAttack(s, s.players[0].active, s.players[1].active, i).parts.find((p: any) => p[0] === 'Hospitality Awards') || [0, 0])[1];

describe('Hospitality Awards', () => {
  it('a Ming does +30 while any Place is in play, also theirs; without a Place nothing', () => {
    expect([part(field(['hospitality-awards'], 'arcade')), part(field(['hospitality-awards'], null)), part(field(['C'], 'arcade'))]).toEqual([30, 0, 0]);
  });
  it('two of them still give +30 once, as Shadowboxen', () => { expect(part(field(['hospitality-awards', 'hospitality-awards'], 'arcade'))).toBe(30); });
  it('goes on a Ming only, and at most 2 in a deck', () => {
    const s = board({ active: mos('ronald-master-chef'), bench: [mos('ming-natural')], hand: ['hospitality-awards'] }, { active: tank() });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).targets).toEqual([s.players[0].bench[0].uid]);
    expect(E.def({ id: 'hospitality-awards' })).toMatchObject({ number: 165, limit: 2, text: 'Attach only to a Ming. While this is attached and a Place is in play: his attacks do +30.' });
  });
  it('the most he can do: Zwoele Ming Power with Instant Dining played this turn is 150', () => {
    const s = field(['hospitality-awards', 'C', 'C'], 'instant-dining'); s.players[0].placed = true;
    const calc = E.calcAttack(s, s.players[0].active, s.players[1].active, 1), weak = (calc.parts.find((p: any) => p[0] === 'weak') || [0, 0])[1];
    expect(calc.total - weak).toBe(150);
  });
});
