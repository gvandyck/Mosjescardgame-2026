/* Bench v2: drag-to-rip for the Eclipse booster (Gandalf's brief, 29 Nov 2026). Geometry: js/eclipse/geom.js. Styles: css/screens/packs.css.
   Two copies of the pack: BODY (below the tear + the strip right of the tip) and FLAP (above the tear, left of the tip).
   Per frame only the two clip-paths, the flap's transform and one stroke offset (--rip-dash) change.
   window.MosjesRip: markup(pk), start(stage, hooks) → { auto(), undo(), p() }. hooks: open() → result or null, opened(res), deal(wrap, stackEls, res).
   The tearing sound follows p: js/app/tear-sound.js. */
(function (global, G, E, Tear) {
  'use strict';
  const RM = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const T = { flyMs: 800, stackAt: 350, stackMs: 800, dealAt: 1250, autoMs: 450 };

  // The torn edge in the pack's own 300×520 units (uniform scale, so pathLength-based dashes stay exact).
  const edge = () => '<svg class="rip-edge ep-clip" viewBox="0 0 300 520" aria-hidden="true">' +
    '<path class="glow" pathLength="100" d=""/><path pathLength="100" d=""/></svg>';   // the glow is a wider red stroke (30 Nov), not a filter
  /* The sealed pack: a stack (filled at the finish), the body and the flap. */
  function markup(pk) {
    const face = E.face(pk);
    return '<div class="rip-pack pack big' + (pk.free ? ' free' : '') + '" data-pack="' + pk.id + '">' +
      '<div class="rip-stack" aria-hidden="true"></div>' +
      '<div class="rip-piece rip-body">' + face + edge() + '</div>' +
      '<div class="rip-piece rip-flap">' + face + edge() + '</div></div>';
  }

  function start(stage, hooks) {
    const wrap = stage.querySelector('.rip-pack'), body = wrap.querySelector('.rip-body'), flap = wrap.querySelector('.rip-flap');
    const tear = G.makeTear(hooks.rng);
    const d = 'M' + tear.map((pt) => (pt[0] * 3).toFixed(2) + ' ' + (pt[1] * 5.2).toFixed(2)).join('L');
    wrap.querySelectorAll('.rip-edge path').forEach((pa) => pa.setAttribute('d', d));
    let p = 0, mode = 'idle', rect = null, raf = 0, pid = null;   // mode: idle | drag | back | auto | done

    function apply() {
      const R = G.regions(tear, G.tipOf(p));
      body.style.clipPath = G.clip(R.body);
      flap.style.clipPath = G.clip(R.flap);
      flap.style.transform = 'translate(' + R.tip + '%,' + R.y + '%) skewY(' + G.flapSkew(p) + 'deg) translate(' + (-R.tip) + '%,' + (-R.y) + '%)';
      wrap.style.setProperty('--rip-dash', (100 - 100 * p).toFixed(2));
    }
    function frame() {
      raf = 0;
      if (mode === 'back') { p = G.springBack(p); if (p === 0) mode = 'idle'; }
      apply();
      if (mode === 'back') kick();
    }
    const kick = () => { if (!raf) raf = global.requestAnimationFrame(frame); };
    apply();

    wrap.addEventListener('pointerdown', (e) => {
      if (mode !== 'idle' && mode !== 'back') return;
      const r = wrap.getBoundingClientRect();
      if (e.clientY - r.top > r.height * 0.3) return;   // only the top 30% starts a rip
      rect = r; mode = 'drag'; pid = e.pointerId;
      try { wrap.setPointerCapture(pid); } catch (_) { /* synthetic events */ }
      e.preventDefault();
      p = G.drag(p, e.clientX, r.left, r.width); kick();
      Tear.grab(p, r.width);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (mode !== 'drag') {   // the sheen follows the pointer while the pack waits
        if (mode === 'idle' && e.pointerType !== 'touch') { const r = wrap.getBoundingClientRect(); wrap.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); }
        return;
      }
      p = G.drag(p, e.clientX, rect.left, rect.width);
      Tear.move(p);
      if (G.autoFinish(p)) finish(); else kick();
    });
    const up = () => {
      if (mode !== 'drag') return;
      if (G.release(p) === 'finish') finish(); else { Tear.release(); mode = 'back'; kick(); }
    };
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('lostpointercapture', up);

    /* The "Rip it open" button: p → 1 in 450 ms (keyboard, reduced motion). */
    function auto() {
      if (mode === 'done' || mode === 'auto') return;
      mode = 'auto';
      const from = p, t0 = global.performance.now();
      Tear.grab(p, wrap.getBoundingClientRect().width);
      const run = (now) => {
        if (mode !== 'auto') return;
        const k = Math.min(1, (now - t0) * ((global.UI && global.UI.autoK) || 1) / T.autoMs);
        p = from + (1 - from) * k; apply();
        Tear.move(p);
        if (k < 1) global.requestAnimationFrame(run); else finish();
      };
      global.requestAnimationFrame(run);
    }

    /* Stop on the Auto button while the button rip runs: the strip springs back, the pack stays shut. */
    function undo() { if (mode === 'auto') { Tear.release(); mode = 'back'; kick(); } }

    function finish() {
      if (mode === 'done') return;
      const res = hooks.open();
      if (!res) { Tear.release(); mode = 'idle'; return; }
      Tear.snap();
      mode = 'done'; p = 1;
      if (raf) { global.cancelAnimationFrame(raf); raf = 0; }
      const R = G.regions(tear, 101), rm = RM();
      // 0 ms: the flap becomes the whole strip and flies off.
      body.style.clipPath = G.clip(R.body);
      flap.style.clipPath = G.clip(R.flap);
      flap.style.transformOrigin = '100% ' + R.y + '%';
      flap.style.transform = 'skewY(' + G.flapSkew(1) + 'deg)';
      wrap.style.setProperty('--rip-dash', '0');
      wrap.classList.add('ripped');
      // The cards, face down, inside the pack under the body.
      const stack = wrap.querySelector('.rip-stack');
      stack.innerHTML = res.cards.map((c, i) => '<span class="rip-sc" style="--i:' + i + '"><img src="' + global.MosjesHolo.BACK_SRC + '" alt="" draggable="false"></span>').join('');
      hooks.opened(res);
      const stackEls = Array.prototype.slice.call(stack.children);
      const live = (global.UI && global.UI.autoK) || 1;   // Auto's speed (fx-settings.js)
      if (rm) { flap.style.display = 'none'; stack.classList.add('up', 'now');
        global.setTimeout(() => hooks.deal(wrap, stackEls, res), T.dealAt / live); return; }   // no motion, the same pace: it never opens packs faster (30 Dec)
      void flap.offsetWidth;
      flap.classList.add('fly');
      flap.style.transform = 'translate(45%,-70%) rotate(32deg)';
      global.setTimeout(() => stack.classList.add('up'), T.stackAt / live);
      global.setTimeout(() => hooks.deal(wrap, stackEls, res), T.dealAt / live);
    }

    return { auto, undo, p: () => p, mode: () => mode, tear: () => tear };
  }

  global.MosjesRip = { markup, start, T };
})(window, window.MosjesRipGeom, window.MosjesEclipse, window.MosjesTear);
