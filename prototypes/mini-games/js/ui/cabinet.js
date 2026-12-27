/* ObbyCasino: the machine around De Schuif: back wall, deck, rails, sliding block, front edge, and the lamps that run along them.
   behind() is drawn before the coins, block() between the coins on the deck and those on the block, front() last.
   v = { x, P, quad, s1, yf, R }; hot = 0 to 1, how brightly the lamps burn after a win. */
(function (G) {
  'use strict';
  const K = G.MGKit, UP = 9;
  let glow = null;
  function lamp(x, cx, cy, r, on) {
    if (!glow) {
      glow = document.createElement('canvas'); glow.width = glow.height = 64; const g = glow.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      f.addColorStop(0, 'rgba(255,236,180,1)'); f.addColorStop(0.22, 'rgba(255,205,105,.75)'); f.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    }
    x.fillStyle = on > 0.5 ? '#fff3cf' : '#8a6630'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    const a = x.globalAlpha; x.globalAlpha = a * on; x.drawImage(glow, cx - r * 4, cy - r * 4, r * 8, r * 8); x.globalAlpha = a;
  }
  /* Lamp i of a row: a light runs along it; after a win they all flash. */
  const lit = (i, t, hot) => (K.calm ? 0.7 : hot > 0 ? (Math.floor(t / 110) + i) % 2 ? 1 : 0.15 : 0.25 + 0.75 * Math.pow(Math.max(0, Math.cos(i * 0.8 - t / 260)), 3));
  const gold = (x, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); [[0, '#8a5f1c'], [0.3, '#ffe29a'], [0.55, '#b07c28'], [0.8, '#fff0c4'], [1, '#8a5f1c']].forEach(([p, c]) => g.addColorStop(p, c)); return g; };

  function behind(v, t, hot, scene) {
    const { x, P, quad, s1, yf, R } = v, [L, back] = P(0, 0), Rt = P(R.W, 0)[0], wall = back - s1 * 30, wide = Rt - L;
    x.save(); x.beginPath(); x.roundRect(L, wall, wide, back - wall, [s1 * 5, s1 * 5, 0, 0]); x.clip();
    x.fillStyle = '#120c20'; x.fillRect(L, wall, wide, back - wall);
    if (scene.naturalWidth) { const k = Math.max(wide / scene.naturalWidth, (back - wall) / scene.naturalHeight), sw = wide / k, sh = (back - wall) / k; x.drawImage(scene, (scene.naturalWidth - sw) / 2, (scene.naturalHeight - sh) / 2, sw, sh, L, wall, wide, back - wall); }
    const dim = x.createLinearGradient(0, wall, 0, back); dim.addColorStop(0, 'rgba(10,6,20,.15)'); dim.addColorStop(1, 'rgba(10,6,20,.7)'); x.fillStyle = dim; x.fillRect(L, wall, wide, back - wall); x.restore();
    /* The arch with lamps. */
    x.strokeStyle = gold(x, L, wall, Rt, wall); x.lineWidth = s1 * 2.2; x.beginPath(); x.moveTo(L, back); x.lineTo(L, wall + s1 * 5); x.arcTo(L, wall, L + s1 * 5, wall, s1 * 5); x.lineTo(Rt - s1 * 5, wall); x.arcTo(Rt, wall, Rt, wall + s1 * 5, s1 * 5); x.lineTo(Rt, back); x.stroke();
    for (let i = 0; i < 15; i++) lamp(x, L + wide * (0.06 + 0.88 * i / 14), wall, s1 * 0.62, lit(i, t, hot));
    /* The deck: dark polished, with the light of the arch on it. */
    const g = x.createLinearGradient(0, back, 0, yf); g.addColorStop(0, '#1a0f33'); g.addColorStop(0.5, '#38205f'); g.addColorStop(1, '#5a3390'); quad([P(0, 0), P(R.W, 0), P(R.W, R.D), P(0, R.D)], g);
    const mid = P(R.W / 2, R.D * 0.6), pool = x.createRadialGradient(mid[0], mid[1], 0, mid[0], mid[1], s1 * 52); pool.addColorStop(0, 'rgba(255,190,240,.26)'); pool.addColorStop(1, 'rgba(255,190,240,0)');
    quad([P(0, 0), P(R.W, 0), P(R.W, R.D), P(0, R.D)], pool);
    [0, R.W].forEach((e) => {
      const s = e ? 1 : -1, wallIn = x.createLinearGradient(0, back, 0, P(0, R.WALL)[1]); wallIn.addColorStop(0, '#120a22'); wallIn.addColorStop(1, '#3d2468');
      quad([P(e, 0), P(e, R.WALL), P(e, R.WALL, UP), P(e, 0, UP)], wallIn);
      const a = P(e, 0, UP), b = P(e + s * 4, R.WALL, UP); quad([a, P(e + s * 4, 0, UP), b, P(e, R.WALL, UP)], gold(x, 0, a[1], 0, b[1]));
      quad([P(e, R.WALL, UP), P(e + s * 4, R.WALL, UP), P(e + s * 4, R.WALL), P(e, R.WALL)], '#6d4a16');
    });
    const lip = x.createLinearGradient(0, yf, 0, yf + s1 * 7); lip.addColorStop(0, '#ffe29a'); lip.addColorStop(0.16, '#b07c28'); lip.addColorStop(0.3, '#3a1c5e'); lip.addColorStop(1, '#160a28');
    const l = P(0, R.D)[0], r = P(R.W, R.D)[0]; quad([[l, yf], [r, yf], [r, yf + s1 * 7], [l, yf + s1 * 7]], lip);
    for (let i = 0; i < 17; i++) lamp(x, l + (r - l) * (0.03 + 0.94 * i / 16), yf + s1 * 4.4, s1 * 0.72, lit(i, t, hot));
  }
  function block(v, H, fr) {
    const { x, P, quad, R, s1 } = v, a = P(0, 0, H), b = P(R.W, fr, H), top = x.createLinearGradient(a[0], a[1], b[0], b[1]);
    [[0, '#7d6aa8'], [0.35, '#d9ccf5'], [0.5, '#8f7dbd'], [0.72, '#c3b3e6'], [1, '#6c5a96']].forEach(([p, c]) => top.addColorStop(p, c));
    quad([a, P(R.W, 0, H), b, P(0, fr, H)], top);
    const f0 = P(0, fr, H), f1 = P(0, fr), face = x.createLinearGradient(0, f0[1], 0, f1[1]); face.addColorStop(0, '#fff0c4'); face.addColorStop(0.14, '#c9932f'); face.addColorStop(0.3, '#7b2f9e'); face.addColorStop(1, '#3a1158'); quad([f0, b, P(R.W, fr), f1], face);
    x.save(); x.fillStyle = '#ffe29a'; x.font = '800 ' + s1 * 2.5 + 'px Sora, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('O B B Y C A S I N O', P(R.W / 2, fr)[0], (f0[1] + f1[1]) / 2 + s1 * 0.5); x.restore();
  }
  function rails(v, t, hot) {
    const { x, P, s1, R } = v;
    [-2, R.W + 2].forEach((e) => { for (let i = 0; i < 12; i++) { const y = 3 + (R.WALL - 6) * i / 11, [cx, cy] = P(e, y, UP); lamp(x, cx, cy, s1 * 0.62 / (1 + (R.D - y) / 150), lit(i, t, hot)); } });
  }
  G.MGCabinet = { behind, block, rails };
})(window);
