/* Bench v2 (Phase 76, plan 76-02): the build-up before a big card flips in the pack reveal row.
   D-01 / D-02 (calm, Gandalf 7 Dec): a foil card only gives a short shake and flips, a Confetti, Wavey or Dubbel zien a little longer
         than a Holo. No rays, no hard shake, no flash: its light is the glow after the flip (js/app/fx-pull.js).
         Common / Uncommon flip at once.
   D-03: a tap during the build-up ends only this card's build-up and shows it; no state survives, so the next big card
         gets its own build-up. D-04: the Pack haul is untouched. D-13: Animations Off / reduced motion flip at once.
   window.MosjesPackFx = { tier(card), tease(el, i, card, flipNow) }. Styles: css/fx-pack.css. */
(function (global) {
  'use strict';
  const GLOW = ((global.MOSJES_PACKS || {}).booster || {}).hintGlow || {};
  const glowOf = (c) => (c && (GLOW[c.finish] || GLOW[c.kind])) || '';
  /* 'top' for a rainbow glow (Confetti), 'big' for holo, null for a quick flip. */
  function tier(card) {
    const g = glowOf(card);
    return (g === 'rainbow' || g === 'wavey' || g === 'dubbel') ? 'top' : (g === 'gold' || g === 'holo') ? 'big' : null;
  }

  function tease(el, i, card, flipNow) {
    const t = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!t || !M || !M.on() || !btn || btn.classList.contains('up')) { flipNow(); return; }
    const slot = btn.closest('.rslot');
    // Sound (js/app/sfx.js, 8 Dec): the flute starts with the build-up, so a holo / rare / confetti pull hits sooner.
    if (global.MosjesSfx && (card.rarity === 'rare' || card.finish === 'holo' || card.finish === 'confetti')) setTimeout(() => global.MosjesSfx.flute(), 350);   // 8 Dec: a bit after the build-up starts

    function cleanup() {
      slot.classList.remove('pfx-shake');
      btn.classList.remove('pfx-glow');
    }

    const k = t === 'top' ? ['tease-top', 0.2, 0.35] : ['tease', 0.3, 0.4];
    const steps = [
      { stage: 'glow', ms: M.ms(k[0], k[1]), go: () => btn.classList.add('pfx-glow') },
      { stage: 'shake', ms: M.ms(k[0], k[2]), go: () => slot.classList.add('pfx-shake') }
    ];
    // The flip happens in done, so a tap during the build-up shows this card at once (D-03). D-14: a big pull buzzes.
    const done = () => { if (global.UI && global.UI.buzz) global.UI.buzz([30, 40, 60]); flipNow(); };   // the finish's own buzz (fx-pull.js) wins
    M.run('tease', steps, done, { tapSkip: true, passThrough: '[data-do], .app-back', cleanup });
  }

  global.MosjesPackFx = { tier, tease };
})(window);
