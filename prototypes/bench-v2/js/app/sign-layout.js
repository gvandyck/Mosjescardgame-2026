/* Bench v2: an autograph you wrote and placed yourself (Gandalf, 26 Dec 2026): your own text, one of the hands, anywhere on
   the card. Hands: 'pen' (js/app/hand-name.js) and the three fonts of js/app/hand-fonts.js; the list is sinks-config sign.fonts.
   sign.x, sign.y = the middle, as a part of the slab's width and of its height (1.6 widths). It never leaves the slab and never covers
   the label, whatever is saved: place() moves it back in, and draws it smaller when it would not fit.
   sign.font also holds the size ('brush:150', js/app/slab-extras.js). The pen grows along with the letters.
   MosjesSignLayout: draws(text, font) → true when something of it can be written, sample(text, font) → a small <svg>,
   most(text, font) → the biggest size that fits, in percent,
   place(sign) → { d, box, left, top, width, height, rotate, k, thin, x, y } in hundredths of the slab's width | null. */
(function (global) {
  'use strict';
  const TALL = 1.6, ANGLE = -28;
  const EDGE = { left: .03, right: .97, top: .28, bottom: 1.57 };   // in slab widths; the label ends at .27
  const WIDEST = .74, BIGGEST = .0015;                              // in slab widths; slab widths per unit (a capital is 132 units)
  const THIN = { brush: 5.2, quill: 3, marker: 5.2 };               // what comes off the pen: a font is thick already (css/autograph.css)

  function letters(text, font) {
    if (!THIN[font]) return global.MosjesHand.name(text, true);
    const F = global.MosjesHandFonts[font], points = [];
    let x = 0, d = '', last = '';
    for (const ch of String(text).normalize('NFC')) {
      if (ch === ' ') { x += F.space; last = ''; continue; }
      const g = Object.prototype.hasOwnProperty.call(F.glyphs, ch) ? F.glyphs[ch] : null;
      if (!g) continue;
      x += F.kern[last + ch] || 0;
      d += 'M' + x + ' 0' + g[5];
      points.push([x + g[1], g[2]], [x + g[3], g[2]], [x + g[1], g[4]], [x + g[3], g[4]]);
      x += g[0]; last = ch;
    }
    if (!d) return null;
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), pad = 6;
    const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
    return { d, points, box: { x: x0, y: y0, w: Math.max(...xs) + pad - x0, h: Math.max(...ys) + pad - y0 } };
  }
  const draws = (text, font) => !!letters(String(text || ''), font);

  /* Move `at` so that what reaches from at+lo to at+hi stays between a and b; in the middle when it can't fit. */
  const keep = (at, lo, hi, a, b) => (hi - lo > b - a ? (a + b - lo - hi) / 2 : Math.max(a - lo, Math.min(b - hi, at)));

  /* The ink around its own middle, turned, in the drawing's units; `usual` = the scale at 100%, `fit` = the biggest scale. */
  const A = ANGLE * Math.PI / 180, COS = Math.cos(A), SIN = Math.sin(A);
  const span = (l) => Math.max(...l) - Math.min(...l);
  function measure(text, font) {
    const n = letters(text, font);
    if (!n) return null;
    const b = n.box, at = n.points.map(([u, v]) => [u - b.x - b.w / 2, v - b.y - b.h / 2]);
    const xs = at.map(([u, v]) => u * COS - v * SIN), ys = at.map(([u, v]) => u * SIN + v * COS);
    const usual = Math.min(WIDEST / b.w, BIGGEST);
    return { n, xs, ys, usual, fit: Math.max(usual, Math.min((EDGE.right - EDGE.left) / span(xs), (EDGE.bottom - EDGE.top) / span(ys))) };
  }
  const most = (text, font) => { const m = measure(text, font), top = global.MosjesSinks.sign.sizes[1]; return m ? Math.min(top, Math.floor(m.fit / m.usual * 100)) : top; };

  function place(sign) {
    const hand = global.MosjesSlabExtras.hand(sign.font), m = hand && measure(sign.name, hand.font);
    if (!m) return null;
    const n = m.n, b = n.box, s = Math.min(m.usual * hand.size / 100, m.fit), xs = m.xs.map((v) => v * s), ys = m.ys.map((v) => v * s);
    const cx = keep(sign.x, Math.min(...xs), Math.max(...xs), EDGE.left, EDGE.right);
    const cy = keep(sign.y * TALL, Math.min(...ys), Math.max(...ys), EDGE.top, EDGE.bottom);
    return { d: n.d, box: b, width: b.w * s * 100, height: b.h * s * 100, left: (cx - b.w * s / 2) * 100, top: (cy - b.h * s / 2) * 100,
      rotate: ANGLE, k: .84 / 740 / m.usual, thin: THIN[hand.font] || 0, x: cx, y: cy / TALL };
  }

  function sample(text, font) {
    const n = letters(text, font);
    if (!n) return '';
    return '<svg class="tr-hand' + (THIN[font] ? ' ' + font : '') + '" viewBox="' + [n.box.x, n.box.y, n.box.w, n.box.h].join(' ') + '" aria-hidden="true"><path d="' + n.d + '"/></svg>';
  }

  global.MosjesSignLayout = { draws, place, sample, most, TALL };
})(typeof window !== 'undefined' ? window : globalThis);
