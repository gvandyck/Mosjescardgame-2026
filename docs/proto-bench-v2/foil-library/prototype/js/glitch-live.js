/* Bench v2: the Glitch foil's bursts on the one card in focus (js/app/foil-focus.js). A burst is 2 to 5 quick frames
   (45 to 120 ms each) with a random wide split and two strips of the picture that slide sideways; then it rests for
   0.5 to 4.5 s, so no two glitches are the same (Gandalf, 22 Dec). It only sets the numbers css/finish-glitch.css reads.
   Timers only, and only while a Glitch card is in focus. Animations Off or reduced motion: no bursts at all. */
(function (global) {
  'use strict';
  const Focus = global.MosjesFoilFocus;
  if (!Focus) return;
  const VARS = ['--gx', '--gy', '--o1', '--x1', '--t1', '--h1', '--o2', '--x2', '--t2', '--h2'];
  const r = (a, b) => a + Math.random() * (b - a);
  let gl = null, timer = 0;

  function rest() { if (gl) VARS.forEach((v) => gl.style.removeProperty(v)); }
  function shake() {
    const big = Math.random() < 0.5, s = gl.style;
    s.setProperty('--gx', (r(big ? 0.5 : 0.3, big ? 1.1 : 0.5) * (Math.random() < 0.25 ? -1 : 1)).toFixed(2) + 'em');
    s.setProperty('--gy', r(-0.12, 0.12).toFixed(2) + 'em');
    [1, 2].forEach((n) => {
      s.setProperty('--o' + n, Math.random() < 0.75 ? '1' : '0');
      s.setProperty('--x' + n, r(-1.6, 1.6).toFixed(2) + 'em');
      s.setProperty('--t' + n, r(5, 85).toFixed(0) + '%');
      s.setProperty('--h' + n, r(2, 14).toFixed(0) + '%');
    });
  }
  /* left = frames still to go in this burst; 0 = rest, then start a new burst. */
  function frame(left) {
    timer = 0;
    if (!gl || !gl.isConnected || Focus.still()) { rest(); return; }
    if (left) shake(); else rest();
    timer = global.setTimeout(() => frame(left ? left - 1 : Math.round(r(2, 5))), left ? r(45, 120) : r(500, 4500));
  }
  function stop() { if (timer) global.clearTimeout(timer); timer = 0; rest(); }

  Focus.watch((el) => {
    stop();
    gl = el && el.classList.contains('fin-glitch') ? el.querySelector('.art .gl') : null;
    if (gl && !Focus.still()) frame(0);
  });
  global.MosjesGlitchLive = { running: () => !!timer };
})(window);
