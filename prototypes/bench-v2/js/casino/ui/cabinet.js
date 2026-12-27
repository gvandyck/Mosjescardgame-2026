/* ObbyCasino: the machine around De Schuif, flat and glassy: picture wall, dark glass deck, light rails, sliding block, small lamps.
   behind() is drawn before the coins, block() between the coins on the deck and those on the block, rails() last.
   v = { x, P, quad, s1, yf, R }; hot = 0 to 1: the lamps flash after a win. */
(function (G) {
  'use strict';
  const K = G.MGKit, UP = 8;
  /* Lamp i of a row: a light runs along it; after a win they all flash. */
  const lit = (i, t, hot) => (K.calm ? 0.7 : hot > 0 ? (Math.floor(t / 110) + i) % 2 ? 1 : 0.15 : 0.22 + 0.78 * Math.pow(Math.max(0, Math.cos(i * 0.8 - t / 260)), 3));
  const lamp = (x, cx, cy, r, on) => { x.fillStyle = 'rgba(255,211,110,' + on * 0.25 + ')'; x.beginPath(); x.arc(cx, cy, r * 2.1, 0, 7); x.fill(); x.fillStyle = 'rgba(255,226,160,' + (0.3 + on * 0.7) + ')'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };

  function behind(v, t, hot, scene) {
    const { x, P, quad, s1, yf, R } = v, [L, back] = P(0, 0), Rt = P(R.W, 0)[0], wall = back - s1 * 30, wide = Rt - L;
    x.save(); x.beginPath(); x.roundRect(L, wall, wide, back - wall, [s1 * 4, s1 * 4, 0, 0]); x.clip(); x.fillStyle = '#1b1727'; x.fillRect(L, wall, wide, back - wall);
    if (scene.naturalWidth) { const k = Math.max(wide / scene.naturalWidth, (back - wall) / scene.naturalHeight), sw = wide / k, sh = (back - wall) / k; x.drawImage(scene, (scene.naturalWidth - sw) / 2, (scene.naturalHeight - sh) * 0.32, sw, sh, L, wall, wide, back - wall); }
    x.restore();
    quad([P(0, 0), P(R.W, 0), P(R.W, R.D), P(0, R.D)], 'rgba(27,23,39,.86)');
    [0, R.W].forEach((e) => {
      const o = e + (e ? 3.5 : -3.5);
      quad([P(e, 0), P(e, R.WALL), P(e, R.WALL, UP), P(e, 0, UP)], 'rgba(255,255,255,.13)'); quad([P(e, 0, UP), P(o, 0, UP), P(o, R.WALL, UP), P(e, R.WALL, UP)], '#8d87a6'); quad([P(e, R.WALL, UP), P(o, R.WALL, UP), P(o, R.WALL), P(e, R.WALL)], '#5b5672');
    });
    const l = P(0, R.D)[0], r = P(R.W, R.D)[0]; x.fillStyle = '#5b5672'; x.beginPath(); x.roundRect(l, yf, r - l, s1 * 7, [0, 0, s1 * 3, s1 * 3]); x.fill();
    for (let i = 0; i < 17; i++) lamp(x, l + (r - l) * (0.04 + 0.92 * i / 16), yf + s1 * 3.7, s1 * 0.6, lit(i, t, hot));
  }
  function block(v, H, fr) {
    const { x, P, quad, R, s1 } = v, a = P(0, fr, H), b = P(0, fr);
    quad([P(0, 0, H), P(R.W, 0, H), P(R.W, fr, H), a], '#f6f4fb'); quad([a, P(R.W, fr, H), P(R.W, fr), b], '#bdb8d2');
    x.fillStyle = '#2a2638'; x.font = '800 ' + s1 * 2.6 + 'px Sora, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ObbyCasino', P(R.W / 2, fr)[0], (a[1] + b[1]) / 2 + s1 * 0.1);
  }
  function rails(v, t, hot) {
    const { x, P, s1, R } = v;
    [-1.75, R.W + 1.75].forEach((e) => { for (let i = 0; i < 12; i++) { const y = 3 + (R.WALL - 6) * i / 11, [cx, cy] = P(e, y, UP); lamp(x, cx, cy, s1 * 0.5 / (1 + (R.D - y) / 150), lit(i, t, hot)); } });
  }
  G.MGCabinet = { behind, block, rails };
})(window);
