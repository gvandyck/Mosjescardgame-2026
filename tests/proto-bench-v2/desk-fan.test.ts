// Bench v2 desktop battle (Gandalf, 18 Dec 2026, docs/proto-bench-v2/BATTLE-FACE-OFF.md): the maths of the fanned hand.
// Cards 230 px (Gandalf: "make the card hand a bit bigger"). Card i of N: t = i - (N-1)/2, x = t * 154 px, rotate = t * 7deg,
// sinks 24 + 12 t² px; past 6 cards the fan shrinks to stay ≤ 1000 px, clear of the bottom corners.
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
  it('uses the bigger cards: 230 px, a 154 px step, at most 1000 px wide', () => {
    expect({ ...UI.FAN }).toEqual({ STEP: 154, ROT: 7, ARC: 12, DROP: 24, CARD: 230, MAX_W: 1000 });
  });

  it('one card stands straight in the middle, 24 px below the edge', () => {
    expect(UI.fanSlot(0, 1)).toEqual({ x: 0, rot: 0, drop: 24, z: 1 });
  });

  it('five cards: 154 px apart, 7 degrees per step, an arc of 12 t² px', () => {
    expect(fan(5).map((f: any) => f.x)).toEqual([-308, -154, 0, 154, 308]);
    expect(fan(5).map((f: any) => f.rot)).toEqual([-14, -7, 0, 7, 14]);
    expect(fan(5).map((f: any) => f.drop)).toEqual([72, 36, 24, 36, 72]);
  });

  it('an even hand has no middle card: half steps either side of the centre', () => {
    expect(fan(4).map((f: any) => f.x)).toEqual([-231, -77, 77, 231]);
    expect(fan(4).map((f: any) => f.rot)).toEqual([-10.5, -3.5, 3.5, 10.5]);
    expect(fan(4)[0].drop).toBeCloseTo(24 + 12 * 1.5 * 1.5, 2);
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

  it('keeps the full 154 px step up to 6 cards', () => {
    expect(UI.fanSlot(1, 6).x - UI.fanSlot(0, 6).x).toBe(154);
    expect(UI.fanWidth(6)).toBe(5 * 154 + 230);
  });

  it('from 7 cards it shrinks, never wider than 1000 px', () => {
    for (let n = 7; n <= 15; n++) {
      expect(UI.fanWidth(n)).toBeLessThanOrEqual(1000.01);
      expect(UI.fanSlot(1, n).x - UI.fanSlot(0, n).x).toBeLessThan(154);
    }
    expect(UI.fanWidth(7)).toBeCloseTo(1000, 0);
  });

  it('a shrunk fan keeps its shape: turn and arc shrink with the step', () => {
    const f = fan(10), k = (1000 - 230) / 9 / 154;
    expect(f[9].rot).toBeCloseTo(4.5 * k * 7, 1);
    expect(f[9].drop).toBeCloseTo(24 + 12 * (4.5 * k) ** 2, 1);
  });
});
