/* Bench v2 (Gandalf, 7 Dec 2026): the celebration when you turn over a foil card from a pack. Never for a Normal card.
   The card lifts out of its slot to the middle of the screen, lights go off behind it, then it flies back.
   It grows with the finish: Holo (pearl glow, ring, sparkles) < Confetti (rainbow rays, flash, confetti, shake)
   < Wavey (blue double rays, three rings, scales and stars, then a second flash with a sparkle rain).
   Runs on MomentFx ('pull'): tap to close, Animations Off / reduced motion show nothing extra (the card is already up).
   Light for a phone: the big copy of the card stands still, and the cards underneath stop moving while it plays.
   window.MosjesPullFx = { tier(card), play(screenEl, i, card) }. Styles: css/fx-pull.css. */
(function (global) {
  'use strict';
  const SHOW = {
    holo: { word: 'HOLO!', rays: 0, rings: 1, bits: 16, shapes: ['star'], buzz: [30, 40, 60] },
    confetti: { word: 'CONFETTI!', rays: 1, rings: 2, bits: 44, shapes: ['paper', 'paper', 'star'], flash: true, shake: true, buzz: [40, 50, 40, 50, 140] },
    wavey: { word: 'WAVEY!!!', rays: 2, rings: 3, bits: 40, shapes: ['scale', 'star'], flash: true, shake: true, encore: true, buzz: [60, 50, 60, 50, 60, 50, 260] }
  };
  const tier = (card) => (card && SHOW[card.finish] ? card.finish : null);

  /* Where the big card goes: the middle, as large as fits with the word above and the name below. */
  function place() {
    const vw = global.innerWidth, vh = global.innerHeight;
    const w = Math.min(vw * 0.68, vh * 0.56 * 5 / 7, 420), h = w * 7 / 5;
    return { vw, vh, w, h, x: (vw - w) / 2, y: vh * 0.5 - h / 2, cx: vw / 2, cy: vh * 0.5 };
  }

  function build(layer, kind, btn, card) {
    const B = global.MosjesPullBits, S = SHOW[kind], P = place(), from = btn.getBoundingClientRect();
    const root = B.el('div', 'pull pull-' + kind, layer);
    root.style.setProperty('--cx', P.cx + 'px');
    root.style.setProperty('--cy', P.cy + 'px');
    root.style.setProperty('--hw', P.w + 'px');
    const bg = B.el('div', 'pull-bg', root);
    B.el('div', 'pull-dim', bg);
    for (let i = 0; i < S.rays; i++) B.el('div', 'pull-rays r' + i, bg);
    B.el('div', 'pull-glow', bg);
    for (let i = 0; i < S.rings; i++) {
      const r = B.el('div', 'mfx-ring pull-ring' + (kind === 'confetti' ? ' rainbow' : ''), bg);
      r.style.setProperty('--i', i);
    }
    const stage = B.el('div', 'pull-stage' + (S.shake ? ' mfx-shake-big' : ''), root);
    const hero = B.el('div', 'pull-hero', stage);
    Object.assign(hero.style, { left: P.x + 'px', top: P.y + 'px', width: P.w + 'px', height: P.h + 'px' });
    hero.style.setProperty('--dx', (from.left + from.width / 2 - P.cx) + 'px');
    hero.style.setProperty('--dy', (from.top + from.height / 2 - P.cy) + 'px');
    hero.style.setProperty('--s', String(from.width / P.w));
    const face = btn.querySelector('.face.front .mc');
    if (face) { const copy = face.cloneNode(true); copy.classList.remove('anim'); hero.appendChild(copy); }
    B.el('b', 'pull-shine', B.el('div', 'pull-clip', hero));
    const fore = B.el('div', 'pull-fore', root);
    const word = B.word(S.word);
    word.style.top = (P.y - 12) + 'px';
    fore.appendChild(word);
    const name = B.el('div', 'pull-name', fore);
    name.style.top = (P.y + P.h + 14) + 'px';
    name.textContent = (global.MosjesStore.card(card.id) || {}).name || '';
    B.burst(fore, { n: S.bits, x: P.cx, y: P.cy, reach: Math.min(P.vw * 0.55, P.h * 0.9), shapes: S.shapes });
    if (S.flash) B.el('div', 'mfx-flash', root);   // not .big: that one stays white
    return { root, fore, P };
  }

  function play(el, i, card) {
    const kind = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!kind || !M || !M.on() || !btn) return;
    const S = SHOW[kind], page = el.querySelector('.packs-page'), name = 'pull-' + kind;
    let fx = null;
    const burst = () => {
      fx = build(M.layer(), kind, btn, card);
      btn.classList.add('pfx-lifted');
      if (global.UI && global.UI.buzz) global.UI.buzz(S.buzz);
    };
    const encore = () => {
      global.MosjesPullBits.rain(fx.fore, 26, fx.P.vw, fx.P.vh);
      global.MosjesPullBits.el('div', 'mfx-flash', fx.root);
      fx.root.classList.add('encore');
    };
    const steps = [{ stage: 'turn', ms: M.ms('move', 1.1) }, { stage: 'burst', ms: M.ms(name, S.encore ? 0.55 : 1), go: burst }];
    if (S.encore) steps.push({ stage: 'encore', ms: M.ms(name, 0.45), go: encore });
    steps.push({ stage: 'out', ms: M.ms('move'), go: () => fx.root.classList.add('out') });
    if (page) page.classList.add('pfx-party');
    M.run('pull', steps, null, {
      tapSkip: true,
      cleanup: () => { if (page) page.classList.remove('pfx-party'); btn.classList.remove('pfx-lifted'); }
    });
  }

  global.MosjesPullFx = { tier, play };
})(window);
