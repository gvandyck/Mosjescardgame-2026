/* ObbyCasino: the coins of De Schuif: flat, as the game's own coin, drawn once and then stamped, so a full deck stays smooth.
   draw(x, cx, cy, r, f, big): f = how flat the coin looks there. */
(function (G) {
  'use strict';
  const S = 160, M = S / 2, made = {}, INK = { coin: ['#ffd36e', '#c8963a', '#e6b64f'], big: ['#ff9d5c', '#b65a24', '#e07f41'] };
  function face(key) {
    if (made[key]) return made[key];
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), [top, , ring] = INK[key]; cv.width = cv.height = S; x.translate(M, M);
    x.fillStyle = top; x.beginPath(); x.arc(0, 0, M - 1, 0, 7); x.fill();
    x.strokeStyle = ring; x.lineWidth = 13; x.beginPath(); x.arc(0, 0, M * 0.6, 0, 7); x.stroke();
    return (made[key] = cv);
  }
  function draw(x, cx, cy, r, f, big) {
    const key = big ? 'big' : 'coin', t = r * 0.24, e = (dy, rr, fill) => { x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy + dy, rr, rr * f, 0, 0, 7); x.fill(); };
    e(t + r * 0.14, r * 1.05, 'rgba(8,6,14,.32)'); e(t, r, INK[key][1]); e(t * 0.5, r, INK[key][1]); x.drawImage(face(key), cx - r, cy - r * f, r * 2, r * 2 * f);
  }
  G.MGCoinArt = { draw };
})(window);
