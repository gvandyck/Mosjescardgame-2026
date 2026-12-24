// Bench v2, the kits of 24 Dec 2026 (docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md), through the real engine.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B, mos, board, play, attack, choose, withDice, handUid, log } from '../sets-load.mjs';

describe('Circuit Zandvoort: switch a West on and off de Bank for free (Gandalf, 24 Dec 2026)', () => {
  const at = { place: { uid: 'pl', id: 'circuit-zandvoort', owner: 1 } };   // shared: also their Place
  const field = (active: string, bench: string[], energy: string[] = []) => board({ active: mos(active, energy), bench: bench.map((b) => mos(b)) }, { active: mos('jeffrey-strongman') }, at);
  const go = (s: any, i: number, pay: string[] = []) => E.apply(s, { type: 'retreat', target: s.players[0].bench[i].uid, pay });
  const act = (s: any) => s.players[0].active.id;

  it('a West out, a West in, as often as you like in one turn, and it is not your retreat', () => {
    let s = field('parkour-west', ['gandoe-destroyer', 'ming-natural']);
    for (let n = 0; n < 4; n++) { s = go(s, 0); expect(act(s)).toBe(n % 2 ? 'parkour-west' : 'gandoe-destroyer'); }
    expect([s.players[0].retreated, s.current]).toEqual([false, 0]);
    expect(log(s)).toMatch(/free at Circuit Zandvoort/);
  });
  it('an Active that is no West: only a West switches in for free, the other one costs the normal retreat', () => {
    const s = field('gandoe-destroyer', ['parkour-west', 'ming-natural'], ['P', 'P', 'P']);
    const info = E.retreatInfo(s, 0), [west, ming] = s.players[0].bench.map((m: any) => m.uid);
    expect(info.free).toEqual([west]);
    expect(info.targets).toEqual([west, ming]);
    expect(go(s, 0).players[0].active.id).toBe('parkour-west');
    const paid = go(s, 1, s.players[0].active.energy.slice(0, info.cost).map((e: any) => e.uid));
    expect([act(paid), paid.players[0].retreated, paid.players[0].bench[1].energy.length]).toEqual(['ming-natural', true, 3 - info.cost]);
    expect(E.retreatInfo(paid, 0)).toMatchObject({ ok: true, targets: [west], free: [west] });   // retreated already: the West still can
  });
  it('without Energy the West is the only one; without a West the Place does nothing', () => {
    const s = field('gandoe-destroyer', ['parkour-west', 'ming-natural']);
    expect(E.retreatInfo(s, 0).targets).toEqual([s.players[0].bench[0].uid]);
    expect(E.retreatInfo(field('gandoe-destroyer', ['ming-natural']), 0).ok).toBe(false);
    expect(E.def('circuit-zandvoort').text).toBe('During each player\'s turn, they may switch their Active with one of their Mosjes on de Bank for free, as often as they like, if one of the two is a West.');
  });
  it('Youri’s Beta draws once per turn, so switching is no endless draw', () => {
    let s = field('parkour-west', ['youri-speedrunner']);
    s.players[0].bench[0].tools = [{ uid: 'beta', id: 'youris-beta' }];
    for (let n = 0; n < 4; n++) s = go(s, 0);
    expect(s.players[0].hand).toHaveLength(1);
  });
  it('the bot switches when it helps and always finishes its turn', () => {
    let s = field('martin-precision-driver', ['parkour-west', 'fps-west', 'youri-speedrunner'], ['D']);
    s.players[0].bench[0].energy = [{ uid: 'q1', id: 'energy-physical' }, { uid: 'q2', id: 'energy-physical' }, { uid: 'q3', id: 'energy-physical' }];
    s.players[0].active.oleOn = s.turn;
    let moves = 0, switches = 0;
    while (s.current === 0 && moves < 40) { const a = B.next(s, 0) || { type: 'endTurn' }; if (a.type === 'retreat') switches++; s = E.apply(s, a); moves++; }
    expect(switches).toBeGreaterThan(0);
    expect(switches).toBeLessThanOrEqual(3);
    expect(moves).toBeLessThan(20);
  });
});
