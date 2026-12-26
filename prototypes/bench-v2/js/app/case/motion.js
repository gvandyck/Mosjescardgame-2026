/* The quiet life around a nature frame: sparks, a breeze, a drop, a wisp, some pollen. One small 2D drawing, 30 times a second, only while you can see it. */
window.MosjesCaseMotion = (() => {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  /* always the same leaves in the same places */
  const dice = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const dot = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
  /* a point on the middle line of the frame, s goes round once from 0 to 1; n = the way out */
  const spot = (o, s) => {
    const { bx, by } = o, all = 4 * (bx + by); let d = ((s % 1) + 1) % 1 * all;
    for (const [len, f] of [[2 * bx, (t) => [t - bx, -by, 0, -1]], [2 * by, (t) => [bx, t - by, 1, 0]], [2 * bx, (t) => [bx - t, by, 0, 1]], [2 * by, (t) => [-bx, by - t, -1, 0]]]) { if (d <= len) { const [x, y, nx, ny] = f(d); return { x: o.cx + x, y: o.cy + y, nx, ny }; } d -= len; }
  };
  let leafArt;
  const leaves = (o) => {
    leafArt = leafArt || [...Array(7)].map((_, i) => { const c = document.createElement('canvas'); MosjesCaseLive.paint(c, 'leaf', 112, 112, 112, { seed: i * .37 + .1 }); return c; });
    const r = dice(77), n = Math.round(4 * (o.bx + o.by) / o.u * 8.2), out = [];
    for (let i = 0; i < n; i++) { const s = (i + r()) / n, k = Math.sin(s * TAU * 9 + 1) + Math.sin(s * TAU * 23) * .8 + r() * 1.3; const a = r(), b = r(), c = r(), d = r(), e = r(); if (k < .25) continue;
      const p = spot(o, s), away = a < .6 ? 1 : -1, off = (b - .5) * .09 * o.u; out.push({ x: p.x + p.nx * off, y: p.y + p.ny * off, turn: Math.atan2(p.ny * away, p.nx * away) + Math.PI / 2 + (c - .5) * 2.3, size: (away > 0 ? .125 + d * .10 : .10 + d * .05) * o.u, art: Math.floor(e * 7), beat: d * 6 }); }
    return out.sort((a, b) => a.size - b.size);
  };
  const leaf = (x, l, turn, px, py, size, alpha = 1) => { const im = leafArt[l.art]; x.globalAlpha = alpha; x.setTransform(Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn), px, py); x.drawImage(im, -size * .5, -size * .97, size, size); };

  /* three small worlds on their very slow way round the frame, each at its own pace. In the corners they take a wide curve on the inside,
     as wide as the slabs leave room for (o.room = from the outer edge to the first slab, in slab widths) */
  let worldArt;
  const curve = (o) => { if (o.wide) return o.wide; const [a, b] = o.room || [9, 9]; let c = .95; for (; c > .34; c -= .02) { const at = .135 + .293 * c; if (at < Math.min(a, b) - .13 || Math.hypot(a + .03 - at, b + .03 - at) > .165 && at < Math.min(a, b)) break; } return (o.wide = Math.min(c, .45 * Math.min(o.bx, o.by) / o.u)); };
  const path = (o, s) => { const X = o.bx - .025 * o.u, Y = o.by - .025 * o.u, c = curve(o) * o.u, w = X - c, h = Y - c, q = c * Math.PI / 2, all = 4 * (w + h + q); let d = (((s % 1) + 1) % 1) * all;
    for (const [sx, sy, len, ax, ay] of [[w, h, 2 * w, 0, -1], [w, h, 2 * h, 1, 0], [w, h, 2 * w, 0, 1], [w, h, 2 * h, -1, 0]]) {
      if (d <= len) { const t = d - len / 2; return { x: o.cx + ax * X - ay * t, y: o.cy + ay * Y + ax * t, nx: ax, ny: ay }; } d -= len;
      if (d <= q) { const g = Math.atan2(ay, ax) + d / c, nx = Math.cos(g), ny = Math.sin(g), kx = ax ? ax : -ay, ky = ay ? ay : ax; return { x: o.cx + kx * sx + nx * c, y: o.cy + ky * sy + ny * c, nx, ny }; } d -= q; }
    return { x: o.cx, y: o.cy - o.by, nx: 0, ny: -1 }; };
  const WORLDS = [{ at: .27, go: .040, size: .125, sway: .022, beat: 0 }, { at: .71, go: .058, size: .058, sway: .045, beat: 2 }, { at: .93, go: .030, size: .088, sway: .034, beat: 4 }];
  const worlds = (x, o, t) => { worldArt = worldArt || WORLDS.map((w, i) => { const c = document.createElement('canvas'); MosjesCaseLive.paint(c, 'world', 256, 256, 256, { box: [i, 0] }); return c; });
    WORLDS.forEach((w, i) => { const p = path(o, w.at + t * w.go / (4 * (o.bx + o.by) / o.u)), side = Math.sin(t * .07 + w.beat), k = side * w.sway * o.u, z = w.size * o.u * (o.room ? Math.min(1, Math.min(...o.room) / .29) : 1) * (1 + .10 * Math.cos(t * .07 + w.beat)) / .92; x.globalAlpha = 1; x.drawImage(worldArt[i], p.x + p.nx * k - z, p.y + p.ny * k - z, z * 2, z * 2); }); };

  const KINDS = {
    /* now and then a spark lets go of the hot stone, floats up and goes out */
    lava(o) { const art = dot([[0, 'rgba(255,240,200,1)'], [.16, 'rgba(255,205,110,1)'], [.34, 'rgba(255,110,28,.5)'], [1, 'rgba(255,50,0,0)']]), max = Math.round(5 + (o.bx + o.by) / o.u * 1.6), all = [];
      const born = (age) => { const p = spot(o, Math.random()); return { x: p.x + p.nx * rnd(-.05, .08) * o.u, y: p.y + p.ny * rnd(-.05, .08) * o.u, vx: (p.nx * .10 + rnd(-.05, .05)) * o.u, vy: -rnd(.16, .42) * o.u, t: age, life: rnd(1.5, 3.6), size: rnd(.034, .072) * o.u, beat: rnd(0, 6) }; };
      for (let i = 0; i < max; i++) all.push(born(-rnd(0, 4)));
      return (x, t, dt) => { x.globalCompositeOperation = 'lighter'; all.forEach((s, i) => { s.t += dt; if (s.t < 0) return; const k = s.t / s.life; if (k >= 1) { all[i] = born(-rnd(.2, 2.6)); return; }
        s.x += (s.vx + Math.sin(t * 2.3 + s.beat) * .07 * o.u) * dt; s.y += s.vy * (1 - k * .5) * dt; const z = s.size * (1 - k * .55); x.globalAlpha = Math.min(1, k * 8) * Math.pow(1 - k, .6) * (.8 + .2 * Math.sin(t * 17 + s.beat)); x.drawImage(art, s.x - z, s.y - z, z * 2, z * 2); }); x.globalCompositeOperation = 'source-over'; }; },
    /* a breeze runs through the leaves; once in a while one lets go */
    vine(o) { const all = leaves(o); let fly = null, wait = 3;
      return (x, t, dt) => { all.forEach((l) => { const gust = .5 + .5 * Math.sin(t * .55 - l.x / o.u * .55); l.now = l.turn + (.035 + .085 * gust * gust) * Math.sin(t * 1.7 + l.beat - l.x / o.u * .8) + .05 * gust; leaf(x, l, l.now, l.x, l.y, l.size); });
        wait -= dt; if (!fly && wait < 0) { const l = all[Math.floor(Math.random() * all.length)]; if (l) fly = { l, x: l.x, y: l.y, t: 0, turn: l.now, size: l.size * .8 }; }
        if (fly) { fly.t += dt; const k = fly.t / 4.2; fly.x += (.34 + .20 * Math.sin(fly.t * 2.1)) * o.u * dt; fly.y += (.20 + .22 * Math.cos(fly.t * 2.9)) * o.u * dt; fly.turn += (1.1 + Math.sin(fly.t * 3)) * dt; leaf(x, fly.l, fly.turn, fly.x, fly.y, fly.size, Math.min(1, fly.t * 3) * Math.min(1, (1 - k) * 2.5)); if (k >= 1) { fly = null; wait = rnd(5, 10); } }
        x.setTransform(1, 0, 0, 1, 0, 0); }; },
    /* light slides through the water, and a drop falls from the lower edge */
    water(o) { const shine = dot([[0, 'rgba(255,255,255,.55)'], [.4, 'rgba(210,245,255,.20)'], [1, 'rgba(190,240,255,0)']]), z = Math.ceil(o.u * 1.1), cut = document.createElement('canvas'); cut.width = cut.height = z; const y = cut.getContext('2d'); let drop = null, wait = 1.2;
      return (x, t, dt) => { [0, .5].forEach((h) => { const p = spot(o, t / 26 + h), l = Math.round(p.x - z / 2), u = Math.round(p.y - z / 2); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, z, z); y.drawImage(shine, 0, 0, z, z); y.globalCompositeOperation = 'destination-in'; y.drawImage(o.frame, -l, -u, o.w, o.h); x.drawImage(cut, l, u); });
        wait -= dt; if (!drop && wait < 0) drop = { x: o.cx + rnd(-.9, .9) * o.bx, t: 0, r: rnd(.026, .040) * o.u, y: 0, v: 0 };
        if (!drop) return; drop.t += dt; const base = o.cy + o.by + .105 * o.u, grow = Math.min(1, drop.t / 1.8), r = drop.r * grow; if (grow === 1) { drop.v += 2.6 * o.u * dt; drop.y += drop.v * dt; }
        const long = 1 + Math.min(.55, drop.v / o.u * .5) + (grow > .7 ? (grow - .7) * .8 : 0), fade = Math.max(0, 1 - drop.y / (o.m * .95)); x.globalAlpha = fade; x.save(); x.translate(drop.x, base + drop.y + r * .3); x.scale(1, long);
        const g = x.createRadialGradient(-r * .2, r * .45, r * .1, 0, 0, r); g.addColorStop(0, 'rgba(170,235,250,.85)'); g.addColorStop(.65, 'rgba(40,130,165,.75)'); g.addColorStop(1, 'rgba(190,240,255,.9)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -r * 1.55); x.bezierCurveTo(r * .35, -r * .8, r, -r * .5, r, r * .12); x.arc(0, r * .12, r, 0, Math.PI); x.bezierCurveTo(-r, -r * .5, -r * .35, -r * .8, 0, -r * 1.55); x.fill();
        x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(-r * .36, -r * .12, r * .16, r * .28, .4, 0, TAU); x.fill(); x.restore(); x.globalAlpha = 1; if (!fade) { drop = null; wait = rnd(2.4, 5.5); } }; },
    /* ice in the rings lights up here and there; once in a while a shooting star runs past the frame */
    ring(o) { const art = dot([[0, 'rgba(255,255,255,1)'], [.12, 'rgba(225,230,255,.85)'], [.4, 'rgba(150,160,255,.16)'], [1, 'rgba(120,130,255,0)']]), all = []; let star = null, wait = 2.5;
      const born = (age) => { const p = spot(o, Math.random()), k = rnd(-.09, .09) * o.u; return { x: p.x + p.nx * k, y: p.y + p.ny * k, vx: -p.ny * .03 * o.u, vy: p.nx * .03 * o.u, t: age, life: rnd(1.6, 3.4), size: rnd(.022, .055) * o.u }; };
      for (let i = 0; i < Math.round(6 + (o.bx + o.by) / o.u * 1.6); i++) all.push(born(-rnd(0, 4)));
      return (x, t, dt) => { x.globalCompositeOperation = 'lighter'; all.forEach((s, i) => { s.t += dt; if (s.t < 0) return; const k = s.t / s.life; if (k >= 1) { all[i] = born(-rnd(.2, 2.5)); return; } s.x += s.vx * dt; s.y += s.vy * dt; const a = Math.pow(Math.sin(Math.PI * k), 3), z = s.size * (.5 + .5 * a); x.globalAlpha = a; x.drawImage(art, s.x - z, s.y - z, z * 2, z * 2); x.globalAlpha = a * .7; x.drawImage(art, s.x - z * 2.6, s.y - z * .16, z * 5.2, z * .32); x.drawImage(art, s.x - z * .16, s.y - z * 2.6, z * .32, z * 5.2); });
        x.globalCompositeOperation = 'source-over'; worlds(x, o, t); x.globalCompositeOperation = 'lighter';
        wait -= dt; if (!star && wait < 0) star = { s: Math.random(), t: 0, life: rnd(1.1, 1.6), go: rnd(.10, .16) };
        if (star) { star.t += dt; const k = star.t / star.life, fade = Math.sin(Math.PI * Math.min(1, k)); for (let i = 0; i < 26; i++) { const p = spot(o, star.s + star.go * (k - i * .012)), z = (.034 - i * .0011) * o.u; x.globalAlpha = fade * Math.pow(1 - i / 26, 2) * .9; x.drawImage(art, p.x - z, p.y - z, z * 2, z * 2); } if (k >= 1) { star = null; wait = rnd(6, 11); } }
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }; },
    /* thin wisps let go of the cloud and drift with the wind */
    cloud(o) { const art = dot([[0, 'rgba(255,248,238,.9)'], [.35, 'rgba(235,238,250,.42)'], [1, 'rgba(210,222,250,0)']]), all = [];
      const born = (age) => { const p = spot(o, Math.random()); return { x: p.x - .3 * o.u, y: p.y + p.ny * rnd(0, .12) * o.u, v: rnd(.05, .12) * o.u, t: age, life: rnd(7, 13), w: rnd(.45, .95) * o.u, h: rnd(.10, .20) * o.u, a: rnd(.16, .34) }; }; for (let i = 0; i < 9; i++) all.push(born(rnd(0, 7)));
      return (x, t, dt) => { all.forEach((s, i) => { s.t += dt; const k = s.t / s.life; if (k >= 1) { all[i] = born(0); return; } s.x += s.v * dt; x.globalAlpha = s.a * Math.sin(Math.PI * k); x.drawImage(art, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h); }); x.globalAlpha = 1; }; },
    /* pollen in the light above the moss */
    moss(o) { const art = dot([[0, 'rgba(255,250,200,1)'], [.2, 'rgba(236,240,150,.7)'], [1, 'rgba(200,230,90,0)']]), all = [];
      const born = (age) => { const p = spot(o, Math.random()); return { x: p.x, y: p.y, vx: rnd(-.03, .07) * o.u, vy: rnd(-.09, -.01) * o.u, t: age, life: rnd(5, 9), size: rnd(.014, .028) * o.u, beat: rnd(0, 6) }; }; for (let i = 0; i < 12; i++) all.push(born(rnd(0, 6)));
      return (x, t, dt) => { all.forEach((s, i) => { s.t += dt; const k = s.t / s.life; if (k >= 1) { all[i] = born(0); return; } s.x += (s.vx + Math.sin(t * .9 + s.beat) * .05 * o.u) * dt; s.y += s.vy * dt; x.globalAlpha = Math.sin(Math.PI * k) * .8; x.drawImage(art, s.x - s.size, s.y - s.size, s.size * 2, s.size * 2); }); x.globalAlpha = 1; }; },
  };
  let stop = () => {};
  /* o: w, h = size of the drawing, u = one slab width, m = room around the case, frame = the still frame. still = one drawing, no movement */
  const run = (canvas, kind, o, still) => {
    stop(); canvas.width = o.w; canvas.height = o.h; const x = canvas.getContext('2d'); Object.assign(o, { cx: o.w / 2, cy: o.h / 2, bx: o.w / 2 - o.m - .11 * o.u, by: o.h / 2 - o.m - .11 * o.u });
    const draw = KINDS[kind](o); if (still) { if (kind === 'vine' || kind === 'ring') draw(x, 0, 0); return; }
    let id = 0, last = 0, t = 0, seen = true; const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); eye.observe(canvas);
    const tick = (now) => { if (!canvas.isConnected) { stop(); return; } id = requestAnimationFrame(tick); if (!seen || now - last < 32) return; const dt = Math.min(.06, (now - last) / 1000); last = now; t += dt; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, o.w, o.h); draw(x, t, dt); };
    id = requestAnimationFrame(tick); stop = () => { cancelAnimationFrame(id); eye.disconnect(); stop = () => {}; };
  };
  return { run, stop: () => stop(), worldsOn: (canvas, o) => { Object.assign(o, { cx: o.w / 2, cy: o.h / 2, bx: o.w / 2 - o.m - .11 * o.u, by: o.h / 2 - o.m - .11 * o.u }); worlds(canvas.getContext('2d'), o, o.t0 || 0); }, leavesOn: (canvas, o) => { Object.assign(o, { cx: o.w / 2, cy: o.h / 2, bx: o.w / 2 - o.m - .11 * o.u, by: o.h / 2 - o.m - .11 * o.u }); const x = canvas.getContext('2d'); leaves(o).forEach((l) => leaf(x, l, l.turn, l.x, l.y, l.size)); x.setTransform(1, 0, 0, 1, 0, 0); } };
})();
