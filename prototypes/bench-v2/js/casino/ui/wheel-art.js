/* ObbyCasino: the roulette wheel, drawn on a canvas as wide as the screen. It is so big that you only see its top, so the Mosjes
   stand upright under the pointer. Every slice is one picture, cut once and then stamped; flat, no metal (Gandalf, 27 Dec 2026).
   create(cv, nameOf) = { fit(w, h), draw(angle, win), sliceH, pitch }. angle: how far the wheel has turned (radians). */
(function (G) {
  'use strict';
  const R = G.MGR.roulette, N = R.WHEEL.length, STEP = Math.PI * 2 / N, TOP = 30, GAP = 10;
  const COLOR = { physical: '#d9541e', digital: '#1789a8', creative: '#a52fb8', zero: '#565073' };
  const pics = {};
  const pic = (id) => { if (!pics[id]) { pics[id] = new Image(); pics[id].src = 'img/casino/w-' + id + '.webp'; } return pics[id]; };

  function create(cv, nameOf) {
    const x = cv.getContext('2d'); let w = 0, h = 0, d = 1, sh = 0, sw = 0, rad = 0, cut = {}, last = [0, null];
    /* The shape of a slice around 0,0 = the middle of the wheel, straight up. */
    function shape(c, r1, r0, gap) {
      const a1 = STEP / 2 - gap / r1 / 2, a0 = STEP / 2 - gap / r0 / 2, up = -Math.PI / 2;
      c.beginPath(); c.arc(0, 0, r1, up - a1, up + a1); c.arc(0, 0, r0, up + a0, up - a0, true); c.closePath();
    }
    function make(id) {
      const im = pic(id), s = document.createElement('canvas'), c = s.getContext('2d'), round = sw * 0.09, k = d * 1.12;
      s.width = Math.ceil((sw + 4) * k); s.height = Math.ceil((sh + 4) * k); c.scale(k, k); c.translate(sw / 2 + 2, rad + 2);
      c.lineJoin = 'round'; c.lineWidth = round * 2; shape(c, rad - round, rad - sh + round, GAP + round * 2); c.fill(); c.stroke();
      c.globalCompositeOperation = 'source-atop';
      const z = Math.max(sw / im.naturalWidth, sh / im.naturalHeight), iw = im.naturalWidth * z, ih = im.naturalHeight * z; c.drawImage(im, -iw / 2, -rad, iw, ih);
      /* The name on a flat band in the colour of the type. */
      const band = Math.max(26, sh * 0.135), base = -rad + sh, low = (sw - GAP) * (rad - sh) / rad;
      c.fillStyle = COLOR[R.type(id)]; c.globalAlpha = 0.86; c.beginPath(); c.arc(0, 0, rad - sh + band, 0, 7); c.arc(0, 0, rad - sh - 9, 0, 7, true); c.fill(); c.globalAlpha = 1;
      let size = band * 0.52; const name = nameOf(id); c.font = '700 ' + size + 'px Sora, sans-serif'; const wide = c.measureText(name).width, room = low - round * 2; if (wide > room) { size *= room / wide; c.font = '700 ' + size + 'px Sora, sans-serif'; }
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 0, base - band * 0.5);
      return s;
    }
    const slice = (id) => (cut[id] || (pic(id).complete && pic(id).naturalWidth ? (cut[id] = make(id)) : null));
    function fit(W, H, size) {                                      // the canvas runs on behind the buttons, 130 more
      w = W; h = H; d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = (h + 130) * d;
      sh = Math.min(h * 0.37, w * 0.44) * (size || 1); sw = sh * 0.84; rad = sw / STEP; cut = {}; draw(...last); return TOP + sh;
    }
    /* win = { id, t }: that slice stands out, t from 0 to 1. */
    function draw(angle, win) {
      last = [angle, win]; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h + 130);
      const mid = Math.round(-angle / STEP), far = Math.ceil(Math.asin(Math.min(0.99, (w / 2 + sw) / rad)) / STEP) + 1, t = win ? win.t : 0;
      const one = (n, grow) => {
        const id = R.WHEEL[((n % N) + N) % N], s = slice(id); if (!s) return;
        x.save(); x.translate(w / 2, TOP + rad); x.rotate(n * STEP + angle); x.translate(0, -rad + sh / 2); x.scale(grow, grow); x.drawImage(s, -sw / 2 - 2, -sh / 2 - 2, sw + 4, sh + 4); x.restore();
      };
      x.globalAlpha = 1 - 0.68 * t; for (let n = mid - far; n <= mid + far; n++) if (!win || n !== mid) one(n, 1);
      x.globalAlpha = 1; if (win) { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 40 * t * d; one(mid, 1 + 0.09 * t); x.shadowColor = 'transparent'; }
    }
    R.WHEEL.forEach((id) => { const im = pic(id); if (!im.complete) im.addEventListener('load', () => draw(...last)); });
    if (document.fonts) document.fonts.load('700 20px Sora').then(() => { cut = {}; draw(...last); }, () => {});
    return { fit, draw };
  }
  G.MGWheel = { COLOR, STEP, create };
})(window);
