// Bench v2: DJ 80/20's Drop de Beat (Gandalf, 19 Dec 2026): "Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10."
// A big hit or a miss; DJ's own reroll and Draaitafels can save a bad roll. Through the real engine, dice forced.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, mos, board, attack, withDice, log } from './sets-load.mjs';

const MING = () => mos('ming-natural');   // Creative vs Creative: no weakness
const lastHit = (s: any) => s.log.map((l: any) => l.text).filter((t: string) => /^Drop de Beat/.test(t) && /damage to/.test(t)).pop();

describe('DJ 80/20: Drop de Beat', () => {
  it('card text: 10/90, roll 3 dice, 2 or more 4+ = 90, otherwise 10', () => {
    const atk = E.def('dj-8020').attacks[0];
    expect(atk).toMatchObject({ name: 'Drop de Beat', cost: ['C', '*', '*'], damage: '10/90', text: 'Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10.' });
  });
  it('preview shows a range 10–90', () => {
    const s = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: MING() });
    expect(E.attackInfo(s, 0)[0].calc.range).toEqual([10, 90]);
  });
  it('2 hits → 90', () => {
    const b = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: MING() });
    const s = withDice([4, 6, 1], () => attack(b, 0));
    // DJ's own reroll is offered; keep the dice.
    const t = E.apply(s, { type: 'reroll', die: null });
    expect(lastHit(t)).toMatch(/= 90 damage/);
    expect(lastHit(t)).toMatch(/2× 4\+/);
  });
  it('1 hit → 10', () => {
    const b = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: MING() });
    let s = withDice([4, 2, 1], () => attack(b, 0));
    s = E.apply(s, { type: 'reroll', die: null });
    expect(lastHit(s)).toMatch(/= 10 damage/);
    expect(s.players[1].active.damage).toBe(10);
  });
  it('1 hit + DJ rerolls a miss into a 4+ → 90', () => {
    const b = board({ active: mos('dj-8020', ['C', 'C', 'C']) }, { active: MING() });
    let s = withDice([5, 2, 1], () => attack(b, 0));
    expect(s.queue[0]).toMatchObject({ type: 'reroll', player: 0 });
    s = withDice([6], () => E.apply(s, { type: 'reroll', die: 1 }));
    expect(log(s)).toMatch(/DJ 80\/20 rolls the 2 again: 6/);
    expect(lastHit(s)).toMatch(/= 90 damage/);
  });
  it('Draaitafels gives a second reroll on Drop de Beat', () => {
    const b = board({ active: mos('dj-8020', ['C', 'C', 'C'], 0, ['draaitafels']) }, { active: MING() });
    let s = withDice([5, 2, 1], () => attack(b, 0));
    expect(s.queue.map((q: any) => q.type + ':' + (q.src || 'dj'))).toEqual(['reroll:dj', 'reroll:draaitafels']);
    s = withDice([3], () => E.apply(s, { type: 'reroll', die: 1 }));   // DJ misses again
    expect(s.queue[0]).toMatchObject({ type: 'reroll', src: 'draaitafels' });
    s = withDice([4], () => E.apply(s, { type: 'reroll', die: 2 }));   // Draaitafels saves it
    expect(log(s)).toMatch(/Draaitafels rolls the 1 again: 4/);
    expect(lastHit(s)).toMatch(/= 90 damage/);
  });
});
