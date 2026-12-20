/* Bench v2: one big card at a time on the "Take a break" page (Gandalf, 20 Dec 2026: "a small carousel that auto rotates
   between all the highest tier cards from #1 to the last one"; then: #1 The Protector first, one card in the middle).
   Cards: The Protector, then every card of the highest price group (Rare, data/packs.json), in card-number order. Local card
   data only, no Firestore. Every 3 seconds the next card slides in and it loops; the mouse on it pauses it (desktop). Tap or
   swipe goes to the next (or, swiping right, the previous) card. Reduced motion: it never moves by itself.
   Looks: css/screens/closed.css (.bc-*). html() goes into the page, mount(el) starts it on that page. */
(function (global) {
  'use strict';
  const EVERY = 3000, FIRST = 'protector';

  function cards() {
    const P = global.MOSJES_PACKS, top = P.rarities.slice().sort((a, b) => b.rank - a.rank)[0].id;
    return global.MOSJES_DECK.cards.filter((c) => c.id === FIRST || P.rarity[c.id] === top)
      .sort((a, b) => (b.id === FIRST) - (a.id === FIRST) || a.number - b.number);
  }
  function html() {
    const list = cards();
    if (!list.length || !global.MosjesCards) return '';
    const art = (c) => (global.UI && global.UI.art ? global.UI.art(c) : c.art);
    return '<div class="bc" role="region" aria-roledescription="carousel" aria-label="The rarest cards"><ul class="bc-stage">' +
      list.map((c, i) => '<li class="bc-card' + (i ? '' : ' on') + '"' + (i ? ' aria-hidden="true"' : '') + '>' +
        global.MosjesCards.renderCard(c, { art: art(c), width: 'var(--bc-w)' }) + '</li>').join('') + '</ul></div>';
  }
  function mount(root) {
    const box = root.querySelector('.bc');
    if (!box) return;
    const items = Array.from(box.querySelectorAll('.bc-card'));
    const still = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = 0, hover = false, x0 = null, timer = 0;
    function show(to, back) {
      const was = at;
      at = (to + items.length) % items.length;
      items.forEach((li, i) => {
        li.classList.toggle('on', i === at);
        li.classList.toggle('out', i === was && was !== at);
        li.classList.toggle('back', !!back);
        li.setAttribute('aria-hidden', String(i !== at));
      });
    }
    const restart = () => {
      global.clearInterval(timer);
      if (still) return;
      timer = global.setInterval(() => {
        if (!box.isConnected) { global.clearInterval(timer); return; }   // the page moved on
        if (!hover && !document.hidden) show(at + 1);
      }, EVERY);
    };
    box.addEventListener('mouseenter', () => { hover = true; });
    box.addEventListener('mouseleave', () => { hover = false; });
    box.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    box.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      show(dx > 40 ? at - 1 : at + 1, dx > 40);
      restart();
    });
    restart();
  }
  global.MosjesBreakCarousel = { html, mount, cards };
})(window);
