/* Bench v2 (Gandalf, 7 Dec 2026): every foil card in the Collection, the Slab Vault, on Home and in a Profile showcase or display case (24 Dec) shimmers gently on its own
   (css/fx-foil.css). This only says WHICH cards: a foil in one of these places gets .shim while it is on screen, and loses
   it when it scrolls away, so off-screen cards cost nothing. Each card starts at its own point, so they never move in step.
   Finish only (fin-holo / fin-confetti / fin-wavey / fin-dubbel): plain copies stay still, the grade is never read.
   A Dubbel zien sways instead of getting the drifting light (css/finish-dubbel.css). */
(function (global) {
  'use strict';
  const FOIL = ' .mc:is(.fin-holo, .fin-confetti, .fin-wavey, .fin-dubbel, .fin-woozy, .fin-grinna, .fin-coderegen)';
  const SEL = ['.coll-grid', '.coll .vault', '.slabs-page .sh-slab', '.slabs-page .slab-grid', '.slabs-page .gr-card', '.hm-slab', '.dash .dslab', '.pf-show', '.vf']
    .map((where) => where + FOIL).join(', ');
  const screen = document.getElementById('screen');
  if (!screen || !global.IntersectionObserver) return;
  const io = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('shim', e.isIntersecting)));
  const watched = new Set();
  let n = 0, queued = false;
  function scan() {
    queued = false;
    watched.forEach((el) => { if (!el.isConnected) { io.unobserve(el); watched.delete(el); } });
    screen.querySelectorAll(SEL).forEach((el) => {
      if (watched.has(el)) return;
      el.style.setProperty('--shim-delay', -((n++ * 2.9) % 14).toFixed(1) + 's');
      watched.add(el);
      io.observe(el);
    });
  }
  /* The screens redraw with innerHTML: look again after each change (once per frame). */
  new MutationObserver(() => { if (!queued) { queued = true; global.requestAnimationFrame(scan); } })
    .observe(screen, { childList: true, subtree: true });
  scan();
})(window);
