/* Bench v2: confetti when the player presses OPEN (Gandalf, 7 Dec 2026: "add confetti to the opening", "player has to press OPEN").
   OPEN loads the page afresh (8 Dec: "confetti shooting when you open the new page up"): js/app/cloud/cloud-save.js leaves a
   note, and the new page bursts once its first screen is there. Reduced motion gets nothing. */
(function (global) {
  'use strict';
  const COLOURS = ['--ui-coin', '--ui-them', '--ui-accent', '--ui-boost', '--ui-text'];

  function burst() {
    if (global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    try { if (global.localStorage.getItem('mosjes.bench.anim') === 'off') return; } catch (e) { /* private mode */ }
    if (document.querySelector('.open-party')) return;   // OPEN and a present at once: one burst
    const box = document.createElement('div');
    box.className = 'open-party';
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:9999';
    document.body.appendChild(box);
    for (let i = 0; i < 160; i++) {
      const bit = document.createElement('i');
      bit.style.cssText = 'position:absolute;top:-24px;width:9px;height:15px;border-radius:2px;left:' + Math.random() * 100 +
        '%;background:var(' + COLOURS[i % COLOURS.length] + ')';
      box.appendChild(bit);
      bit.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (Math.random() * 220 - 110) + 'px,' + (global.innerHeight + 60) + 'px) rotate(' + (Math.random() * 1440 - 720) + 'deg)', opacity: .9 }
      ], { duration: 2600 + Math.random() * 2200, delay: Math.random() * 900, easing: 'cubic-bezier(.25,.45,.5,1)', fill: 'both' });
    }
    global.setTimeout(() => box.remove(), 6200);
  }

  global.MosjesParty = burst;

  let due = false;
  try { due = !!global.sessionStorage.getItem('mosjes.party'); global.sessionStorage.removeItem('mosjes.party'); } catch (e) { /* private mode */ }
  if (due) {
    const seen = new MutationObserver(() => { if (document.body.dataset.route) { seen.disconnect(); burst(); } });
    seen.observe(document.body, { attributes: true, attributeFilter: ['data-route'] });
  }
})(window);
