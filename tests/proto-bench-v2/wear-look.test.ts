// Card wear v4 (Gandalf signed off 19 Dec 2026): how a copy's condition is drawn. docs/proto-bench-v2/card-wear-v4/README.md
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const win: any = {};
for (const f of ['mosjes-creases', 'mosjes-wear-marks', 'mosjes-wear-face', 'mosjes-wear-look']) {
  new Function('window', readFileSync('prototypes/bench-v2/js/' + f + '.js', 'utf8'))(win);
}
const L = win.MosjesWearLook;
const card = { id: 'jeffrey-strongman' };
const sc = (c: number, co: number, s: number, p: number) => ({ centering: c, corners: co, surface: s, print: p });

describe('card wear v4', () => {
  it('the same card and scores draw the same marks, every time (a copy looks the same in its slab, the Market, a profile)', () => {
    for (const s of [sc(9, 8, 8, 8), sc(5, 5, 5, 5), sc(1, 1, 1, 1), sc(4, 9.5, 2.5, 6)]) {
      expect(L.draw(card, s, 'normal')).toEqual(L.draw(card, s, 'normal'));
    }
    expect(L.draw(card, sc(5, 5, 5, 5), 'normal')).not.toEqual(L.draw({ id: 'binti-sharp-tongue' }, sc(5, 5, 5, 5), 'normal'));
  });
  it('a 10 is clean: no marks, only the Gem Mint shine', () => {
    const d = L.draw(card, sc(10, 10, 10, 10), 'normal');
    expect(d.layers).toBe('<i class="gem" aria-hidden="true"></i>');
    expect(d.style).toMatch(/--cx:-?0%;--cy:-?0%;/);
  });
  it('centering shifts at any angle, not 4 fixed ways; the distance comes from the score', () => {
    const angles = new Set<number>(), dist = (s: number, id: string) => {
      const m = L.draw({ id }, sc(s, 10, 10, 10), 'normal').style.match(/--cx:(-?[\d.]+)%;--cy:(-?[\d.]+)%/);
      return [+m[1] / 1.5, +m[2] / 1.2];
    };
    for (let i = 0; i < 60; i++) {
      const [x, y] = dist(5, 'card' + i);
      expect(Math.hypot(x, y)).toBeCloseTo(5, 0);
      angles.add(Math.round(Math.atan2(y, x) * 4 / Math.PI));   // eight 45-degree slices
    }
    expect(angles.size).toBeGreaterThanOrEqual(7);
    const [x1, y1] = dist(9, 'a'), [x2, y2] = dist(1, 'a');
    expect(Math.hypot(x2, y2)).toBeGreaterThan(Math.hypot(x1, y1));
  });
  it('the layers carry no ids of their own (the shared filters sit once on the page), and no sepia', () => {
    for (const s of [sc(9, 8, 8, 8), sc(3, 3, 3, 3), sc(1, 1, 1, 1)]) {
      for (const fin of ['normal', 'holo']) {
        const d = L.draw(card, s, fin);
        expect(d.layers.replace(/url\('data:[^']+'\)/g, '')).not.toMatch(/\sid="/);
        expect(d.layers + d.style).not.toMatch(/sepia|#c8a|#b89|beige/i);
      }
    }
  });
  it('foil glints only on a foil, edge chips from the corners score, a fold line past 4 corner flaws', () => {
    expect(L.draw(card, sc(10, 10, 1, 10), 'holo').layers).toMatch(/hsl\(/);
    expect(L.draw(card, sc(10, 10, 1, 10), 'normal').layers).not.toMatch(/hsl\(/);
    expect(L.draw(card, sc(10, 10, 10, 10), 'normal').layers).not.toMatch(/ellipse/);
    expect(L.draw(card, sc(10, 7, 10, 10), 'normal').layers).toMatch(/<ellipse/);
    expect(L.draw(card, sc(10, 6, 10, 10), 'normal').layers).not.toMatch(/<line[^>]*stroke="#000"/);
    expect(L.draw(card, sc(10, 5, 10, 10), 'normal').layers).toMatch(/<line[^>]*stroke="#000"/);
  });
});

describe('crease characters (v4)', () => {
  it('long+thin, short+thick or in between, in the README ranges; the pocket bend 0.55-1.55 wide', () => {
    const kinds = { thin: 0, thick: 0, mid: 0 };
    for (let i = 0; i < 600; i++) {
      const c = win.MosjesCreases.pick(59, win.MosjesWearRandom('k' + i)), m = c.len / 59;
      if (m >= 1.25) { kinds.thin++; expect(m).toBeLessThanOrEqual(1.75); expect(c.wide).toBeGreaterThanOrEqual(0.4); expect(c.wide).toBeLessThanOrEqual(0.8); }
      else if (m <= 0.85 && c.wide >= 1.35) { kinds.thick++; expect(m).toBeGreaterThanOrEqual(0.5); expect(c.wide).toBeGreaterThanOrEqual(1.35); expect(c.wide).toBeLessThanOrEqual(2.1); }
      else { kinds.mid++; expect(m).toBeGreaterThanOrEqual(0.8); expect(m).toBeLessThanOrEqual(1.25); expect(c.wide).toBeGreaterThanOrEqual(0.7); expect(c.wide).toBeLessThanOrEqual(1.35); }
      const b = win.MosjesCreases.pickBend(win.MosjesWearRandom('b' + i));
      expect(b.wide).toBeGreaterThanOrEqual(0.55);
      expect(b.wide).toBeLessThanOrEqual(1.55);
    }
    expect(kinds.thin / 600).toBeCloseTo(0.3, 1);
    expect(kinds.thick / 600).toBeCloseTo(0.3, 1);
    expect(kinds.mid / 600).toBeCloseTo(0.4, 1);
  });
});
