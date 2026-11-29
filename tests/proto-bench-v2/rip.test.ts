// Bench v2 prototype: the Eclipse booster rip maths (js/eclipse/geom.js). Plain browser script, loaded into a vm context.
// The browser half (drag, spring-back, deal, reduced motion) is in packs.spec.js.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(__dirname, '../../prototypes/bench-v2');
const ctx: any = vm.createContext({ Math });
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/eclipse/geom.js'), 'utf8'), ctx, { filename: 'geom.js' });
const G = ctx.MosjesRipGeom;

/* A repeatable rng for the tear. */
function seeded(s: number) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

describe('Eclipse pack outline', () => {
  const o = G.outline();
  it('has 40 teeth on the outer edge of both crimps, 0.55% deep', () => {
    expect(o.filter((p: number[]) => p[1] === 0)).toHaveLength(40);
    expect(o.filter((p: number[]) => p[1] === 100)).toHaveLength(40);
    expect(o.filter((p: number[]) => p[1] === 0.55 || p[1] === 99.45).length).toBeGreaterThanOrEqual(80);
  });
  it('pinches the sides 1.5% just inside each crimp, easing to 0 by 30% / 70%', () => {
    expect(G.inset(8.21)).toBeCloseTo(1.5, 2);
    expect(G.inset(91.79)).toBeCloseTo(1.5, 2);
    expect(G.inset(30)).toBe(0);
    expect(G.inset(50)).toBe(0);
    expect(G.inset(70)).toBe(0);
    expect(G.inset(5)).toBe(0);   // the crimps are not pinched
    expect(G.inset(20)).toBeGreaterThan(0);
    expect(G.inset(20)).toBeLessThan(1.5);
  });
  it('has the tear notch on the left edge: a V-cut to x 3.6% at y 10%', () => {
    const i = o.findIndex((p: number[]) => p[0] === 3.6 && p[1] === 10);
    expect(i).toBeGreaterThan(0);
    expect(o[i - 1][1]).toBeGreaterThan(10);   // going up the left side: below the tip, then the tip, then above
    expect(o[i + 1][1]).toBeLessThan(10);
    expect(o[i - 1][0]).toBeLessThan(3.6);
  });
});

describe('Tear line', () => {
  it('runs from the notch tip to the right edge in steps of 0.7–1.6%, wandering around 10.35%', () => {
    for (let s = 1; s <= 30; s++) {
      const t = G.makeTear(seeded(s));
      expect(t[0]).toEqual([3.6, 10]);
      expect(t[t.length - 1][0]).toBe(100);
      for (let i = 1; i < t.length; i++) {
        const dx = t[i][0] - t[i - 1][0];
        if (i < t.length - 1) { expect(dx).toBeGreaterThanOrEqual(0.699); expect(dx).toBeLessThanOrEqual(1.601); }
        expect(t[i][1]).toBeGreaterThan(G.TEAR.min - G.TEAR.snag - 0.001);
        expect(t[i][1]).toBeLessThan(G.TEAR.max + G.TEAR.snag + 0.001);
      }
      const mean = t.reduce((a: number, p: number[]) => a + p[1], 0) / t.length;
      expect(Math.abs(mean - 10.35)).toBeLessThan(0.4);
    }
  });
  it('is new for every pack', () => {
    expect(G.makeTear(seeded(1))).not.toEqual(G.makeTear(seeded(2)));
  });
  it('interpolates its y at any x', () => {
    const t = [[3.6, 10], [5, 10.4], [7, 10]];
    expect(G.tearY(t, 5)).toBe(10.4);
    expect(G.tearY(t, 6)).toBeCloseTo(10.2, 5);
    expect(G.tearY(t, 1)).toBe(10);
    expect(G.tearY(t, 50)).toBe(10);
  });
});

describe('Tear tip and the two clip polygons', () => {
  const t = G.makeTear(seeded(7));
  it('tip = max(3.6, p·100)%', () => {
    expect(G.tipOf(0)).toBe(3.6);
    expect(G.tipOf(0.02)).toBe(3.6);
    expect(G.tipOf(0.5)).toBe(50);
    expect(G.tipOf(1)).toBe(100);
  });
  it('FLAP: above the tear, only left of the tip; BODY: below the torn part plus the whole strip right of the tip', () => {
    const R = G.regions(t, 40);
    const torn = t.filter((p: number[]) => p[0] < 40);
    expect(R.tip).toBe(40);
    expect(R.y).toBe(G.tearY(t, 40));
    // The flap never reaches right of the tip.
    expect(Math.max(...R.flap.map((p: number[]) => p[0]))).toBe(40);
    // Both polygons share every torn point and the point at the tip.
    torn.forEach((p: number[]) => {
      expect(R.flap).toContainEqual(p);
      expect(R.body).toContainEqual(p);
    });
    expect(R.flap).toContainEqual([40, R.y]);
    expect(R.body).toContainEqual([40, R.y]);
    // The body still covers the attached strip: up to the top, right of the tip.
    expect(R.body).toContainEqual([40, -2]);
    expect(R.body).toContainEqual([102, -2]);
    expect(R.body).toContainEqual([102, 102]);
  });
  it('before tearing the flap is just the corner left of the notch; at the end it is the whole top strip', () => {
    const start = G.regions(t, G.tipOf(0));
    expect(start.flap).toEqual([[-2, -2], [3.6, -2], [3.6, 10], [-2, 10]]);
    const end = G.regions(t, 101);
    expect(end.flap.length).toBe(t.length + 4);
    expect(Math.max(...end.flap.map((p: number[]) => p[0]))).toBe(101);
  });
  it('writes CSS polygons', () => {
    expect(G.clip([[0, 0], [50, 10.5]])).toBe('polygon(0% 0%,50% 10.5%)');
  });
  it('bends the flap with skewY(lift·(6+7p)), lift = min(1, 3p)', () => {
    expect(G.flapSkew(0)).toBe(0);
    expect(G.flapSkew(0.1)).toBeCloseTo(0.3 * 6.7, 3);
    expect(G.flapSkew(0.5)).toBeCloseTo(9.5, 3);
    expect(G.flapSkew(1)).toBe(13);
  });
});

describe('Drag, release and spring-back', () => {
  it('dragging only tears further', () => {
    expect(G.drag(0, 150, 100, 200)).toBe(0.25);
    expect(G.drag(0.6, 150, 100, 200)).toBe(0.6);    // moving back does not mend it
    expect(G.drag(0, 500, 100, 200)).toBe(1);
    expect(G.drag(0, 0, 100, 200)).toBe(0);
  });
  it('lets go above 0.55 = finish, at or below = spring back', () => {
    expect(G.RELEASE).toBe(0.55);
    expect(G.release(0.56)).toBe('finish');
    expect(G.release(0.551)).toBe('finish');
    expect(G.release(0.55)).toBe('back');
    expect(G.release(0.2)).toBe('back');
  });
  it('finishes on its own at 0.98 while dragging', () => {
    expect(G.autoFinish(0.979)).toBe(false);
    expect(G.autoFinish(0.98)).toBe(true);
  });
  it('springs back by p *= 0.82 per frame, to exactly 0', () => {
    expect(G.springBack(0.5)).toBeCloseTo(0.41, 10);
    let p = 0.55, frames = 0;
    while (p > 0 && frames < 100) { p = G.springBack(p); frames++; }
    expect(p).toBe(0);
    expect(frames).toBeLessThan(30);   // about half a second at 60 fps
  });
});
