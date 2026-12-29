// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

const MING = () => mos('ming-natural');   // Creative: no weakness either way
describe('Draaitafels: 1 die of a Gandoe’s attack counts as a 6', () => {
  const dj = (dice: number[], tools = ['draaitafels'], id = 'gandoe-cloude-wizard', en = ['D', 'D', 'D']) =>
    withDice(dice, () => attack(board({ active: mos(id, en, 0, tools) }, { active: mos('youri-speedrunner', [], -200) }), id === 'dj-8020' ? 0 : 1));
  const per = E.ATTACK_DICE['Hocus Pocus'].per;
  it('text', () => expect(E.def('draaitafels').text).toBe('Attach to a Gandoe. When his attack rolls dice: 1 of those dice counts as a 6.'));
  it('a miss becomes a hit, without a question', () => {
    const s = dj([1, 2, 5]);
    expect(s.players[1].active.damage).toBe(-200 + 2 * per);
    expect(log(s)).toMatch(/Draaitafels: 1 die counts as a 6/);
  });
  it('it takes the worst die: three hits stay three', () => expect(dj([4, 5, 6]).players[1].active.damage).toBe(-200 + 3 * per));
  it('nothing without it', () => expect(dj([1, 2, 5], []).players[1].active.damage).toBe(-200 + per));
  it('Drop de Beat (DJ 80/20 is a Gandoe): one own hit is enough for 120', () => {
    let s = withDice([5, 2, 1], () => attack(board({ active: mos('dj-8020', ['C', 'C', 'C'], 0, ['draaitafels']) }, { active: MING() }), 0));
    expect(s.queue.map((q: any) => q.src || 'dj')).toEqual(['dj']);   // only DJ's own reroll
    s = E.apply(s, { type: 'reroll', die: null });
    expect(log(s)).toMatch(/= 120 damage/);
  });
  it('the preview starts at 1 hit, and the bot counts with it', () => {
    const s = board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D'], 0, ['draaitafels']) }, { active: mos('jeffrey-strongman') });
    expect(E.calcAttack(s, s.players[0].active, s.players[1].active, 1).range).toEqual([per, 3 * per]);
    expect(B.outlook(s, 0, s.players[0].active, s.players[1].active, 1).dmg).toBeCloseTo(2.375 * per);
  });
  it('not for a Piecie’s die', () => {
    const s = board({ active: mos('gandoe-cloude-wizard', ['D'], 50, ['draaitafels']), hand: ['kan-het'] }, { active: MING() });
    expect(withDice([1], () => play(s, 'kan-het', { target: s.players[0].active.uid })).players[0].active.damage).toBe(60);
  });
});
