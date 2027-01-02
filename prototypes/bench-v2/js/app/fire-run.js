/* Bench v2: the Fire set, part 2: which canvas gets which fire, and one loop for all of them, 30 times a second, only what you can see.
   A <canvas class="fire" data-fire="..."> starts by itself: its css animation (css/frames.css) tells this file that it has come on the
   page, or that Animations was switched. Nothing runs while there is no fire. Animations off = one drawing that stands still.
   The case's canvases come from js/app/case-styles.js, which knows the size of a slab: MosjesEmbers.lay(canvas, kind, more). */
(function (g) {
  'use strict';
  const F = g.MosjesEmbers, { rnd, ring, spot } = F, doc = g.document;
  const layers = new Map();   // canvas → { draw, res, seen, done }
  let running = false, last = 0, t = 20;
  const still = () => !g.UI || !g.UI.animMode || g.UI.animMode() === 'off';

  let stone = null;
  const cracks = () => {
    if (!stone) { stone = new g.Image(); stone.src = 'img/frames/fire-cracks.webp'; }
    return stone.complete && stone.naturalWidth ? stone : null;
  };
  /* Most embers start at the bottom, some higher up, so the top is never empty. In a tall case they start all over. */
  const floor = (w, h) => ({ x: rnd(-.03, 1.03) * w, y: h * (Math.random() < .6 * Math.min(1, 500 / h) ? rnd(.85, 1.08) : rnd(.3 * Math.min(1, 500 / h), .95)) });
  const up = (h, part) => Math.min(h, 520) * part;

  /* kind → { draw, res = canvas pixels per css pixel }. more, for the case: unit = the width of a slab, out = how far the canvas sticks out, cracks. */
  const KINDS = {
    /* the frame around a picture; the canvas is 1.4375 pictures wide */
    'pic-glow': () => ({ res: 2, draw: F.glow({ cracks, patches: 3, lap: 34, snap: 2, size: (w) => w * .13, frame: (w) => ring({ cx: w / 2, cy: w / 2, hw: w * .361, hh: w * .361, r: w * .204 }) }) }),
    /* from the edge all round and from the lower half of the picture, so some fly in front of the face; the canvas is 1.8 x 2 pictures */
    'pic-embers': () => ({ res: 2, draw: F.embers({ edge: true, count: (w) => Math.round(10 + w / 1.8 * .2), from: (w, h) => {
      const a = w / 1.8, y = h * .625, one = { rise: a * .85, size: Math.max(1.1, a * .026), life: 5 };
      if (Math.random() < .35) return Object.assign(one, { x: w / 2 + rnd(-.42, .42) * a, y: y + rnd(-.1, .5) * a });
      const p = spot(ring({ cx: w / 2, cy: y, hw: a * .5, hh: a * .5, r: a * .28 }), Math.random());
      return Object.assign(one, { x: p.x, y: p.y });
    } }) }),
    banner: () => ({ res: 1.5, draw: F.embers({ count: (w, h) => Math.round(w * h / 2300), from: (w, h) => Object.assign(floor(w, h), { rise: up(h, .95), size: 2.5, life: 7 }) }) }),
    behind: () => ({ res: 1.25, draw: F.embers({ count: (w, h) => Math.min(170, Math.round(24 + w * h / 4200)), from: (w, h) => Object.assign(floor(w, h), { rise: up(h, .85), size: 2.6, life: 9 }) }) }),
    front: (o) => ({ res: 1.25, draw: F.embers({ edge: true, count: (w, h) => Math.min(80, Math.round((9 + w / 48) * Math.max(1, h / 500))),
      from: (w, h) => Object.assign(floor(w, h), { rise: up(h, .8), size: o.unit < 150 ? 2.5 : 4.2, life: 8 }) }) }),
    /* sparks off the edge of the case */
    edge: (o) => ({ res: 1.25, draw: F.embers({ count: (w, h) => Math.round(5 + (w + h) / 120), from: (w, h) => {
      const p = spot(caseRing(o, w, h, 1), Math.random());
      return { x: p.x + p.nx * rnd(-6, 8), y: p.y, rise: Math.max(40, o.unit * .37), size: o.unit < 150 ? 1.8 : 2.6, life: 4.5 };
    } }) }),
    'case-glow': (o) => {
      const all = ring({ hw: o.w / 2, hh: o.h / 2, r: 0 }).len / o.unit;   // how many slab widths once round
      return { res: 1.25, draw: F.glow({ cracks: () => o.cracks, patches: Math.max(5, Math.round(all / 2.5)), lap: all * 5.5, snap: Math.min(1, 17 / all), size: (w) => o.unit * .31 * 1.25,
        frame: (w, h) => caseRing(o, w, h, w / (o.w + 2 * o.out)) }) };
    }
  };
  /* The middle line of the case's edge (js/app/case/live.js F_LAVA): .11 slab inside, corners of .17; k = pixels per css pixel. */
  const caseRing = (o, w, h, k) => ring({ cx: w / 2, cy: h / 2, hw: w / 2 - (o.out + .11 * o.unit) * k, hh: h / 2 - (o.out + .11 * o.unit) * k, r: .17 * o.unit * k });

  const eye = new g.IntersectionObserver((list) => list.forEach((e) => { const l = layers.get(e.target); if (l) l.seen = e.isIntersecting; }));

  function paint(canvas, l, dt) {
    const w = Math.round(canvas.clientWidth * l.res), h = Math.round(canvas.clientHeight * l.res);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    l.done = l.draw(canvas, t, dt);
  }
  function step(now) {
    layers.forEach((l, c) => { if (!c.isConnected) { eye.unobserve(c); layers.delete(c); } });
    if (still()) {
      layers.forEach((l, c) => { if (!l.done) paint(c, l, 0); });
      running = !!stone && !stone.complete;   // wait for the picture of the cracks, no longer
    } else {
      if (now - last >= 31) {
        const dt = Math.min(.06, (now - last) / 1000);
        last = now; t += dt;
        layers.forEach((l, c) => { if (l.seen) paint(c, l, dt); });
      }
      running = layers.size > 0;
    }
    if (running) g.requestAnimationFrame(step);
  }
  function lay(canvas, kind, more) {
    if (!layers.has(canvas) && KINDS[kind]) { layers.set(canvas, Object.assign({ seen: false, done: false }, KINDS[kind](more || {}))); eye.observe(canvas); }
    if (!running && layers.size) { running = true; g.requestAnimationFrame(step); }
  }
  doc.addEventListener('animationstart', (ev) => { if (/^fire-(on|still)$/.test(ev.animationName)) lay(ev.target, ev.target.dataset.fire); });

  /* The pieces of the frame, for js/app/pics.js, and what lies over the Fire banner, for js/app/profile-panel.js. */
  const canvas = (kind) => '<canvas class="fire" data-fire="' + kind + '" aria-hidden="true"></canvas>';
  Object.assign(F, { lay, FRAME: '<i class="stone"></i>' + canvas('pic-glow') + canvas('pic-embers'), BANNER: '<i class="pf-fire" aria-hidden="true"></i>' + canvas('banner') });
})(window);
