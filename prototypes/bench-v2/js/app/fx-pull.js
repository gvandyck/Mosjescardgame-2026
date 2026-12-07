/* Bench v2 (Gandalf, 7 Dec 2026): the glow when you turn over a foil card from a pack. Never for a Normal card.
   The card never moves: it flips where it lies and a glow comes up behind it, inside its li.rslot. No words, no bits,
   no dimming. The same glow for all three, only the colours differ (css/fx-pull.css):
   Holo pink-gold, Confetti rainbow, Wavey gold and ice. No tap is ever held up.
   Runs on MomentFx ('pull'): Animations Off / reduced motion show nothing extra.
   window.MosjesPullFx = { tier(card), play(screenEl, i, card), soft() }. */
(function (global) {
  'use strict';
  const BUZZ = { holo: [30, 40, 60], confetti: [40, 50, 40, 50, 140], wavey: [60, 50, 60, 50, 60, 50, 260] };
  const tier = (card) => (card && BUZZ[card.finish] ? card.finish : null);
  /* True while a glow plays: taps (the next card, the buttons) go straight through. */
  const soft = () => !!global.MomentFx && global.MomentFx.kind === 'pull';

  /* The light behind the card: the first child of its slot, under the card (css .pull-aura). */
  function aura(kind, slot) {
    const a = document.createElement('div');
    a.className = 'pull-aura pull-' + kind;
    a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<div class="pull-swirl"><i></i></div><div class="pull-halo"></div>';
    slot.insertBefore(a, slot.firstChild);
    return a;
  }

  function play(el, i, card) {
    const kind = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!kind || !M || !M.on() || !btn) return;
    const slot = btn.closest('.rslot'), row = slot.parentElement;
    let light = null;
    const burst = () => {
      row.classList.add('pfx-glowing');
      slot.classList.add('pfx-lit');
      el.classList.add('pfx-clip');
      light = aura(kind, slot);
      if (global.UI && global.UI.buzz) global.UI.buzz(BUZZ[kind]);
    };
    const steps = [
      { stage: 'turn', ms: M.ms('move', 1.1) },
      { stage: 'burst', ms: M.ms('pull-' + kind), go: burst },
      { stage: 'out', ms: M.ms('move'), go: () => light.classList.add('out') }
    ];
    M.run('pull', steps, null, {
      tapSkip: false,
      cleanup: () => {
        if (light) light.remove();
        row.classList.remove('pfx-glowing');
        slot.classList.remove('pfx-lit');
        el.classList.remove('pfx-clip');
      }
    });
  }

  global.MosjesPullFx = { tier, play, soft };
})(window);
