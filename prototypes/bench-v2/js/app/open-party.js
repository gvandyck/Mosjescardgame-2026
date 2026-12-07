/* Bench v2: confetti when the player presses OPEN (Gandalf, 7 Dec 2026: "add confetti to the opening", "player has to press OPEN").
   js/app/closed.js calls MosjesParty(); reduced motion gets nothing. */
(function (global) {
  'use strict';
  const COLOURS = ['--ui-coin', '--ui-them', '--ui-accent', '--ui-boost', '--ui-text'];

  function burst() {
    if (global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
})(window);
