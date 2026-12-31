/* The name of the card 1337 (id elites, first called Elites; Gandalf, 31 Dec 2026: "i like that it goes through the title"): it stays white, with small
   gold code falling inside the letters. draw(mc, t) paints one moment of it; js/foil-elite.js calls it with every frame it draws,
   so it stands still when the foil does (Animations off, reduced motion, small cards in a list). The letters themselves are the
   card's normal text; this canvas only lies over them and is cut to their shape. A name too small to see code in stays plain. */
(function (global) {
  'use strict';
  const S = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?!', MIN = 18, D = 2;
  const h = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const made = new WeakMap();

  function make(mc, n1, fs, w, hgt) {
    const old = made.get(mc), cv = old ? old.cv : document.createElement('canvas');
    if (!old) { cv.className = 'codename'; cv.setAttribute('aria-hidden', 'true'); n1.parentNode.append(cv); }
    cv.width = Math.ceil(w * D); cv.height = Math.ceil(hgt * D);
    cv.style.cssText = 'left:' + n1.offsetLeft + 'px;top:' + n1.offsetTop + 'px;width:' + cv.width / D + 'px;height:' + cv.height / D + 'px';
    const o = { cv, n1, fs, w, hgt }; made.set(mc, o); return o;
  }
  function draw(mc, t) {
    const n1 = mc.querySelector('.names .n1'); if (!n1) return;
    const cs = getComputedStyle(n1), fs = parseFloat(cs.fontSize), old = made.get(mc);
    if (fs < MIN) { if (old) { old.cv.remove(); made.delete(mc); } return; }
    const o = old && old.fs === fs && old.w === n1.clientWidth ? old : make(mc, n1, fs, n1.clientWidth, n1.clientHeight), g = o.cv.getContext('2d');
    const size = fs * .145, step = size * 1.25, rows = Math.ceil(o.hgt / step), loop = rows + 9;
    g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, o.w, o.hgt);
    g.font = '700 ' + size * 1.15 + 'px Sora'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let x = 0; x < o.w / size; x++) {   // one column each, with its own speed; new signs every round
      const at = t * (3 + 5 * h(x + 1)) + h(x + 2) * loop * 2, round = Math.floor(at / loop), y = at - round * loop;
      for (let i = 0; i < rows; i++) {
        const d = y - i, lit = d >= 0 && d <= 9;
        g.globalAlpha = lit ? 1 - d * .09 : .1; g.fillStyle = lit && d < 1 ? '#7a3d00' : '#d98200';
        g.fillText(S[Math.floor(h(x * 31 + i * 7 + round * 3) * S.length)], (x + .5) * size, (i + .5) * step);
      }
    }
    /* keep only what lies on the letters */
    g.globalAlpha = 1; g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-in';
    g.font = cs.fontWeight + ' ' + fs + 'px Sora'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = g.measureText(n1.textContent), up = m.fontBoundingBoxAscent, line = up + m.fontBoundingBoxDescent;
    g.fillText(n1.textContent, 0, (parseFloat(cs.lineHeight) || o.hgt) / 2 - line / 2 + up);
  }
  global.MosjesFoilEliteName = { draw };
})(window);
