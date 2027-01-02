// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Jeffrey, The Strongman: tools you attach to him cost 0', () => {
  const start = () => board({ active: mos('jeffrey-strongman'), bench: [mos('alyssa-bulldozer')], hand: ['jeffreys-plates', 'koksmes'] }, { active: mos('ming-natural') });
  const info = (s: any, id: string) => E.playInfo(s, 0, s.players[0].hand.find((c: any) => c.id === id));
  it('free on him, full price on anyone else', () => {
    let s = start();
    expect(info(s, 'koksmes')).toMatchObject({ ok: true, targets: [s.players[0].active.uid] });   // no Energy: not on Alyssa
    s = play(play(s, 'koksmes', { target: s.players[0].active.uid }), 'jeffreys-plates', { target: s.players[0].active.uid });
    expect(s.players[0].active.tools.map((t: any) => t.id)).toEqual(['koksmes', 'jeffreys-plates']);
    s.players[0].bench[0].energy = [{ uid: 'e1', id: 'energy-physical' }];
    s.players[0].active.tools.pop();   // he holds 2 (2 Jan 2027, was 3)
    s.players[0].hand = [{ uid: 'h1', id: 'dumbbells' }];
    expect(info(s, 'dumbbells').costs).toEqual({ [s.players[0].active.uid]: 0, [s.players[0].bench[0].uid]: 1 });
    expect(play(s, 'dumbbells', { target: s.players[0].active.uid }).players[0].bench[0].energy).toHaveLength(1);
  });
  it('another Jeffrey pays; text; 2 tools', () => {
    const s = board({ active: mos('jeffrey-maple'), hand: ['koksmes'] }, { active: mos('ming-natural') });
    expect(E.playInfo(s, 0, s.players[0].hand[0]).ok).toBe(false);
    expect(E.def('jeffrey-strongman').ability).toBe('Tools you attach to Jeffrey cost 0.');
    expect(E.toolLimit(mos('jeffrey-strongman'))).toBe(2);
  });
});
