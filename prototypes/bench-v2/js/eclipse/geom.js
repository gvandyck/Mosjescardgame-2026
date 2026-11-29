/* Bench v2: Eclipse booster geometry (Gandalf's brief, 29 Nov 2026). Pure maths, no DOM: tested in tests/proto-bench-v2/rip.test.ts.
   Every number is a percentage of the pack (300×520): x of the width, y of the height.
   window.MosjesRipGeom: outline(), makeTear(rng), tearY(), tipOf(p), regions(tear, tip), flapSkew(p), drag(), release(), springBack(), clip(). */
(function (global) {
  'use strict';
  const CRIMP = 8.2;                                   // top and bottom crimps: 8.2% of the height
  const TEETH = 40, TOOTH = 0.55;                      // sawtooth on the outer edge of each crimp
  const PINCH = 1.5, PINCH_TOP = 30, PINCH_BOT = 70;   // sides pinch in 1.5% just inside each crimp, easing to 0 by 30% / 70%
  const NOTCH = { x: 3.6, y: 10, half: 0.9 };          // tear notch on the left edge: a V-cut to x = 3.6% at y = 10%
  const TEAR = { y: 10.35, stepMin: 0.7, stepMax: 1.6, walk: 0.14, pull: 0.25, snag: 0.5, snagChance: 0.07, min: 9.3, max: 11.4 };
  const RELEASE = 0.55, AUTO = 0.98, SPRING = 0.82;   // let go above 0.55 = finish; 0.98 while dragging = finish; else p *= 0.82 per frame
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const smooth = (t) => t * t * (3 - 2 * t);

  /* How far a side is pinched in at height y (0 in the crimps and the middle). */
  function inset(y) {
    if (y <= CRIMP || y >= 100 - CRIMP) return 0;
    if (y < PINCH_TOP) return PINCH * (1 - smooth((y - CRIMP) / (PINCH_TOP - CRIMP)));
    if (y > PINCH_BOT) return PINCH * (1 - smooth((100 - CRIMP - y) / (100 - CRIMP - PINCH_BOT)));
    return 0;
  }

  /* The pack outline, clockwise from the top-left: sawtooth top, right side, sawtooth bottom, left side with the notch. */
  function outline() {
    const pts = [], w = 100 / TEETH;
    for (let i = 0; i < TEETH; i++) pts.push([i * w, TOOTH], [i * w + w / 2, 0]);
    pts.push([100, TOOTH], [100, CRIMP]);
    const top = [], bot = [];
    for (let i = 0; i <= 8; i++) top.push(CRIMP + 0.001 + (PINCH_TOP - CRIMP) * i / 8);
    for (let i = 0; i <= 8; i++) bot.push(PINCH_BOT + (100 - CRIMP - 0.001 - PINCH_BOT) * i / 8);
    const ys = top.concat(bot);
    ys.forEach((y) => pts.push([100 - inset(y), y]));
    pts.push([100, 100 - CRIMP], [100, 100 - TOOTH]);
    for (let i = TEETH - 1; i >= 0; i--) pts.push([i * w + w / 2, 100], [i * w, 100 - TOOTH]);
    pts.push([0, 100 - CRIMP]);
    const left = ys.slice().reverse();
    left.forEach((y) => {
      if (y < NOTCH.y + NOTCH.half && !pts.notched) {   // going up: the V-cut sits between these samples
        pts.push([inset(NOTCH.y + NOTCH.half), NOTCH.y + NOTCH.half], [NOTCH.x, NOTCH.y], [inset(NOTCH.y - NOTCH.half), NOTCH.y - NOTCH.half]);
        pts.notched = true;
      }
      if (Math.abs(y - NOTCH.y) > NOTCH.half) pts.push([inset(y), y]);
    });
    pts.push([0, CRIMP]);
    delete pts.notched;
    return pts.map((p) => [r3(p[0]), r3(p[1])]);
  }

  /* A new jagged tear per pack: from the notch tip to the right edge. x steps 0.7–1.6%, y walks around 10.35%
     (±0.14 per step, pulled back toward 10.35), with an occasional 0.5% snag. */
  function makeTear(rng) {
    rng = rng || Math.random;
    const pts = [[NOTCH.x, NOTCH.y]];
    let x = NOTCH.x, y = TEAR.y;
    while (x < 100) {
      x = Math.min(100, x + TEAR.stepMin + rng() * (TEAR.stepMax - TEAR.stepMin));
      y += (TEAR.y - y) * TEAR.pull + (rng() * 2 - 1) * TEAR.walk;
      y = Math.max(TEAR.min, Math.min(TEAR.max, y));
      let py = y;
      if (rng() < TEAR.snagChance) py = y + (rng() < 0.5 ? -1 : 1) * TEAR.snag;
      pts.push([r3(x), r3(py)]);
    }
    return pts;
  }

  /* The tear's y at x (straight between its points; flat past the ends). */
  function tearY(t, x) {
    if (x <= t[0][0]) return t[0][1];
    for (let i = 1; i < t.length; i++) {
      if (x <= t[i][0]) { const a = t[i - 1], b = t[i], k = (x - a[0]) / (b[0] - a[0] || 1); return r3(a[1] + (b[1] - a[1]) * k); }
    }
    return t[t.length - 1][1];
  }

  const tipOf = (p) => Math.max(NOTCH.x, p * 100);

  /* The two pieces' clip regions for a tear tip (each piece is also clipped to the outline, by its child).
     BODY: below the tear where it is torn, plus the whole strip right of the tip. FLAP: above the tear, left of the tip. */
  function regions(t, tip) {
    const torn = t.filter((pt) => pt[0] < tip), yt = tearY(t, tip);
    const body = [[-2, NOTCH.y]].concat(torn, [[tip, yt], [tip, -2], [102, -2], [102, 102], [-2, 102]]);
    const flap = [[-2, -2], [tip, -2], [tip, yt]].concat(torn.slice().reverse(), [[-2, NOTCH.y]]);
    return { body, flap, tip, y: yt };
  }

  /* The flap bends around the hinge at the tip with skewY (not rotate: rotate dips the torn side into the pack). */
  function flapSkew(p) { const lift = Math.min(1, 3 * p); return r3(lift * (6 + 7 * p)); }

  /* Dragging only ever tears further. */
  const drag = (p, x, left, width) => Math.max(p, Math.max(0, Math.min(1, (x - left) / width)));
  const release = (p) => (p > RELEASE ? 'finish' : 'back');
  const springBack = (p) => { const n = p * SPRING; return n < 0.004 ? 0 : n; };
  const autoFinish = (p) => p >= AUTO;

  const clip = (poly) => 'polygon(' + poly.map((p) => p[0] + '% ' + p[1] + '%').join(',') + ')';
  const path = (t) => 'M' + t.map((p) => p[0] + ' ' + p[1]).join('L');   // the tear as an SVG path in % units

  global.MosjesRipGeom = { CRIMP, TEETH, TOOTH, PINCH, NOTCH, TEAR, RELEASE, AUTO, SPRING,
    inset, outline, makeTear, tearY, tipOf, regions, flapSkew, drag, release, springBack, autoFinish, clip, path };
})(typeof window !== 'undefined' ? window : globalThis);
