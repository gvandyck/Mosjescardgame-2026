/* Bench v2 (Phase 76, plan 76-02): the build-up before a big card flips in the pack reveal row.
   D-01: a Confetti card plays glow → shake → harder shake → long rainbow rays → big white flash → flip (about 1.5 s).
   D-02: a Rare or Holo card plays glow → shake → short rays → flip (about 0.9 s); Common / Uncommon flip at once.
         The rays use the card's face-down hint colour (data/packs.json booster.hintGlow, the same lookup as reveal.js glowOf).
   D-03: a tap during the build-up ends only this card's build-up and shows it; no state survives, so the next big card
         gets its own build-up. D-04: the Pack haul is untouched. D-13: Animations Off / reduced motion flip at once.
   The rays go inside the card's li.rslot as a sibling before the .rcard, so they spin up BEHIND the card (never in #mfx).
   window.MosjesPackFx = { tier(card), tease(el, i, card, flipNow) }. Styles: css/fx-pack.css. */
(function (global) {
  'use strict';
  const GLOW = ((global.MOSJES_PACKS || {}).booster || {}).hintGlow || {};
  const glowOf = (c) => (c && (GLOW[c.finish] || GLOW[c.rarity])) || '';
  const RAY = { gold: 'var(--tease-gold)', holo: 'var(--tease-holo)', vissa: 'var(--tease-vissa)' };

  /* 'top' for a rainbow glow (Confetti), 'big' for gold / holo (Rare, Holo), null for a quick flip. */
  function tier(card) {
    const g = glowOf(card);
    return (g === 'rainbow' || g === 'vissa') ? 'top' : (g === 'gold' || g === 'holo') ? 'big' : null;
  }

  function tease(el, i, card, flipNow) {
    const t = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!t || !M || !M.on() || !btn || btn.classList.contains('up')) { flipNow(); return; }
    const slot = btn.closest('.rslot'), page = el.querySelector('.packs-page');
    const g = glowOf(card);

    function rays(rainbow, dur, size) {
      const s = slot.getBoundingClientRect(), b = btn.getBoundingClientRect();
      const r = document.createElement('div');
      r.className = 'mfx-rays' + (rainbow ? ' rainbow' : '');
      r.setAttribute('aria-hidden', 'true');
      r.style.left = (b.left - s.left + b.width / 2) + 'px';   // the card's centre inside its slot
      r.style.top = (b.top - s.top + b.height / 2) + 'px';
      if (!rainbow) r.style.setProperty('--ray', RAY[g]);
      r.style.setProperty('--ray-dur', dur);
      r.style.setProperty('--ray-size', size);
      slot.insertBefore(r, slot.firstChild);
    }
    function flash() {
      const f = document.createElement('div');
      f.className = 'mfx-flash big';
      M.layer().appendChild(f);
    }
    function cleanup() {
      slot.classList.remove('pfx-on', 'pfx-shake', 'pfx-shake-hard');
      btn.classList.remove('pfx-glow');
      if (page) page.classList.remove('pfx-busy');
      el.querySelectorAll('.rslot > .mfx-rays').forEach((r) => r.remove());
    }

    slot.classList.add('pfx-on');
    if (page) page.classList.add('pfx-busy');
    const glow = () => btn.classList.add('pfx-glow');
    const steps = t === 'big' ? [
      { stage: 'glow', ms: M.ms('tease', 0.3), go: glow },
      { stage: 'shake', ms: M.ms('tease', 0.4), go: () => slot.classList.add('pfx-shake') },
      { stage: 'rays', ms: M.ms('tease', 0.3), go: () => rays(false, 'calc(var(--dur-tease) * var(--fx-k) * .3)', '300%') }
    ] : [
      { stage: 'glow', ms: M.ms('tease-top', 0.2), go: glow },
      { stage: 'shake', ms: M.ms('tease-top', 0.3), go: () => slot.classList.add('pfx-shake') },
      { stage: 'shake-hard', ms: M.ms('tease-top', 0.25), go: () => { slot.classList.remove('pfx-shake'); slot.classList.add('pfx-shake-hard'); } },
      { stage: 'rays', ms: M.ms('tease-top', 0.15), go: () => rays(g === 'rainbow', 'calc(var(--dur-tease-top) * var(--fx-k) * .15)', '420%') },
      { stage: 'flash', ms: M.ms('tease-top', 0.1), go: flash }
    ];
    // The flip happens in done, so a tap during the build-up shows this card at once (D-03). D-14: a big pull buzzes.
    const done = () => { flipNow(); if (global.UI && global.UI.buzz) global.UI.buzz([30, 40, 60]); };
    M.run('tease', steps, done, { tapSkip: true, passThrough: '[data-do], .app-back', cleanup });
  }

  global.MosjesPackFx = { tier, tease };
})(window);
