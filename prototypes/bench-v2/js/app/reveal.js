/* Bench v2: deal + reveal row for the Eclipse booster (Gandalf's brief, 29 Nov 2026). Styles: css/screens/packs.css.
   Deal: each card moves from the stack in the pack to its place in the row (FLIP, 650 ms, 90 ms stagger); the pack drops away.
   Row: easiest to pull first, face down, tap to flip (rotateY, 700 ms, slight overshoot). The flip build-up follows data/packs.json booster.hintGlow.
   window.MosjesReveal: row(cards, hooks) markup, deal(stage, wrap, stackEls, hooks), flip(stage, i), all(stage), halt(). */
(function (global, Store, Holo) {
  'use strict';
  const RM = () => !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const T = { dealMs: 650, dealStagger: 90, flipMs: 700, allStagger: 160 };
  const live = () => (global.UI && global.UI.autoK) || 1;   // Auto's speed (fx-settings.js): 2x = every wait halved
  // Gandalf, 6 Dec 2026: "remove that glow, it ruins the surprise": face-down cards never glow, whatever is under them.
  // (The tap build-up in js/app/fx-pack.js still reads data/packs.json hintGlow.)
  const glowOf = () => '';
  const rank = (c) => -Store.weight(c.id);   // the harder to pull, the later

  /* Easiest to pull first, the shiny copy always last: Holo too (Gandalf, 7 Dec). The roll already does this; the row never trusts it. */
  const top = (c) => global.MosjesCopies.rank(c.id, c.finish);
  const order = (cards) => cards.map((c, i) => ({ c, i })).sort((a, b) => top(a.c) - top(b.c) || rank(a.c) - rank(b.c) || a.i - b.i).map((x) => x.c);

  function row(cards, hooks) {
    return '<ul class="rrow" role="list" style="--n:' + cards.length + '">' + cards.map((c, i) => {
      const g = glowOf(c), name = Store.card(c.id).name;
      return '<li class="rslot"><button class="rcard' + (g ? ' gl-' + g : '') + '" data-flip="' + i + '" data-kind="' + c.kind + '"' + (c.finish && c.finish !== 'normal' ? ' data-finish="' + c.finish + '"' : '') + ' aria-label="Flip card ' + (i + 1) + '" data-name="' + name.replace(/"/g, '&quot;') + '">' +
        (g ? '<span class="rglow" aria-hidden="true"></span>' : '') +
        '<span class="flip"><span class="face front">' + Holo.card(hooks.cardHtml(c), c.id) + '</span>' +
        '<span class="face back"><img src="' + Holo.BACK_SRC + '" alt="" draggable="false"></span></span></button>' +
        '<p class="rinfo" hidden>' + hooks.info(c) + '</p></li>';
    }).join('') + '</ul>';
  }

  /* Move the stack cards into the row. `place(rowHtml)` puts the row in the page (packs.js). */
  function deal(stage, wrap, stackEls, place) {
    const first = stackEls.map((el) => el.getBoundingClientRect());
    const pr = wrap.getBoundingClientRect();
    // The pack leaves the layout but stays where it is on screen, then drops away.
    Object.assign(wrap.style, { position: 'fixed', left: pr.left + 'px', top: pr.top + 'px', width: pr.width + 'px', margin: '0', zIndex: '-1' });   // under the row and the buttons
    document.body.appendChild(wrap);
    place();
    const cards = Array.prototype.slice.call(stage.querySelectorAll('.rcard'));
    const rm = RM();
    stackEls.forEach((el) => { el.style.visibility = 'hidden'; });
    if (rm) { wrap.remove(); return; }
    cards.forEach((el, i) => {
      const a = first[i] || first[first.length - 1], b = el.getBoundingClientRect();
      el.style.transformOrigin = '0 0';
      el.style.transform = 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ')';
    });
    void stage.offsetWidth;
    cards.forEach((el, i) => {
      el.style.transition = 'transform ' + T.dealMs / live() + 'ms cubic-bezier(.2,.75,.25,1) ' + (i * T.dealStagger / live()) + 'ms';
      el.style.transform = '';
    });
    wrap.classList.add('drop');
    // Sound (js/app/sfx.js): one whoosh per card, as it leaves the pack (8 Dec: one per card, not two).
    cards.forEach((el, i) => {
      if (global.MosjesSfx) global.setTimeout(() => global.MosjesSfx.whoosh(), i * T.dealStagger / live());
    });
    const total = (T.dealMs + T.dealStagger * cards.length) / live();
    global.setTimeout(() => { wrap.remove(); cards.forEach((el) => { el.style.transition = ''; el.style.transformOrigin = ''; }); }, total + 50);
  }

  /* Flip card i face up. Returns false when it already was. */
  function flip(stage, i) {
    const b = stage.querySelector('.rcard[data-flip="' + i + '"]');
    if (!b || b.classList.contains('up')) return false;
    b.classList.add('up');
    b.setAttribute('aria-label', b.dataset.name + ', look closer');
    b.setAttribute('aria-haspopup', 'dialog');
    b.closest('.rslot').querySelector('.rinfo').hidden = false;
    return true;
  }
  /* Reveal all: the rest flip one after another (160 ms apart, with reduced motion too: only the turning itself is instant). */
  let later = [];
  function halt() { later.forEach((t) => global.clearTimeout(t)); later = []; }   // Stop on the Auto button: the rest stay face down
  function all(stage, onEach) {
    const left = Array.prototype.filter.call(stage.querySelectorAll('.rcard'), (b) => !b.classList.contains('up'));
    left.forEach((b, k) => {
      const go = () => { if (b.isConnected && flip(stage, +b.dataset.flip)) onEach(+b.dataset.flip); };
      if (k === 0) go(); else later.push(global.setTimeout(go, k * T.allStagger / live()));
    });
    return left.length;
  }

  global.MosjesReveal = { order, row, deal, flip, all, halt, T };
})(window, window.MosjesStore, window.MosjesHolo);
