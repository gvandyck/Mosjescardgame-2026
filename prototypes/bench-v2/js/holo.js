/* Bench v2: the holo inspect effect (handoff 29 Nov 2026, "Holo Card Inspect Effect").
   Our own code, written from the prototype (holo-card-prototype.html); nothing from the GPL pokemon-cards-css repo.
   - Every card in a holo host tilts toward the pointer and gets a soft glare that follows it.
   - The finish (Holo, Confetti; 30 Nov design, css/finish.css) is drawn by MosjesCards.renderCard(card, { finish }).
     Here the pointer drives its light with the variables of docs/design/card-face-final/reference.html
     (--lx --ly --lx2 --ly2 for Confetti, --hx --hy for the Holo prism) plus .live on .holo-3d.
   - pop(): the Collection card flies from the grid into its viewer, spinning once (real card back halfway).
   One requestAnimationFrame loop for every card; it stops when everything is still.
   Markup: <span class="holo-host" data-holo="1"> <div class="holo-3d"> .mc [+ .hback] </div> </span>.
   The host is measured (it never moves); the .holo-3d inside it gets the transform. */
(function (global) {
  'use strict';
  const HOLO_STRENGTH = 0.5;                 // foil strength, 1 = the prototype; tune in playtests
  const BACK_SRC = 'img/card-back.svg';      // the chosen back (Card Back.md, 31 Oct): XXL Obby marks, eclipse, pinline
  const RM = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.style.setProperty('--holo-k', HOLO_STRENGTH);

  /* A card is foil when renderCard gave it a finish (Holo or Confetti: class fin-holo / fin-confetti). */
  const isFoil = (html) => /class="mc [^"]*\bfin-(holo|confetti|vissa)\b/.test(String(html));

  const GLARE = '<i class="hl-glare" aria-hidden="true"></i>';

  /* The glare on top of renderCard's HTML (the finish itself is drawn by renderCard, css/finish.css).
     opts.glare = false: no glare on the card (a slab has its glare on the case). */
  function layers(html, id, opts) {
    return opts && opts.glare === false ? html : html.replace(/<\/article>$/, GLARE + '</article>');
  }
  /* Any object that tilts as one piece (a slab: case + label + card). Put caseGlare() inside its case. */
  const wrap = (inner, opts) => '<span class="holo-host' + (opts && opts.cls ? ' ' + opts.cls : '') + '" data-holo="' + ((opts && opts.range) || 1) + '"><span class="holo-3d">' + inner + '</span></span>';
  const caseGlare = () => '<i class="hl-glare hl-case" aria-hidden="true"></i>';

  /* A card wrapped for the effect. opts: { range: tilt scale (1 = ±10°/±12.5°), back: add the card back (pop-out) } */
  function card(html, id, opts) {
    opts = opts || {};
    return '<span class="holo-host' + (opts.cls ? ' ' + opts.cls : '') + '" data-holo="' + (opts.range || 1) + '"><span class="holo-3d">' + layers(html, id) +
      (opts.back ? '<span class="hback" aria-hidden="true"><img src="' + BACK_SRC + '" alt="" draggable="false"></span>' : '') + '</span></span>';
  }

  /* Springs: vel += (target - v) * k; vel *= 1 - d; v += vel (values from the handoff's table). */
  const spring = (v, k, d) => ({ v, t: v, vel: 0, k, d });
  function step(s) { if (RM()) { s.v = s.t; s.vel = 0; return; } s.vel += (s.t - s.v) * s.k; s.vel *= 1 - s.d; s.v += s.vel; }
  const still = (s) => Math.abs(s.t - s.v) < 0.05 && Math.abs(s.vel) < 0.05;   // then snapped exactly (invisible)

  const items = new Map();   // host element → item
  function item(host) {
    let it = items.get(host);
    if (!it) {
      it = { host, el: host.querySelector('.holo-3d'), range: +host.dataset.holo || 1,
        rx: spring(0, 0.035, 0.38), ry: spring(0, 0.035, 0.38), mx: spring(50, 0.04, 0.36), my: spring(50, 0.04, 0.36), o: spring(0, 0.04, 0.4),
        tx: spring(0, 0.022, 0.42), ty: spring(0, 0.022, 0.42), sc: spring(1, 0.022, 0.42), spin: spring(0, 0.016, 0.36), done: null };
      items.set(host, it);
    }
    return it;
  }
  const SPR = ['rx', 'ry', 'mx', 'my', 'o', 'tx', 'ty', 'sc', 'spin'];

  function render(it) {
    const el = it.el, s = el.style, mx = it.mx.v, my = it.my.v;
    s.transform = 'translate3d(' + it.tx.v + 'px,' + it.ty.v + 'px,0) scale(' + it.sc.v + ') perspective(900px) rotateY(' + (it.ry.v + it.spin.v) + 'deg) rotateX(' + it.rx.v + 'deg)';
    s.setProperty('--mx', mx + '%'); s.setProperty('--my', my + '%');
    s.setProperty('--bx', (50 + (mx - 50) * 0.5) + '%'); s.setProperty('--by', (50 + (my - 50) * 0.5) + '%');
    s.setProperty('--sx', (100 - mx) + '%'); s.setProperty('--o', it.o.v.toFixed(3));
    // The finish light (card-face.css): 220% masks sit at (1.1 - f) / 1.2, 200% masks at 1 - f.
    const fx = mx / 100, fy = my / 100, pc = (v) => (v * 100).toFixed(1) + '%';
    s.setProperty('--lx', pc((1.1 - fx) / 1.2)); s.setProperty('--ly', pc((1.1 - fy) / 1.2));
    s.setProperty('--lx2', pc((0.1 + fx) / 1.2)); s.setProperty('--ly2', pc((0.1 + fy) / 1.2));
    s.setProperty('--hx', pc(1 - fx)); s.setProperty('--hy', pc(1 - fy));
    el.classList.toggle('live', it.o.v > 0.02);
  }
  let raf = 0, last = 0;
  /* The springs are tuned per 60 fps frame; a slow frame runs extra steps (max 6) so the motion keeps its speed. */
  function tick(now) {
    raf = 0;
    const n = last ? Math.max(1, Math.min(6, Math.round((now - last) / 16.667))) : 1;
    last = now;
    let busy = false;
    items.forEach((it, host) => {
      if (!host.isConnected) { items.delete(host); return; }
      for (let i = 0; i < n; i++) SPR.forEach((k) => step(it[k]));
      render(it);
      if (SPR.some((k) => !still(it[k]))) busy = true;
      else if (!it.done) { SPR.forEach((k) => { it[k].v = it[k].t; it[k].vel = 0; }); render(it); items.delete(host); }   // at rest: snap exactly, forget it (rebuilt on the next hover)
      if (it.done && settled(it)) { const f = it.done; it.done = null; f(); }
    });
    if (busy) raf = global.requestAnimationFrame(tick); else last = 0;
  }
  const kick = () => { if (!raf) raf = global.requestAnimationFrame(tick); };
  /* Close enough to call the fly-back finished (the spring tail is long). */
  const settled = (it) => Math.abs(it.tx.t - it.tx.v) < 1 && Math.abs(it.ty.t - it.ty.v) < 1 && Math.abs(it.sc.t - it.sc.v) < 0.01 && Math.abs(it.spin.v) < 3;

  function aim(it, e) {
    const r = it.host.getBoundingClientRect();
    if (!r.width) return;
    const px = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
    const py = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
    const k = it.range * (RM() ? 0.3 : 1);
    it.ry.t = -(px - 50) / 5 * k; it.rx.t = (py - 50) / 4 * k; it.mx.t = px; it.my.t = py; it.o.t = 1; kick();
  }
  function rest(it) { it.rx.t = 0; it.ry.t = 0; it.mx.t = 50; it.my.t = 50; it.o.t = 0; kick(); }

  /* Delegated pointer handling, so cards drawn later (hand re-renders) need no wiring. */
  let cur = null, down = null, dragged = false;
  const hostOf = (t) => (t && t.closest ? t.closest('[data-holo]') : null);
  function move(e) {
    const h = hostOf(e.target);
    if (cur && cur !== h) { rest(item(cur)); cur = null; }
    if (!h) return;
    if (e.pointerType === 'touch' && !down) return;   // a finger only tilts while it's down
    cur = h; aim(item(h), e);
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) dragged = true;
  }
  function up() { down = null; if (cur) { rest(item(cur)); cur = null; } }
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; dragged = false; if (e.pointerType === 'touch') move(e); }, { passive: true });
  document.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') up(); else down = null; }, { passive: true });
  document.addEventListener('pointercancel', up, { passive: true });
  document.addEventListener('pointerout', (e) => { if (cur && !cur.contains(e.relatedTarget)) { rest(item(cur)); cur = null; } }, { passive: true });

  /* Pop-out: the card in `toHost` (its real place, e.g. in the Collection viewer) starts on top of `fromEl`
     (the grid card) and flies home, spinning one turn. */
  const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  function offset(it, fromEl) {
    const a = fromEl.getBoundingClientRect(), b = it.host.getBoundingClientRect(), ca = centre(a), cb = centre(b);
    return { tx: ca[0] - cb[0], ty: ca[1] - cb[1], sc: b.width ? Math.max(0.05, a.width / b.width) : 1 };
  }
  function pop(toHost, fromEl) {
    const it = item(toHost), o = fromEl ? offset(it, fromEl) : { tx: 0, ty: 0, sc: 0.6 };
    it.done = null;
    it.tx.v = o.tx; it.ty.v = o.ty; it.sc.v = o.sc; it.tx.t = 0; it.ty.t = 0; it.sc.t = 1;
    if (!RM()) it.spin.v += 360;
    else SPR.forEach((k) => step(it[k]));   // reduced motion: home at once
    render(it); kick();
  }
  /* Fly back onto fromEl (spinning the other way), then call done. */
  function unpop(toHost, fromEl, done) {
    const it = item(toHost);
    const o = fromEl && fromEl.isConnected ? offset(it, fromEl) : { tx: 0, ty: 0, sc: 0.6 };
    it.tx.t = o.tx; it.ty.t = o.ty; it.sc.t = o.sc;
    if (!RM()) it.spin.v -= 360;
    rest(it);
    it.done = done || (() => {});
    if (RM()) { SPR.forEach((k) => step(it[k])); render(it); const f = it.done; it.done = null; f(); return; }
    kick();
  }
  /* True when the last press was a drag (a finger tilting the card), so the click after it isn't a tap. */
  const wasDrag = () => dragged;

  global.MosjesHolo = { HOLO_STRENGTH, BACK_SRC, isFoil, layers, card, wrap, caseGlare, pop, unpop, wasDrag, _items: items };
})(window);
