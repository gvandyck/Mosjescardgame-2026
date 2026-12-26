/* Bench v2: a pen line as ONE shape with smooth edges (Gandalf, 26 Dec 2026: "keep the text sharp"). A flat nib was drawn as 9
   lines on top of each other; every line softens its own edge, and 9 of those add up to a jagged one. Here the nib is swept along
   the line instead: the same shape, drawn once. MosjesNib.sweep(d) → an SVG path to fill and stroke (js/app/autograph.js).
   d has only M and C, absolute (js/app/hand-name.js and "Obby House"). */
(function (global) {
  'use strict';
  const NX = 2.4, NY = -3, STEPS = 4;   // half the nib, in the drawing's units; lines per curve
  const done = new Map();
  const f = (n) => +n.toFixed(1);

  function quad(a, b) {
    const flip = (b[0] - a[0]) * NY - (b[1] - a[1]) * NX < 0, x = flip ? -NX : NX, y = flip ? -NY : NY;   // all the same way round, so nothing cancels out
    return 'M' + f(a[0] - x) + ' ' + f(a[1] - y) + 'L' + f(b[0] - x) + ' ' + f(b[1] - y) + 'L' + f(b[0] + x) + ' ' + f(b[1] + y) + 'L' + f(a[0] + x) + ' ' + f(a[1] + y) + 'z';
  }

  function sweep(d) {
    if (done.has(d)) return done.get(d);
    let out = '', at = null;
    for (const m of d.matchAll(/([MC])([^MC]*)/g)) {
      const n = m[2].trim().split(/[\s,]+/).map(Number);
      if (m[1] === 'M') { at = [n[0], n[1]]; continue; }
      for (let i = 0; i + 5 < n.length; i += 6) {
        const from = at;
        let last = from;
        for (let k = 1; k <= STEPS; k++) {
          const t = k / STEPS, u = 1 - t, on = (j) => u * u * u * from[j] + 3 * u * u * t * n[i + j] + 3 * u * t * t * n[i + 2 + j] + t * t * t * n[i + 4 + j];
          const next = [on(0), on(1)];
          out += quad(last, next);
          last = next;
        }
        at = [n[i + 4], n[i + 5]];
      }
    }
    if (done.size > 200) done.clear();
    done.set(d, out);
    return out;
  }

  global.MosjesNib = { sweep };
})(typeof window !== 'undefined' ? window : globalThis);
