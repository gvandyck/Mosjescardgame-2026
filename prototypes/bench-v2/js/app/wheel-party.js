/* Bench v2 Daily spin: the party when the wheel stops: a flash, confetti from behind the wheel, and for big wins turning
   light rays and a second burst. Bigger prize (tier 1-4) = more of everything. Only transform and opacity move.
   window.MosjesWheelParty: go(host, tier), clear(). */
(function (global) {
  'use strict';
  const doc = global.document;
  const COLORS = ['#ffd36e', '#ff5fc4', '#6dffc9', '#62a0ff', '#c58bff', '#ff5a6e', '#ffffff'];
  const PIECES = [0, 28, 60, 110, 170];
  const FLASH = [0, 0.18, 0.4, 0.65, 0.9];
  let layer = null, timers = [];

  const rnd = (a, b) => a + Math.random() * (b - a);

  function burst(n, tier) {
    const w = global.innerWidth, h = global.innerHeight;
    for (let i = 0; i < n; i++) {
      const bit = doc.createElement('i');
      bit.className = 'wp-bit';
      bit.style.background = tier === 1 || (tier === 4 && i % 2) ? '#ffd36e' : COLORS[i % COLORS.length];
      layer.appendChild(bit);
      const a = rnd(0, Math.PI * 2), far = rnd(0.2, 0.55) * Math.min(w, h) * (1 + tier * 0.12);
      const x = Math.cos(a) * far, y = Math.sin(a) * far - rnd(0, h * 0.18), spin = rnd(-720, 720);
      const run = bit.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + spin / 2 + 'deg)', opacity: 1, offset: 0.35 },
        { transform: 'translate(' + x * 1.15 + 'px,' + (y + rnd(0.35, 0.7) * h) + 'px) rotate(' + spin + 'deg)', opacity: 0 }
      ], { duration: rnd(1300, 2300 + tier * 250), delay: rnd(0, 140), easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' });
      run.onfinish = () => bit.remove();
    }
  }

  function flash(strength) {
    const f = doc.createElement('i');
    f.className = 'wp-flash';
    layer.appendChild(f);
    f.animate([{ opacity: 0 }, { opacity: strength, offset: 0.12 }, { opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'both' }).onfinish = () => f.remove();
  }

  function clear() {
    timers.forEach(global.clearTimeout);
    timers = [];
    if (layer) layer.remove();
    layer = null;
  }

  function go(host, tier) {
    clear();
    if (!doc.body.animate) return;
    layer = doc.createElement('div');
    layer.className = 'wp-layer';
    layer.setAttribute('aria-hidden', 'true');
    host.appendChild(layer);
    flash(FLASH[tier]);
    burst(PIECES[tier], tier);
    if (tier >= 3) timers.push(global.setTimeout(() => layer && burst(Math.round(PIECES[tier] / 2), tier), 650));
    if (tier === 4) timers.push(global.setTimeout(() => { if (layer) { flash(0.55); burst(120, 4); } }, 1400));
  }

  global.MosjesWheelParty = { go, clear };
})(window);
