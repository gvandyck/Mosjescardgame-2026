// Bench v2 desktop battle (Gandalf, 18 Dec 2026, docs/proto-bench-v2/BATTLE-FACE-OFF.md): the maths of the fanned hand.
// Card i of N: t = i - (N-1)/2, x = t * 118 px, rotate = t * 7deg, sinks 44 + 9 t² px; past 7 cards the fan shrinks to stay ≤ 900 px.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ window: { UI: {} }, Math });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/ui/desk-fan.js'), 'utf8'), ctx, { filename: 'desk-fan.js' });
const UI = ctx.window.UI;
const fan = (n: number) => Array.from({ length: n }, (_, i) => UI.fanSlot(i, n));

describe('the fanned hand', () => {
  it('one card stands straight in the middle, 44 px below the edge', () => {
    expect(UI.fanSlot(0, 1)).toEqual({ x: 0, rot: 0, drop: 44, z: 1 });
  });

  it('five cards: 118 px apart, 7 degrees per step, an arc of 9 t² px', () => {
    expect(fan(5).map((f: any) => f.x)).toEqual([-236, -118, 0, 118, 236]);
    expect(fan(5).map((f: any) => f.rot)).toEqual([-14, -7, 0, 7, 14]);
    expect(fan(5).map((f: any) => f.drop)).toEqual([80, 53, 44, 53, 80]);
  });

  it('an even hand has no middle card: half steps either side of the centre', () => {
    expect(fan(4).map((f: any) => f.x)).toEqual([-177, -59, 59, 177]);
    expect(fan(4).map((f: any) => f.rot)).toEqual([-10.5, -3.5, 3.5, 10.5]);
    expect(fan(4)[0].drop).toBeCloseTo(44 + 9 * 1.5 * 1.5, 2);
  });

  it('is mirrored and stacks left to right (z-index rises)', () => {
    for (const n of [2, 3, 6, 9]) {
      const f = fan(n);
      f.forEach((c: any, i: number) => {
        expect(c.x).toBeCloseTo(-f[n - 1 - i].x, 2);
        expect(c.rot).toBeCloseTo(-f[n - 1 - i].rot, 2);
        expect(c.drop).toBeCloseTo(f[n - 1 - i].drop, 2);
        expect(c.z).toBe(i + 1);
      });
    }
  });

  it('keeps the full 118 px step up to 7 cards', () => {
    expect(UI.fanSlot(1, 7).x - UI.fanSlot(0, 7).x).toBe(118);
    expect(UI.fanWidth(7)).toBe(6 * 118 + 176);
  });

  it('past 7 cards it shrinks, never wider than 900 px', () => {
    for (let n = 8; n <= 15; n++) {
      expect(UI.fanWidth(n)).toBeLessThanOrEqual(900.01);
      expect(UI.fanSlot(1, n).x - UI.fanSlot(0, n).x).toBeLessThan(118);
    }
    expect(UI.fanWidth(8)).toBeCloseTo(900, 0);
  });

  it('a shrunk fan keeps its shape: turn and arc shrink with the step', () => {
    const f = fan(10), k = (900 - 176) / 9 / 118;
    expect(f[9].rot).toBeCloseTo(4.5 * k * 7, 1);
    expect(f[9].drop).toBeCloseTo(44 + 9 * (4.5 * k) ** 2, 1);
  });
});
