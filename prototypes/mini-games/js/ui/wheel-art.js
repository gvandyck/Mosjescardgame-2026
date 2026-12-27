/* ObbyCasino: the drawings of the roulette wheel. rim() stands still; plate() turns: pockets, Mosjes, and the turret in the middle. */
(function (G) {
  'use strict';
  const R = G.MGR.roulette, SIZE = 1200, M = SIZE / 2, STEP = Math.PI * 2 / R.WHEEL.length, UP = -Math.PI / 2;
  const COLOR = { physical: ['#e0561a', '#7a2706'], digital: ['#1493b3', '#083f4f'], creative: ['#c12bd0', '#560d5c'], zero: ['#5a5386', '#262140'] };
  const GOLD = (x, r) => { const g = x.createLinearGradient(-r, -r, r, r); [[0, '#fff0c4'], [0.25, '#c9932f'], [0.5, '#ffe29a'], [0.75, '#8a5f1c'], [1, '#f0c566']].forEach(([p, c]) => g.addColorStop(p, c)); return g; };
  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = src; });
  const start = (cv) => { cv.width = cv.height = SIZE; const x = cv.getContext('2d'); x.translate(M, M); return x; };
  const disc = (x, r, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
  const band = (x, r0, r1, fill, gap) => { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r1, UP - STEP / 2 + gap / r1, UP + STEP / 2 - gap / r1); x.arc(0, 0, r0, UP + STEP / 2 - gap / r0, UP - STEP / 2 + gap / r0, true); x.fill(); };

  function rim(cv) {
    const x = start(cv), wood = x.createRadialGradient(-160, -220, 80, 0, 0, M);
    wood.addColorStop(0, '#6d2c3c'); wood.addColorStop(0.6, '#3a1220'); wood.addColorStop(1, '#16060c');
    disc(x, M - 2, wood); x.lineWidth = 7; x.strokeStyle = GOLD(x, M); [M - 12, 494].forEach((r) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
    const run = x.createRadialGradient(0, 0, 488, 0, 0, 580); run.addColorStop(0, 'rgba(0,0,0,.55)'); run.addColorStop(0.45, 'rgba(255,200,190,.10)'); run.addColorStop(1, 'rgba(0,0,0,.35)'); disc(x, 584, run);
    for (let i = 0; i < 8; i++) {                               // the gold studs the ball jumps over
      x.save(); x.rotate(i * Math.PI / 4 + 0.2); x.translate(0, -540); x.scale(i % 2 ? 0.55 : 1, i % 2 ? 1 : 0.55); x.rotate(Math.PI / 4); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = GOLD(x, 16); x.fillRect(-14, -14, 28, 28); x.restore();
    }
  }
  async function plate(cv) {
    const [sheet, zero] = await Promise.all([load('img/mosjes.webp'), load('img/zero.webp')]), x = start(cv);
    disc(x, 490, GOLD(x, 490)); disc(x, 484, '#0b0910');
    R.WHEEL.forEach((id, i) => {
      const [hi, lo] = COLOR[R.type(id)]; x.save(); x.rotate(i * STEP);
      const g = x.createRadialGradient(0, 0, 300, 0, 0, 482); g.addColorStop(0, lo); g.addColorStop(0.45, hi); g.addColorStop(1, lo);
      band(x, 366, 482, g, 2.5); const p = x.createRadialGradient(0, 0, 268, 0, 0, 362); p.addColorStop(0, 'rgba(0,0,0,.75)'); p.addColorStop(0.5, lo); p.addColorStop(1, 'rgba(0,0,0,.5)');
      band(x, 270, 360, lo, 3); band(x, 270, 360, p, 3);
      const [cx, cr] = [-424, 50]; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 14; x.shadowOffsetY = 3; x.fillStyle = GOLD(x, 40); x.beginPath(); x.arc(0, cx, cr + 3, 0, 7); x.fill(); x.shadowColor = 'transparent';
      x.beginPath(); x.arc(0, cx, cr, 0, 7); x.clip();
      if (id === R.ZERO) x.drawImage(zero, -cr, cx - cr, cr * 2, cr * 2); else { const n = +id.split('-')[1], t = R.TYPES.indexOf(R.type(id)); x.drawImage(sheet, n * 200, t * 280 + 14, 200, 200, -cr, cx - cr, cr * 2, cr * 2); }
      x.restore();
    });
    x.lineWidth = 5; x.strokeStyle = GOLD(x, 360); [363, 268].forEach((r) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
    const bowl = x.createRadialGradient(-60, -90, 20, 0, 0, 266); bowl.addColorStop(0, '#7b3044'); bowl.addColorStop(0.55, '#43141f'); bowl.addColorStop(1, '#13060a'); disc(x, 266, bowl);
    for (let i = 0; i < 4; i++) {                               // the turret: four gold arms and a knob
      x.save(); x.rotate(i * Math.PI / 2); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.fillStyle = GOLD(x, 70);
      x.beginPath(); x.moveTo(-17, 0); x.lineTo(-9, -168); x.lineTo(9, -168); x.lineTo(17, 0); x.fill(); x.beginPath(); x.arc(0, -178, 21, 0, 7); x.fill(); x.restore();
    }
    x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 26; x.shadowOffsetY = 10; disc(x, 74, GOLD(x, 74)); x.shadowColor = 'transparent';
    const knob = x.createRadialGradient(-18, -22, 4, 0, 0, 52); knob.addColorStop(0, '#fffbe9'); knob.addColorStop(0.4, '#ffd36e'); knob.addColorStop(1, '#8a5f1c'); disc(x, 50, knob);
  }
  G.MGWheel = { COLOR, STEP, rim, plate };
})(window);
