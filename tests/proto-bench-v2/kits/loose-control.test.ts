// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Warm Kannetje Melk: 30 damage and no attack at all', () => {
  const go = () => { const s = board({ active: mos('alyssa-bulldozer', ['P', 'P']), hand: ['warm-kannetje-melk'] }, { active: mos('jeffrey-strongman', ['P', 'P', 'P', 'P']), bench: [mos('ming-natural')] });
    return play(s, 'warm-kannetje-melk', { pay: s.players[0].active.energy.map((e: any) => e.uid) }); };
  it('their next turn only, and the reason names the card', () => {
    let s = E.apply(go(), { type: 'endTurn' });
    expect(s.players[1].active.damage).toBe(30);
    expect(E.attackInfo(s, 1).map((a: any) => a.reason)).toEqual(['Warm Kannetje Melk: can’t attack this turn', 'Warm Kannetje Melk: can’t attack this turn']);
    s = E.apply(E.apply(s, { type: 'endTurn' }), { type: 'endTurn' });
    expect(E.attackInfo(s, 1)[1].reason).not.toMatch(/Melk/);
    expect(E.def('warm-kannetje-melk').text).toBe("Put 30 damage on your opponent's Active. It can't attack during your opponent's next turn.");
  });
});
describe('Nog Niet Klaar: no damage from that attack, and 60 off', () => {
  it('stays in, heals 60, and Brander has nothing to answer', () => {
    let s = board({ active: mos('jeffrey-strongman', ['P', 'P', 'P']) }, { active: mos('gandoe-destroyer', ['P', 'P'], 100), hand: ['nog-niet-klaar', 'aansteker', 'gym'] });   // 10 HP left
    s = attack(s, 1);
    expect(s.queue[0]).toMatchObject({ type: 'react', kind: 'lethal' });
    s = E.apply(s, { type: 'respond', use: 'nog-niet-klaar', pay: B.pickPayment(s, 1, 1, 'all'), toss: [handUid(s, 1, 'gym')] });
    expect(s.players[1].active.energy).toHaveLength(1);   // 1 Energy and 1 card (Gandalf, 2 Jan 2027; was 2 Energy)
    expect(s.players[1].hand.map((c: any) => c.id)).not.toContain('gym');
    expect([s.players[1].active.damage, s.players[0].ko.length, s.queue.length, s.current]).toEqual([40, 0, 0, 1]);
    expect(log(s)).toMatch(/but Nog Niet Klaar: Gandoe takes no damage and heals 60/);
    expect(E.def('nog-niet-klaar').text).toBe('Discard 1 card from your hand to play this. When your Active would be Knocked Out by an attack: it takes no damage from that attack. Remove 60 damage from it.');
  });
});
