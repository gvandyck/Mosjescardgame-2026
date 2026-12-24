// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Coert, KasteLuck', () => {
  it('God Pack: +30 for each Mosje or Special Energy in the top 3', () => {
    const s = board({ active: mos('coert-kasteluck', ['P', 'P', 'P']), deck: ['youri-speedrunner', 'coerts-bong', 'gym', 'energy-physical'] }, { active: mos('jeffrey-strongman') });
    expect(E.attackInfo(s, 0)[1].calc.range).toEqual([20, 110]);
    const t = attack(s, 1);
    expect(t.players[1].active.damage).toBe(80);
    expect(log(t)).toMatch(/2× \+30/);
    expect(E.def('coert-kasteluck').attacks[1].text).toBe('Show the top 3 cards of your deck: +30 for each Mosje or Special Energy among them (max +90). Put them on the bottom of your deck.');
  });
  const open = (deck: string[]) => attack(board({ active: mos('coert-kasteluck', ['P']), deck }, { active: mos('jeffrey-strongman') }), 0);
  it('Pakje Openen: 10 damage, 1 of the top 3 to the hand, the rest to the bottom, not shown to them', () => {
    let s = open(['gym', 'koksmes', 'jensen', 'energy-physical']);
    expect(s.players[1].active.damage).toBe(10);
    expect(s.queue[0]).toMatchObject({ kind: 'pakje-openen', player: 0, from: 'deck' });
    expect(s.queue[0].options).toHaveLength(3);
    s = choose(s, s.queue[0].options[1]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['koksmes']);
    expect(s.players[0].deck.map((c: any) => c.id)).toEqual(['energy-physical', 'gym', 'jensen']);
    expect(log(s)).toMatch(/Pakje Openen: .* puts 1 of the top 3 cards into the hand/);
    expect(log(s)).not.toMatch(/Koksmes/);
    expect(s.current).toBe(1);   // the turn ends after the pick
  });
  it('an empty deck: only the 10 damage', () => {
    const s = board({ active: mos('coert-kasteluck', ['P']) }, { active: mos('jeffrey-strongman') });
    s.players[0].deck = [];
    const t = attack(s, 0);
    expect([t.players[1].active.damage, t.current, t.queue.length]).toEqual([10, 1, 0]);
  });
  it('the bot picks the best card and keeps playing', () => {
    let s = open(['gym', 'boxing-gloves', 'energy-physical']);
    s = E.apply(s, B.answer(s, 0));
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['boxing-gloves']);
  });
});
