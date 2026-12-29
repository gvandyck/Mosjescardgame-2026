// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

const JEFF = () => mos('jeffrey-strongman');
describe('Hocus Pocus: 40 for each 4+ (30 Dec 2026, was 30)', () => {
  it('2 hits = 80, and the card says so', () => {
    const s = withDice([4, 1, 6], () => attack(board({ active: mos('gandoe-cloude-wizard', ['D', 'D', 'D']) }, { active: JEFF() }), 1));
    expect(s.players[1].active.damage).toBe(80);
    const atk = E.def('gandoe-cloude-wizard').attacks[1];
    expect(atk.damage).toBe('40×');
    expect(atk.text).toBe('Roll 3 dice. 40 damage for each 4+.');
  });
});
describe('MagicPrompt: any card, for 1 Energy', () => {
  const start = () => board({ active: mos('dj-8020', ['C']), hand: ['magicprompt'], deck: ['energy-physical', 'energy-physical', 'koksmes', 'gandoe-destroyer', 'jensen'] }, { active: JEFF() });
  it('one of each card to pick from, Mosjes first', () => {
    const b = start(), s = play(b, 'magicprompt', { pay: [b.players[0].active.energy[0].uid] });
    const q = s.queue[0];
    expect(q).toMatchObject({ type: 'choose', kind: 'magicprompt' });
    expect(q.options.map((u: string) => s.players[0].deck.find((c: any) => c.uid === u).id)).toEqual(['gandoe-destroyer', 'koksmes', 'jensen', 'energy-physical']);
  });
  it('the card goes into the hand, the deck is shuffled, and the log does not say which card', () => {
    const b = start();
    let s = play(b, 'magicprompt', { pay: [b.players[0].active.energy[0].uid] });
    s = choose(s, s.queue[0].options[0]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['gandoe-destroyer']);
    expect(s.players[0].deck).toHaveLength(4);
    expect(s.players[0].active.energy).toHaveLength(0);
    expect(log(s)).toMatch(/MagicPrompt: .* puts 1 card from the deck into the hand/);
    expect(log(s)).not.toMatch(/Destroyer/);
  });
});
