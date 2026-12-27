/* ObbyCasino: the coins of De Schuif, drawn once on a small canvas and then stamped flat, so a full deck stays smooth.
   draw(x, cx, cy, r, f, big): f = how flat the coin looks there. */
(function (G) {
  'use strict';
  const S = 160, M = S / 2, made = {};
  function face(big) {
    const key = big ? 'big' : 'coin'; if (made[key]) return made[key];
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = S; x.translate(M, M);
    const [hi, mid, lo] = big ? ['#ffd9b0', '#f08a3c', '#8a3a10'] : ['#fff3c9', '#ffc94f', '#a86f14'];
    const disc = (r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    const metal = (r) => { const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, hi); g.addColorStop(0.45, mid); g.addColorStop(1, lo); return g; };
    disc(M - 1, metal(M));
    x.strokeStyle = lo; x.globalAlpha = 0.45; x.lineWidth = 2.5;                  // the milled edge
    for (let i = 0; i < 48; i++) { x.save(); x.rotate(i * Math.PI / 24); x.beginPath(); x.moveTo(0, -M + 3); x.lineTo(0, -M + 11); x.stroke(); x.restore(); }
    x.globalAlpha = 1; x.save(); x.rotate(Math.PI); disc(M - 15, metal(M - 15)); x.restore(); disc(M - 19, metal(M));
    x.font = '800 74px Sora, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = hi; x.fillText('M', 2, 7); x.fillStyle = lo; x.fillText('M', -1, 4);
    const g = x.createLinearGradient(-M, -M, M * 0.6, M * 0.6); g.addColorStop(0.2, 'rgba(255,255,255,0)'); g.addColorStop(0.36, 'rgba(255,255,255,.5)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); disc(M - 2, g);
    return (made[key] = cv);
  }
  function draw(x, cx, cy, r, f, big) {
    const t = r * 0.26, e = (dy, rr, fill) => { x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy + dy, rr, rr * f, 0, 0, 7); x.fill(); };
    e(t + r * 0.16, r * 1.08, 'rgba(0,0,0,.42)'); e(t, r, big ? '#7a3410' : '#80520f'); e(t * 0.55, r, big ? '#c4662a' : '#c8902c');
    x.drawImage(face(big), cx - r, cy - r * f, r * 2, r * 2 * f);
  }
  G.MGCoinArt = { draw };
})(window);
