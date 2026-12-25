// Bench v2 (Gandalf, 25 Dec 2026): E.apply can hand over the board after an attack, before the other player's turn starts.
// It is only for showing (js/ui/turn-hold.js), so it may never differ from what the real move did, and never change it.
import { describe, it, expect } from 'vitest';
// @ts-ignore: plain .mjs helper
import { E, B } from './sets-load.mjs';

describe('E.apply, onSwitch', () => {
  it('whole games: same turn, nothing drawn, and the real move continues from it', () => {
    let switches = 0;
    for (const seed of ['bs-1', 'bs-2', 'bs-3', 'bs-4']) {
      let s = E.newGame({ seed, names: ['a', 'b'], turnLimit: 0 });
      for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
        const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
        let mid: any = null;
        const n = E.apply(s, a, (b: any) => { expect(mid).toBeNull(); mid = b; });
        expect(JSON.stringify(n)).toBe(JSON.stringify(E.apply(s, a)));   // asking for it changes nothing
        if (mid) {
          switches++;
          expect(mid.turn).toBe(s.turn);
          expect(mid.current).toBe(s.current);
          expect(E.inMain(mid, 0) || E.inMain(mid, 1)).toBe(false);   // every button is off
          expect(n.log.slice(0, mid.log.length).map((l: any) => l.text)).toEqual(mid.log.map((l: any) => l.text));
          if (n.phase !== 'over') expect(n.turn).toBe(s.turn + 1);
        } else if (a.type !== 'endTurn' && n.phase !== 'over' && s.phase === 'main') expect(n.turn).toBe(s.turn);
        s = n;
      }
    }
    expect(switches).toBeGreaterThan(20);
  });

  it('End turn itself has nothing to wait for', () => {
    let s = E.newGame({ seed: 'bs-1', names: ['a', 'b'], turnLimit: 0 }), called = 0;
    while (s.phase === 'setup') s = E.apply(s, B.next(s, E.actor(s)));
    E.apply(s, { type: 'endTurn' }, () => { called++; });
    expect(called).toBe(0);
  });
});
