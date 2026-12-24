// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Stepchart (Chris, Widestance) is an ability', () => {
  const start = (deck = ['energy-physical', 'dumbbells', 'koksmes', 'mouse']) => board({ active: mos('jeffrey-strongman'), bench: [mos('chris-widestance')], deck }, { active: mos('jeffrey-strongman') });
  const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'stepchart');
  it('the top 3 back in the order you pick, from de Bank, once per turn, still your turn', () => {
    let s = start();
    const [a, b, c] = s.players[0].deck.map((x: any) => x.uid);
    s = E.apply(s, { type: 'ability', uid: key(s).uid, key: 'stepchart' });
    expect(s.queue[0]).toMatchObject({ kind: 'stepchart', options: [a, b, c] });
    s = choose(s, c);
    expect(s.queue[0]).toMatchObject({ kind: 'stepchart2', options: [a, b] });
    s = choose(s, b);
    expect(s.players[0].deck.map((x: any) => x.id)).toEqual(['koksmes', 'dumbbells', 'energy-physical', 'mouse']);
    expect([s.current, s.flow, key(s).ok]).toEqual([0, null, false]);
  });
  it('off with 0 or 1 card in the deck; one attack left', () => {
    expect([[], ['gym']].map((d) => key(start(d)).reason)).toEqual(['Not enough cards in your deck', 'Not enough cards in your deck']);
    const d = E.def('chris-widestance');
    expect(d.ability).toBe('Stepchart. Once during your turn: look at the top 3 cards of your deck. Put them back in any order.');
    expect(d.attacks.map((a: any) => a.name)).toEqual(['Full Combo']);
  });
});
