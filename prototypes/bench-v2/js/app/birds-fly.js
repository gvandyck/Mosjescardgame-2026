/* Bench v2: the Birds frame (Gandalf, 26 Dec 2026: "small polygon birds flying around", "maybe 3"), part 1: where the birds are.
   MosjesBirds.fly(t, size) → one entry per bird at t seconds: { front, tris: [{ w: 3 points, z, color }] }. Only maths, no page.
   Units: 1 = the picture's width, from its middle; x right, y up, z towards you. js/app/birds.js draws them. */
(function (global) {
  'use strict';
  /* One lap per bird: how wide, how high, how tilted, how fast (radians a second), where it starts, its size and its colour. */
  const FLOCK = [
    { wide: .63, high: .04, tilt: .42, speed: 1.2, start: 0, size: .15, color: [255, 244, 220] },
    { wide: .66, high: .12, tilt: -.3, speed: 1.08, start: 2.1, size: .13, color: [246, 221, 116] },
    { wide: .61, high: -.1, tilt: .2, speed: 1.32, start: 4.2, size: .14, color: [143, 205, 245] }
  ];
  const BEAK = [255, 150, 50];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return a.map((v) => v / l); };
  const LIGHT = norm([-.4, .8, .55]);

  function place(b, t) {
    const a = b.start + t * b.speed, x = Math.cos(a) * b.wide, z = -Math.sin(a) * b.wide;
    return [x * Math.cos(b.tilt), b.high + x * Math.sin(b.tilt) - z * .22 + Math.sin(t * 2.1 + b.start * 3) * .03, z];
  }
  /* One bird as flat triangles: x = its nose, y = up, z = its wing tips. The fourth value is the colour: body, beak or dark. */
  function shape(flap) {
    const out = [], head = [.62, .06, 0], top = [.12, .24, 0], belly = [.05, -.26, 0], tail = [-.62, .03, 0];
    const mid = Math.sin(flap) * .42, end = mid + Math.sin(flap - .7) * .6;
    [1, -1].forEach((s) => {
      const side = [.12, 0, s * .25], a = [.3, .08, s * .1], b = [-.3, .06, s * .1];
      const front = [.26, .08 + mid, s * .62], back = [-.26, .06 + mid, s * .58], tip = [-.2, .06 + end, s * 1.2];
      out.push([head, top, side, 'body'], [head, side, belly, 'body'], [tail, side, top, 'body'], [tail, belly, side, 'body'],
        [[.95, 0, 0], [.56, .1, s * .02], [.56, -.02, s * .09], 'beak'],
        [a, front, b, 'body'], [b, front, back, 'body'], [front, tip, back, 'dark'], [tail, [-1.08, .1, s * .24], [-1, .05, 0], 'dark']);
    });
    return out;
  }
  /* The wings beat, and now and then the bird glides for a moment. */
  function wings(b, t) {
    const glide = Math.max(0, Math.min(1, Math.sin(t * 1.3 + b.start) * 3 - 1.6)), beat = t * 15 + b.start * 2;
    return glide ? Math.asin(Math.sin(beat) * (1 - glide) + .25 * glide) : beat;
  }
  function bird(b, t, size) {
    const p = place(b, t), next = place(b, t + .03), was = place(b, t - .03);
    const ahead = norm(sub(next, p)), turn = sub(sub(next, p), sub(p, was));
    const side = norm(cross(ahead, norm([turn[0] * 60, 1 + turn[1] * 20, turn[2] * 60]))), up = cross(side, ahead);   // it leans into the turn
    const tris = shape(wings(b, t)).map((s) => {
      const w = s.slice(0, 3).map((v) => p.map((o, k) => o + (ahead[k] * v[0] + up[k] * v[1] + side[k] * v[2]) * b.size * size));
      const n = norm(cross(sub(w[1], w[0]), sub(w[2], w[0]))), lit = .7 + .42 * Math.max(0, dot(n, LIGHT) * (n[2] < 0 ? -1 : 1));
      const c = s[3] === 'beak' ? BEAK : b.color, dark = s[3] === 'dark' ? .8 : 1;
      return { w, z: w[0][2] + w[1][2] + w[2][2], color: 'rgb(' + c.map((v) => Math.min(255, Math.round(v * lit * dark))) + ')' };
    }).sort((x, y) => x.z - y.z);
    return { front: p[2] > 0, z: p[2], tris };
  }
  const fly = (t, size) => FLOCK.map((b) => bird(b, t, size || 1));

  global.MosjesBirds = { fly };
})(typeof window !== 'undefined' ? window : globalThis);
