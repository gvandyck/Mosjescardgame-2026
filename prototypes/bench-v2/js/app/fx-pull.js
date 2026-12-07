/* Bench v2 (Gandalf, 7 Dec 2026): the celebration when you turn over a foil card from a pack. Never for a Normal card.
   The card NEVER moves ("KEEP it in place and just do a cool glow behind the card"): it flips where it lies and the light
   comes up behind it, inside its li.rslot, so nothing is drawn over the card and the screen is not darkened.
   Holo: only that soft glow, and it never holds up a tap. Confetti (stronger glow, rays, rings, confetti, flash) and
   Wavey (strongest, double rays, three rings, scales, then a second flash with a sparkle rain) add their name over the card.
   Runs on MomentFx ('pull'): Confetti and Wavey close on a tap; Animations Off / reduced motion show nothing extra.
   window.MosjesPullFx = { tier(card), play(screenEl, i, card), soft() }. Styles: css/fx-pull.css. */
(function (global) {
  'use strict';
  const SHOW = {
    holo: { buzz: [30, 40, 60] },
    confetti: { word: 'CONFETTI!', rays: 1, rings: 2, bits: 44, shapes: ['paper', 'paper', 'star'], flash: true, buzz: [40, 50, 40, 50, 140] },
    wavey: { word: 'WAVEY!!!', rays: 2, rings: 3, bits: 40, shapes: ['scale', 'star'], flash: true, encore: true, buzz: [60, 50, 60, 50, 60, 50, 260] }
  };
  const tier = (card) => (card && SHOW[card.finish] ? card.finish : null);
  let playing = null;
  /* True while only a Holo glow is playing: taps (the next card, the buttons) go straight through. */
  const soft = () => playing === 'holo' && !!global.MomentFx && global.MomentFx.kind === 'pull';

  /* The light behind the card: the first child of its slot, under the card (css .pull-aura). */
  function aura(kind, slot) {
    const B = global.MosjesPullBits, a = B.el('div', 'pull-aura pull-' + kind);
    a.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (SHOW[kind].rays || 0); i++) B.el('div', 'pull-rays r' + i, a);
    B.el('i', '', B.el('div', 'pull-swirl', a));
    B.el('div', 'pull-halo', a);
    slot.insertBefore(a, slot.firstChild);
    return a;
  }

  /* Confetti and Wavey only: name, rings and flying bits in #mfx, all centred on the card where it lies. */
  function show(layer, kind, btn) {
    const B = global.MosjesPullBits, S = SHOW[kind], r = btn.getBoundingClientRect();
    const vw = global.innerWidth, vh = global.innerHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const root = B.el('div', 'pull pull-' + kind, layer);
    root.style.setProperty('--cx', cx + 'px');
    root.style.setProperty('--cy', cy + 'px');
    for (let i = 0; i < S.rings; i++) {
      const ring = B.el('div', 'mfx-ring pull-ring' + (kind === 'confetti' ? ' rainbow' : ''), root);
      ring.style.setProperty('--i', i);
    }
    const fore = B.el('div', 'pull-fore', root);
    const word = B.word(S.word);
    fore.appendChild(word);
    const half = word.offsetWidth / 2 + 8;   // over the card, but never off the screen
    word.style.left = Math.max(half, Math.min(vw - half, cx)) + 'px';
    word.style.top = Math.max(word.offsetHeight + 8, r.top - 8) + 'px';
    B.burst(fore, { n: S.bits, x: cx, y: cy, reach: Math.min(vw * 0.45, Math.max(r.height * 0.9, 190)), shapes: S.shapes });
    if (S.flash) B.el('div', 'mfx-flash', root);   // not .big: that one stays white
    return { root, fore, vw, vh };
  }

  function play(el, i, card) {
    const kind = tier(card), M = global.MomentFx;
    const btn = el.querySelector('.rcard[data-flip="' + i + '"]');
    if (!kind || !M || !M.on() || !btn) return;
    const S = SHOW[kind], page = el.querySelector('.packs-page'), name = 'pull-' + kind;
    const slot = btn.closest('.rslot'), row = slot.parentElement, calm = kind === 'holo';
    let light = null, fx = null;
    const burst = () => {
      row.classList.add('pfx-glowing');
      slot.classList.add('pfx-lit');
      el.classList.add('pfx-clip');
      light = aura(kind, slot);
      if (!calm) fx = show(M.layer(), kind, btn);
      if (global.UI && global.UI.buzz) global.UI.buzz(S.buzz);
    };
    const encore = () => {
      global.MosjesPullBits.rain(fx.fore, 26, fx.vw, fx.vh);
      global.MosjesPullBits.el('div', 'mfx-flash', fx.root);
      light.classList.add('encore');
    };
    const steps = [{ stage: 'turn', ms: M.ms('move', 1.1) }, { stage: 'burst', ms: M.ms(name, S.encore ? 0.55 : 1), go: burst }];
    if (S.encore) steps.push({ stage: 'encore', ms: M.ms(name, 0.45), go: encore });
    steps.push({ stage: 'out', ms: M.ms('move'), go: () => { light.classList.add('out'); if (fx) fx.root.classList.add('out'); } });
    M.run('pull', steps, null, {
      tapSkip: !calm,
      cleanup: () => {
        if (light) light.remove();
        row.classList.remove('pfx-glowing');
        slot.classList.remove('pfx-lit');
        el.classList.remove('pfx-clip');
        if (page) page.classList.remove('pfx-party');
      }
    });
    playing = kind;
    if (page && !calm) page.classList.add('pfx-party');   // after run(): it first cleans up the moment before
  }

  global.MosjesPullFx = { tier, play, soft };
})(window);
