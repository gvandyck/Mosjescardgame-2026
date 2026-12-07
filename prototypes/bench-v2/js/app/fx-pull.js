/* Bench v2 (Gandalf, 7 Dec 2026): the celebration when you turn over a foil card from a pack. Never for a Normal card.
   The card NEVER moves ("KEEP it in place and just do a cool glow behind the card"): it flips where it lies and the light
   comes up behind it, inside its li.rslot, so nothing is drawn over the card and the screen is not darkened.
   Calm (Gandalf, 7 Dec: "make the Confetti and Wavey reveals calmer too"): no flash, rays, rings, rain or shake.
   Holo: only that soft glow. Confetti: a stronger rainbow glow, CONFETTI! and a few pieces of confetti.
   Wavey: the strongest, blue glow, WAVEY!!! and a few wave scales. No tap is ever held up.
   Runs on MomentFx ('pull'): Animations Off / reduced motion show nothing extra.
   window.MosjesPullFx = { tier(card), play(screenEl, i, card), soft() }. Styles: css/fx-pull.css. */
(function (global) {
  'use strict';
  const SHOW = {
    holo: { buzz: [30, 40, 60] },
    confetti: { word: 'CONFETTI!', bits: 14, shapes: ['paper', 'paper', 'star'], buzz: [40, 50, 40, 50, 140] },
    wavey: { word: 'WAVEY!!!', bits: 12, shapes: ['scale', 'star'], buzz: [60, 50, 60, 50, 60, 50, 260] }
  };
  const tier = (card) => (card && SHOW[card.finish] ? card.finish : null);
  /* True while a celebration plays: taps (the next card, the buttons) go straight through. */
  const soft = () => !!global.MomentFx && global.MomentFx.kind === 'pull';

  /* The light behind the card: the first child of its slot, under the card (css .pull-aura). */
  function aura(kind, slot) {
    const B = global.MosjesPullBits, a = B.el('div', 'pull-aura pull-' + kind);
    a.setAttribute('aria-hidden', 'true');
    B.el('i', '', B.el('div', 'pull-swirl', a));
    B.el('div', 'pull-halo', a);
    slot.insertBefore(a, slot.firstChild);
    return a;
  }

  /* Confetti and Wavey only: the name and a few flying bits in #mfx, round the card where it lies. */
  function show(layer, kind, btn) {
    const B = global.MosjesPullBits, S = SHOW[kind], r = btn.getBoundingClientRect(), vw = global.innerWidth;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const root = B.el('div', 'pull pull-' + kind, layer);
    const word = B.word(S.word);
    root.appendChild(word);
    const half = word.offsetWidth / 2 + 8;   // over the card, but never off the screen
    word.style.left = Math.max(half, Math.min(vw - half, cx)) + 'px';
    word.style.top = Math.max(word.offsetHeight + 8, r.top - 8) + 'px';
    B.burst(root, { n: S.bits, x: cx, y: cy, reach: Math.min(vw * 0.3, Math.max(r.height * 0.6, 120)), shapes: S.shapes });
    return root;
  }

  function play(el, i, card) {
    const kind = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!kind || !M || !M.on() || !btn) return;
    const S = SHOW[kind], slot = btn.closest('.rslot'), row = slot.parentElement;
    let light = null, fx = null;
    const burst = () => {
      row.classList.add('pfx-glowing');
      slot.classList.add('pfx-lit');
      el.classList.add('pfx-clip');
      light = aura(kind, slot);
      if (S.word) fx = show(M.layer(), kind, btn);
      if (global.UI && global.UI.buzz) global.UI.buzz(S.buzz);
    };
    const steps = [
      { stage: 'turn', ms: M.ms('move', 1.1) },
      { stage: 'burst', ms: M.ms('pull-' + kind), go: burst },
      { stage: 'out', ms: M.ms('move'), go: () => { light.classList.add('out'); if (fx) fx.classList.add('out'); } }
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
