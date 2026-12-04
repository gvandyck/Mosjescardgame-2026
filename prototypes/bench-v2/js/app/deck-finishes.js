/* Bench v2: the finish of every copy in your deck, for the game (Gandalf, 4 Dec 2026: "show the foil when a holo card is played").
   The engine deals cards by id (deck.cards = { cardId: n }), so this tells it which of those copies are foil:
   { cardId: ['holo', 'normal', ...] } in deck order. setup.js gives the i-th copy of a card the i-th finish. */
(function (global) {
  'use strict';
  global.MosjesDeck.finishes = function (p) {
    const out = {};
    Object.keys(global.MosjesDeck.counts(p)).forEach((id) => { out[id] = global.MosjesDeck.copiesOf(p, id).map((uid) => ((p.copies[id] || []).find((c) => c.uid === uid) || {}).finish || 'normal'); });
    return out;
  };
})(window);
