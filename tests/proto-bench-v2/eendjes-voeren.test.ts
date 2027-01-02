// Eendjes Voeren (Gandalf, 2 Jan 2027: "it shuld decrease over time, with a minimum since at a certai time eendjes are done being fed"):
// +60 in the turn it is played, 10 less after each turn, never under +20. Through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, handUid } from './sets-load.mjs';

const play = (s: any, id: string) => E.apply(s, { type: 'place', uid: handUid(s, s.current, id) });
const end = (s: any) => E.apply(s, { type: 'endTurn' });
const FOE = () => mos('jeffrey-strongman', [], -500);
const start = (hand: string[] = ['eendjes-voeren']) => board({ active: mos('tuk-healing-spirit', ['C', 'C']), hand }, { active: FOE() });
const plus = (s: any, p = 0) => { const q = E.calcAttack(s, s.players[p].active, s.players[1 - p].active, 0).parts.find((x: any) => x[0] === 'Eendjes Voeren'); return q ? q[1] : 0; };

describe('Eendjes Voeren: the ducks get full', () => {
  it('+60, then 10 less after each turn, and it stops at +20', () => {
    let s = play(start(), 'eendjes-voeren');
    const seen = [plus(s)];
    for (let i = 0; i < 6; i++) { s = end(s); seen.push(plus(s)); }
    expect(seen).toEqual([60, 50, 40, 30, 20, 20, 20]);
  });
  it('the attack itself does that damage', () => {
    let s = play(start(), 'eendjes-voeren');
    s = end(end(s));
    expect(E.apply(s, { type: 'attack', index: 0 }).players[1].active.damage).toBe(-500 + 30 + 40 + 20);   // Jeffrey is weak to Creative
  });
  it('a new copy over your own starts at +60 again', () => {
    let s = play(start(['eendjes-voeren', 'eendjes-voeren']), 'eendjes-voeren');
    s = end(end(s));
    expect(plus(s)).toBe(40);
    s = play(s, 'eendjes-voeren');
    expect([plus(s), s.players[0].discard.at(-1)]).toEqual([60, expect.objectContaining({ id: 'eendjes-voeren' })]);
  });
  it('it counts only for its owner; the other Places do not drop; a battle that was already going keeps +60', () => {
    let s = play(board({ active: mos('tuk-healing-spirit'), hand: ['eendjes-voeren'] }, { active: mos('michelle-iron-tuk') }), 'eendjes-voeren');
    expect(plus(end(s), 1)).toBe(0);   // their Michelle, your ducks (own side only, 2 Jan 2027)
    s = play(board({ active: mos('gandoe-destroyer'), hand: ['de-box'] }, { active: FOE() }), 'de-box');
    s = end(end(s));
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 0).parts).toContainEqual(['De Box', 30]);
    const old = board({ active: mos('tuk-healing-spirit') }, { active: FOE() }, { place: { uid: 'x', id: 'eendjes-voeren', owner: 0 } });
    expect(plus(old)).toBe(60);
  });
  it('the card says so, and the bot knows a fresh one is worth more than a full one', () => {
    expect(E.def('eendjes-voeren').text).toBe('Attacks by your Michelle do +60. After each turn, this is 10 less, down to +20.');
    let s = play(start(['eendjes-voeren', 'eendjes-voeren']), 'eendjes-voeren');
    const card = s.players[0].hand[0];
    expect(B.placeGain(s, 0, card)).toBe(0);
    s = end(end(s));
    expect(B.placeGain(s, 0, card)).toBe(20);
  });
});
