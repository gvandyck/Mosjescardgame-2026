// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Bong Hit Demolition: 1 Energy or 1 tool, you pick', () => {
  const field = (energy: string[], tools: string[]) => board({ active: mos('alyssa-bulldozer', ['P']), hand: ['bong-hit-demolition'] }, { active: mos('jeffrey-strongman', energy, 0, tools), bench: [mos('ming-natural')] });
  const hit = (s: any, uid?: string) => play(s, 'bong-hit-demolition', { target: s.players[1].active.uid, toolUid: uid, pay: [s.players[0].active.energy[0].uid] });
  it('the card you pick goes to their discard pile, the other stays', () => {
    const s = field(['P', 'P'], ['koksmes']), a = s.players[1].active;
    const e = hit(s, a.energy[1].uid), t = hit(s, a.tools[0].uid);
    expect([e.players[1].active.energy.length, e.players[1].active.tools.length, e.players[1].discard.map((c: any) => c.id)]).toEqual([1, 1, ['energy-physical']]);
    expect([t.players[1].active.energy.length, t.players[1].active.tools.length, t.players[1].discard.map((c: any) => c.id)]).toEqual([2, 0, ['koksmes']]);
    expect(log(e)).toMatch(/Bong Hit Demolition: .* loses Physical Energy/);
  });
  it('works with only Energy on them, and is off with nothing on any of them', () => {
    const s = field(['P'], []);
    expect(E.playInfo(s, 0, s.players[0].hand[0])).toMatchObject({ ok: true, targets: [s.players[1].active.uid], pickTool: true, pickEnergy: true });
    expect(hit(s).players[1].active.energy).toHaveLength(0);
    const none = field([], []);
    expect(E.playInfo(none, 0, none.players[0].hand[0]).reason).toBe('None of their Mosjes has a tool or Energy');
    expect(E.def('bong-hit-demolition').text).toBe('Target 1 opponent Mosje. Discard 1 Energy from it or destroy 1 tool attached to it.');
  });
  it('the bot takes the Energy that stops a big attack', () => {
    const s = board({ active: mos('alyssa-bulldozer', ['P', 'P', 'P', 'P']), hand: ['bong-hit-demolition'] }, { active: mos('gandoe-destroyer', ['P', 'P']), bench: [mos('ming-natural', [], 0, ['koksmes'])] });
    const a = B.piecieMove(s, 0);
    expect(a.target).toBe(s.players[1].active.uid);
    expect(s.players[1].active.energy.map((e: any) => e.uid)).toContain(a.toolUid);
  });
});
