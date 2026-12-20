/* Bench v2: the light band of a Spiegelgoud slab case (css/slab-cases.css, Gandalf 20 Dec). It follows your mouse or finger
   over the ONE slab under the pointer; every other gold slab stays still with its resting sheen, so a grid of slabs costs
   nothing. The band is added the first time a slab is lit, and moves by transform only (one write per frame).
   Off with reduced motion or the game's animations off (the css hides it too). */
(function (global) {
  'use strict';
  const doc = global.document;
  const still = () => doc.documentElement.dataset.anim === 'off' ||
    !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let lit = null, x = 0.5, frame = 0;

  function bandOf(slab) {
    let b = slab.querySelector(':scope > .gold-band');
    if (!b) {
      b = doc.createElement('span');
      b.className = 'gold-band';
      b.setAttribute('aria-hidden', 'true');
      b.appendChild(doc.createElement('i'));
      slab.insertBefore(b, slab.firstChild);
    }
    return b;
  }
  function off() {
    if (lit) { const b = lit.querySelector(':scope > .gold-band'); if (b) b.classList.remove('on'); }
    lit = null;
  }
  function draw() {
    frame = 0;
    if (!lit) return;
    const b = bandOf(lit);
    b.firstChild.style.transform = 'translateX(' + ((x - 0.5) * 50).toFixed(1) + '%)';   // the band is twice the slab wide
    b.classList.add('on');
  }
  function move(e) {
    const slab = e.target && e.target.closest ? e.target.closest('.mslab.cs-gold') : null;
    if (!slab || still()) { off(); return; }
    if (slab !== lit) { off(); lit = slab; }
    const r = slab.getBoundingClientRect();
    x = r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0.5;
    if (!frame) frame = global.requestAnimationFrame(draw);
  }
  const lift = (e) => { if (e.pointerType !== 'mouse') off(); };

  doc.addEventListener('pointermove', move, { passive: true });
  doc.addEventListener('pointerdown', move, { passive: true });
  doc.addEventListener('pointerup', lift, { passive: true });
  doc.addEventListener('pointercancel', lift, { passive: true });
  doc.documentElement.addEventListener('pointerleave', off, { passive: true });

  global.MosjesGoldShine = { off };
})(window);
