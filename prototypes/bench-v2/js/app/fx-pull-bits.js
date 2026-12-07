/* Bench v2: the small pieces of the pull celebration (js/app/fx-pull.js): the big word and the flying bits.
   The spread is worked out from the piece's number (golden angle), so every pull of a finish looks the same.
   window.MosjesPullBits = { word(text), burst(box, o), rain(box, n, w, h) }. Styles: css/fx-pull.css. */
(function (global) {
  'use strict';
  const GOLD = 137.508;   // degrees between two pieces: an even spread without a pattern

  function el(tag, cls, parent) {
    const e = document.createElement(tag);
    e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  const px = (n) => Math.round(n) + 'px';
  const set = (e, vars) => Object.keys(vars).forEach((k) => e.style.setProperty(k, vars[k]));

  /* The finish name, one span per letter (each letter drops in just after the one before). */
  function word(text) {
    const w = el('div', 'pull-word');
    Array.prototype.forEach.call(text, (ch, i) => { const s = el('span', '', w); s.textContent = ch; s.style.setProperty('--i', i); });
    return w;
  }

  /* o = { n, x, y, reach, shapes: ['star', 'paper', 'scale'] }: n pieces fly out from (x, y), then fall. */
  function burst(box, o) {
    for (let i = 0; i < o.n; i++) {
      const a = (i * GOLD) * Math.PI / 180, far = o.reach * (0.45 + ((i * 7) % 11) / 18);
      const b = el('i', 'pull-bit ' + o.shapes[i % o.shapes.length] + ' c' + (i % 5), box);
      set(b, {
        left: px(o.x), top: px(o.y),
        '--tx': px(Math.cos(a) * far), '--ty': px(Math.sin(a) * far * 1.15),
        '--fall': px(o.reach * (0.25 + (i % 4) / 10)),
        '--rot': ((i % 2 ? 1 : -1) * (120 + (i * 53) % 300)) + 'deg',
        '--size': px(9 + (i * 5) % 11), '--d': ((i % 6) / 100).toFixed(2)
      });
    }
  }

  /* A second wave: sparkles raining down over the whole screen (Wavey only). */
  function rain(box, n, w, h) {
    for (let i = 0; i < n; i++) {
      const b = el('i', 'pull-bit rain star c' + (i % 5), box);
      set(b, {
        left: px(((i * 0.618034) % 1) * w), top: '-24px',
        '--ty': px(h * (0.55 + (i % 5) / 10)), '--size': px(10 + (i * 7) % 14), '--d': ((i % 8) / 20).toFixed(2)
      });
    }
  }

  global.MosjesPullBits = { el, word, burst, rain };
})(window);
