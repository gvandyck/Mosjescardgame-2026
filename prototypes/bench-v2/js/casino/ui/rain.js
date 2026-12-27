/* Mini games: coins flying. burst(from, to, n) = coins from one spot to the wallet; rain() = a big win. One canvas, only runs when needed. */
(function (G) {
  'use strict';
  let cv, c, on = [], going = false;
  function size() { const d = Math.min(2, G.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; c.setTransform(d, 0, 0, d, 0, 0); }
  function draw(x, y, r, spin) {
    const w = Math.max(0.16, Math.abs(Math.cos(spin)));
    c.save(); c.translate(x, y); c.scale(w, 1);
    c.fillStyle = '#c9932f'; c.beginPath(); c.arc(r * 0.16, 0, r, 0, 7); c.fill();
    c.fillStyle = '#ffd36e'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(13,11,20,.35)'; c.lineWidth = r * 0.18; c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.stroke();
    c.restore();
  }
  function tick(t) {
    c.clearRect(0, 0, innerWidth, innerHeight);
    on = on.filter((p) => t < p.t0 + p.ms);
    for (const p of on) {
      const k = (t - p.t0) / p.ms;
      if (k < 0) continue;
      if (p.to) {
        const e = k * k * (3 - 2 * k), q = 1 - e;
        draw(q * q * p.x + 2 * q * e * p.mx + e * e * p.to.x, q * q * p.y + 2 * q * e * p.my + e * e * p.to.y, p.r * (1 - e * 0.35), k * 9 + p.s);
      } else { const s = k * p.ms / 1000; draw(p.x + p.vx * s, p.y + p.vy * s + 700 * s * s, p.r, s * p.sp + p.s); }
    }
    if (on.length) requestAnimationFrame(tick); else { going = false; c.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function add(list) {
    if (G.MGKit.calm) return;
    if (!cv) { cv = document.getElementById('rain'); c = cv.getContext('2d'); size(); addEventListener('resize', size); }
    on.push(...list);
    if (!going) { going = true; requestAnimationFrame(tick); }
  }
  const mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  G.MGRain = {
    burst(from, to, n) {
      const a = mid(from), b = mid(to), t = performance.now();
      add(Array.from({ length: Math.min(26, n) }, (_, i) => ({ t0: t + i * 28, ms: 620 + Math.random() * 160, x: a.x, y: a.y, to: b, r: 11, s: Math.random() * 6,
        mx: a.x + (Math.random() - 0.5) * 420, my: a.y + (Math.random() - 0.3) * 260 })));
    },
    rain(n) {
      const t = performance.now();
      add(Array.from({ length: n }, () => ({ t0: t + Math.random() * 1500, ms: 2300, x: Math.random() * innerWidth, y: -40, vx: (Math.random() - 0.5) * 80, vy: 60 + Math.random() * 220,
        r: 9 + Math.random() * 13, s: Math.random() * 6, sp: 3 + Math.random() * 6 })));
    }
  };
})(window);
