// Surface damage (Gandalf, 7 Dec 2026): the SIZE of the creases shows how bad a card is, never a pile of them.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const win: any = {};
new Function('window', readFileSync('prototypes/bench-v2/js/mosjes-creases.js', 'utf8'))(win);

/* Per crease on a surface score: [length, width] of its ridge line, read back from the drawing. */
function creases(score: number, key = 'a') {
  const { ridge } = win.MosjesCreases(10 - score, win.MosjesWearRandom(key));
  return [...ridge.matchAll(/points="([^"]+)"[^>]*stroke-width="([\d.]+)"/g)].map((m) => {
    const p = m[1].split(' ').map((xy: string) => xy.split(',').map(Number));
    return { length: Math.hypot(p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1]), width: +m[2], start: p[0], end: p[p.length - 1] };
  });
}
const SCORES = Array.from({ length: 18 }, (_, i) => 9.5 - i / 2);   // 9.5 .. 1
const size = (score: number) => creases(score).reduce((a, c) => a + c.length * c.width, 0);

describe('creases on a worn surface', () => {
  it('one at 9, two small at 8, two big at 5, never more than three', () => {
    expect(creases(9)).toHaveLength(1);
    expect(creases(8)).toHaveLength(2);
    expect(creases(5)).toHaveLength(2);
    for (const s of SCORES) expect(creases(s).length).toBeLessThanOrEqual(3);
    for (let i = 0; i < 2; i++) expect(creases(5)[i].length).toBeGreaterThan(creases(8)[i].length * 2);
  });
  it('every half step down is more damage than the one before', () => {
    for (let i = 1; i < SCORES.length; i++) expect(size(SCORES[i]), 'surface ' + SCORES[i]).toBeGreaterThan(size(SCORES[i - 1]));
  });
  it('from 3 down a pocket bend runs right across the card', () => {
    expect(creases(5).some((c) => c.length > 90)).toBe(false);
    for (const s of [3, 2, 1]) {
      for (let n = 0; n < 40; n++) {
        const { start, end } = creases(s, 'copy' + n)[2];
        expect(Math.max(Math.abs(end[0] - start[0]) / 100, Math.abs(end[1] - start[1]) / 140)).toBeGreaterThan(0.98);
      }
    }
  });
  it('is random per copy: any side or the middle, many lengths, the same every time on one copy, inside the card', () => {
    const side = ([x, y]: number[]) => (x > 99 ? 'right' : x < 1 ? 'left' : y < 1 ? 'top' : y > 139 ? 'bottom' : 'middle');
    const seen = [new Set<string>(), new Set<string>()], lengths: number[] = [];
    let sameSide = 0;
    for (let n = 0; n < 300; n++) {
      const two = creases(5, 'copy' + n);
      if (side(two[0].start) === side(two[1].start)) sameSide++;
      two.forEach((c, i) => {
        seen[i].add(side(c.start));
        lengths.push(c.length);
        expect(c.end[0]).toBeGreaterThan(0);
        expect(c.end[0]).toBeLessThan(100);
        expect(c.end[1]).toBeGreaterThan(0);
        expect(c.end[1]).toBeLessThan(140);
      });
    }
    for (const s of seen) expect([...s].sort()).toEqual(['bottom', 'left', 'middle', 'right', 'top']);
    expect(sameSide).toBeGreaterThan(0);   // not forced onto two different sides
    expect(Math.max(...lengths)).toBeGreaterThan(Math.min(...lengths) * 2);
    expect(win.MosjesCreases(5, win.MosjesWearRandom('x'))).toEqual(win.MosjesCreases(5, win.MosjesWearRandom('x')));
  });
});
