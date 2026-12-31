/* Bench v2 (Gandalf, 7 Dec 2026): the glow when you turn over a foil card from a pack. Never for a Normal card.
   The card never moves: it flips where it lies and a glow comes up behind it, inside its li.rslot. No words, no bits,
   no dimming. The same glow for Holo, Confetti and Wavey, only the colours differ (css/fx-pull.css):
   Holo pink-gold, Confetti rainbow, Wavey gold and ice. Dubbel zien sees double: one red and one cyan glow, each off to
   its own side. No tap is ever held up.
   The glow STAYS as long as the card is on screen ("wheres the holo effect? im not seeing the glow": it used to fade after
   1.5 s, and a second foil cancelled the first). It leaves with the row (next pack, other screen), so there is nothing to
   clean up. Animations Off / reduced motion show the same glow standing still.
   window.MosjesPullFx = { tier(card), play(screenEl, i, card) }. */
(function (global) {
  'use strict';
  const BUZZ = { holo: [30, 40, 60], woozy: [40, 60, 40, 60, 80], grinna: [20, 30, 20, 30, 20, 30, 80], coderegen: [60, 90, 60, 160, 60, 90, 60], confetti: [40, 50, 40, 50, 140], wavey: [60, 50, 60, 50, 60, 50, 260], dubbel: [60, 90, 60, 160, 60, 90, 60] };
  const tier = (card) => (card && BUZZ[card.finish] ? card.finish : null);

  /* The light behind the card: the first child of its slot, under the card (css .pull-aura). */
  function aura(kind) {
    const a = document.createElement('div');
    a.className = 'pull-aura pull-' + kind;
    a.setAttribute('aria-hidden', 'true');
    a.innerHTML = kind === 'dubbel' ? '<div class="pull-ghost pull-ghost-red"></div><div class="pull-ghost pull-ghost-cyan"></div>'
      : '<div class="pull-swirl"><i></i></div><div class="pull-halo"></div>';
    return a;
  }

  function play(el, i, card) {
    const kind = tier(card);
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    const slot = btn && btn.closest('.rslot');
    if (!kind || !slot || slot.classList.contains('pfx-lit')) return;
    slot.classList.add('pfx-lit');
    slot.insertBefore(aura(kind), slot.firstChild);
    if (global.UI && global.UI.buzz) global.UI.buzz(BUZZ[kind]);
  }

  global.MosjesPullFx = { tier, play };
})(window);
