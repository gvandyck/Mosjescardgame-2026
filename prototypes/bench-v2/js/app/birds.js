/* Bench v2: the Birds frame, part 2: draws js/app/birds-fly.js on the two canvases js/app/pics.js puts behind and in front of
   the picture. css/frames.css gives the back canvas a short animation: when it starts, a picture with birds has just come on
   the page (or Animations was switched), so nothing runs while nobody wears them. Animations off = the birds hang still. */
(function (global) {
  'use strict';
  const doc = global.document, STILL_AT = 1, ACROSS = 2;   // ACROSS: canvas width in picture widths, as in css/frames.css
  let live = [], running = false;
  const still = () => global.UI.animMode() === 'off';

  function paint(canvas, birds, width) {
    if (canvas.width !== width) canvas.width = canvas.height = width;
    const g = canvas.getContext('2d'), mid = width / 2;
    g.clearRect(0, 0, width, width);
    g.lineWidth = width / 1200; g.lineJoin = 'round';   // a hair of its own colour closes the seams between triangles
    birds.forEach((b) => b.tris.forEach((tri) => {
      g.fillStyle = g.strokeStyle = tri.color;
      g.beginPath();
      tri.w.forEach((p) => { const s = (1 + p[2] * .28) * width / ACROSS; g.lineTo(mid + p[0] * s, mid - p[1] * s); });
      g.closePath(); g.fill(); g.stroke();
    }));
  }
  function draw(av, t) {
    const a = av.clientWidth, width = Math.round(a * ACROSS * Math.min(2, Math.max(1, global.devicePixelRatio || 1)));
    const birds = global.MosjesBirds.fly(t, a < 60 ? 1.6 : a < 100 ? 1.25 : 1).sort((x, y) => x.z - y.z);   // bigger birds on a small picture
    av.querySelectorAll('canvas').forEach((c) => paint(c, birds.filter((b) => b.front === !c.matches('.bk')), width));
  }
  function step(ms) {
    live = live.filter((av) => av.isConnected && av.clientWidth);
    const stop = still();
    live.forEach((av) => draw(av, stop ? STILL_AT : ms / 1000));
    running = !stop && live.length > 0;
    if (running) global.requestAnimationFrame(step);
  }
  doc.addEventListener('animationstart', (ev) => {
    if (!/^av-birds/.test(ev.animationName)) return;
    const av = ev.target.parentNode;
    if (!live.includes(av)) live.push(av);
    if (!running) { running = true; global.requestAnimationFrame(step); }
  });
})(window);
