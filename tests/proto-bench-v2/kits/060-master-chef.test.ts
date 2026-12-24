// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Even Prepjes is an ability', () => {
  const start = (deck: string[]) => board({ active: mos('jeffrey-strongman'), bench: [mos('ronald-master-chef')], deck }, { active: mos('jeffrey-strongman') });
  const key = (s: any) => E.abilities(s, 0).find((a: any) => a.key === 'even-prepjes');
  const press = (s: any) => E.apply(s, { type: 'ability', uid: key(s).uid, key: 'even-prepjes' });
  it('pick a Ronald Kip or Kannetje Melk: into the hand, shown, once per turn, still your turn', () => {
    let s = press(start(['gym', 'ronald-kip', 'kannetje-melk', 'fles-fireman']));
    expect(s.queue[0].options.map((u: string) => s.players[0].deck.find((c: any) => c.uid === u).id)).toEqual(['ronald-kip', 'kannetje-melk']);
    s = choose(s, s.queue[0].options[1]);
    expect(s.players[0].hand.map((c: any) => c.id)).toEqual(['kannetje-melk']);
    expect(s.players[0].deck).toHaveLength(3);
    expect(log(s)).toMatch(/Even Prepjes finds Kannetje Melk/);
    expect([s.current, s.flow, key(s).ok]).toEqual([0, null, false]);
  });
  it('off when neither is in the deck; the card has one attack left', () => {
    expect(key(start(['gym'])).reason).toBe('No Ronald Kip or Kannetje Melk in your deck');
    const d = E.def('ronald-master-chef');
    expect(d.ability).toBe('Even Prepjes. Once during your turn: search your deck for a Ronald Kip or Kannetje Melk, show it and put it into your hand. Shuffle your deck.');
    expect(d.attacks.map((a: any) => a.name)).toEqual(['Koekenpan Klap']);
  });
});
