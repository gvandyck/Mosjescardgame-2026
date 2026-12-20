/* Bench v2: a small strip of cards on the "Take a break" page (Gandalf, 20 Dec 2026: "a small carousel that auto rotates
   between all the highest tier cards from #1 to the last one"). Highest tier = the Rare price group (data/packs.json), in
   card-number order. Local card data only, no Firestore. The strip moves on its own and loops; with reduced motion it
   stands still and you swipe it. Looks: css/screens/closed.css (.bc-*). PROTOTYPE: not live yet. */
(function (global) {
  'use strict';
  const SECONDS_PER_CARD = 3;

  function cards() {
    const P = global.MOSJES_PACKS, top = P.rarities.slice().sort((a, b) => b.rank - a.rank)[0].id;
    return global.MOSJES_DECK.cards.filter((c) => P.rarity[c.id] === top).sort((a, b) => a.number - b.number);
  }
  function html() {
    const list = cards();
    if (!list.length || !global.MosjesCards) return '';
    const face = (c, copy) => '<li class="bc-card"' + (copy ? ' aria-hidden="true"' : '') + '>' +
      global.MosjesCards.renderCard(c, { art: global.UI && UI.art ? UI.art(c) : c.art, width: 'var(--bc-w)' }) + '</li>';
    const row = (copy) => list.map((c) => face(c, copy)).join('');
    /* Two copies one after the other: the strip moves one copy's length and starts over without a jump. */
    return '<div class="bc" role="region" aria-label="The rarest cards"><ul class="bc-track" style="--bc-s:' +
      (list.length * SECONDS_PER_CARD) + 's">' + row(false) + row(true) + '</ul></div>';
  }
  global.MosjesBreakCarousel = { html, cards };
})(window);
