/* Bench v2: the Fire set (Gandalf, 30 Dec 2026), part 1: what burns. Embers, and a glow that creeps along the cracks in burning stone.
   Used by the Fire frame, the Fire banner and the Fire case; js/app/fire-run.js puts it on the page and keeps it going.
   ember(o) → one ember; at(ember, k) → where it is and how bright at k = 0..1 of its life. Pure, apart from the dice. */
(function (g) {
  'use strict';
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  const HOT_ONES = .13;   // this part of the embers is white-hot (Gandalf: "some very bright ones pls random")
  let art = null;

  const dot = (stops) => {
    const c = g.document.createElement('canvas'), x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    c.width = c.height = 64;
    stops.forEach(([p, k]) => f.addColorStop(p, k));
    x.fillStyle = f; x.fillRect(0, 0, 64, 64);
    return c;
  };
  const pictures = () => (art = art || {
    ember: dot([[0, '#fff0c0'], [.34, '#ffc764'], [.62, 'rgba(255,125,30,.8)'], [1, 'rgba(255,70,0,0)']]),
    hot: dot([[0, '#ffffff'], [.3, '#fff3cf'], [.55, '#ffc95e'], [1, 'rgba(255,110,10,0)']]),
    halo: dot([[0, 'rgba(255,170,60,.75)'], [.35, 'rgba(255,110,20,.3)'], [1, 'rgba(255,70,0,0)']]),
    rim: dot([[0, 'rgba(70,12,0,.9)'], [.4, 'rgba(70,12,0,.55)'], [1, 'rgba(70,12,0,0)']]),   // so an ember shows on a light picture too
    heat: dot([[0, 'rgba(0,0,0,1)'], [.45, 'rgba(0,0,0,.78)'], [1, 'rgba(0,0,0,0)']])
  });

  /* A rounded frame: cx, cy = its middle, hw, hh = half its size, r = corner. len = once round. */
  const ring = (f) => Object.assign(f, { len: 4 * (f.hw + f.hh - 2 * f.r) + TAU * f.r });
  /* A point on it, s = 0..1 goes round once; nx, ny = the way out. */
  function spot(f, s) {
    const w = f.hw - f.r, h = f.hh - f.r, q = f.r * Math.PI / 2;
    let d = (((s % 1) + 1) % 1) * f.len;
    for (const [cx, cy, len, nx, ny] of [[w, -h, 2 * w, 0, -1], [w, h, 2 * h, 1, 0], [-w, h, 2 * w, 0, 1], [-w, -h, 2 * h, -1, 0]]) {
      if (d <= len) { const k = len - d; return { x: f.cx + cx + nx * f.r + ny * k, y: f.cy + cy + ny * f.r - nx * k, nx, ny }; }
      d -= len;
      if (d <= q) { const a = Math.atan2(ny, nx) + d / f.r, x = Math.cos(a), y = Math.sin(a); return { x: f.cx + cx + x * f.r, y: f.cy + cy + y * f.r, nx: x, ny: y }; }
      d -= q;
    }
    return { x: f.cx, y: f.cy - f.hh, nx: 0, ny: -1 };
  }

  /* o: x, y = where it starts, rise = how high it goes, size, life in seconds. It goes up in one curve, bent one way only, and
     dims until it is gone (Gandalf: not "left/right and back"). */
  function ember(o) {
    const way = Math.random() < .5 ? -1 : 1, rise = o.rise * rnd(.55, 1.15), near = Math.pow(Math.random(), 2);
    return { x: o.x, y: o.y, rise, lean: rise * rnd(0, .12) * way, bend: rise * rnd(.04, .32) * way, t: 0, life: o.life * rnd(.75, 1.3),
      size: o.size * (.6 + .7 * near), glow: rnd(.65, 1), hot: Math.random() < HOT_ONES, beat: rnd(0, TAU) };
  }
  function at(e, k) {
    const up = k * (1.25 - .25 * k);
    return { x: e.x + e.lean * up + e.bend * up * up, y: e.y - e.rise * up, turn: Math.atan2(e.lean + 2 * e.bend * up, e.rise),
      light: Math.min(1, k * 10) * Math.pow(1 - k, .8) * e.glow, size: e.size * (1 - .35 * k) };
  }

  /* All embers of one canvas. o: count(w, h), from(w, h) → { x, y, rise, size, life } in css px; edge = with a dark rim. → draw(canvas, t, dt) */
  function embers(o) {
    const all = [];
    return (canvas, t, dt) => {
      const x = canvas.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight, r = canvas.width / w, n = o.count(w, h), P = pictures();
      while (all.length < n) { const e = ember(o.from(w, h)); e.t = rnd(0, e.life); all.push(e); }
      all.length = n;
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, canvas.width, canvas.height);
      all.forEach((e, i) => {
        e.t += dt;
        if (e.t < 0) return;
        if (e.t >= e.life) { all[i] = ember(o.from(w, h)); all[i].t = -rnd(0, .8); return; }
        const p = at(e, e.t / e.life), a = p.light * (.93 + .07 * Math.sin(t * 6 + e.beat)), z = p.size, c = Math.cos(p.turn) * r, s = Math.sin(p.turn) * r;
        x.setTransform(c, s, -s, c, p.x * r, p.y * r);
        if (o.edge) { x.globalAlpha = a * .5; x.drawImage(P.rim, -z * 1.5, -z * 3.6, z * 3, z * 7.2); }
        if (e.hot) {
          const y = z * 1.15;
          x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, a * 1.5);
          x.drawImage(P.halo, -y * 4.5, -y * 5, y * 9, y * 10);
          x.globalCompositeOperation = 'source-over'; x.drawImage(P.hot, -y, -y * 2.7, y * 2, y * 5.4);
        } else { x.globalAlpha = a; x.drawImage(P.ember, -z, -z * 2.7, z * 2, z * 5.4); }
      });
      return true;
    };
  }

  /* The creeping glow: cracks() = a drawing with every crack lit; soft patches of heat travel round the frame and decide which ones you see.
     o: cracks, frame(w, h) → ring in canvas px, patches, size(w, h) = of a patch, lap = seconds for once round, snap = time between crackles */
  function glow(o) {
    const heat = Array.from({ length: o.patches }, (_, i) => ({ at: (i + rnd(-.2, .2)) / o.patches, go: rnd(.75, 1.3) / o.lap, size: rnd(.8, 1.25), beat: rnd(0, TAU), pace: rnd(.35, .7) }));
    let snaps = [], wait = 1;
    return (canvas, t, dt) => {
      const src = o.cracks();
      if (!src) return false;   // its picture is not here yet
      const x = canvas.getContext('2d'), w = canvas.width, h = canvas.height, f = o.frame(w, h), z = o.size(w, h), P = pictures();
      const put = (s, size, a) => { const p = spot(f, s); x.globalAlpha = Math.max(0, Math.min(1, a)); x.drawImage(P.heat, p.x - size, p.y - size, size * 2, size * 2); };
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h);
      heat.forEach((k) => {
        k.at += k.go * dt;
        const b = .5 + .5 * Math.sin(t * k.pace + k.beat), flick = 1 - .1 * Math.max(0, Math.sin(t * 9 + k.beat) * Math.sin(t * 5.3 + k.beat * 2));
        for (let i = -3; i <= 3; i++) put(k.at + i * z * .55 / f.len, z * k.size * (1 - Math.abs(i) * .1), (.45 + .55 * b) * flick * (1 - Math.abs(i) * .2));
      });
      /* a crackle: one small spot lights up quickly and dies down */
      wait -= dt;
      if (wait < 0) { snaps.push({ s: Math.random(), t: 0, life: rnd(.7, 1.5), size: rnd(.35, .6) }); wait = rnd(.25, 1.1) * o.snap; }
      snaps = snaps.filter((k) => (k.t += dt) < k.life);
      snaps.forEach((k) => put(k.s, z * k.size, Math.min(1, k.t * 9) * Math.pow(1 - k.t / k.life, 1.4)));
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.drawImage(src, 0, 0, w, h);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = .75; x.drawImage(canvas, 0, 0);   // hotter in the middle of a patch
      return true;
    };
  }

  g.MosjesEmbers = { rnd, ring, spot, ember, at, embers, glow };
})(window);
