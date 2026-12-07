/* Bench v2: the "Top Tier" label (Gandalf, 7 Dec 2026). Which cards: js/market/config.js topTier.cards.
   Only the two words: nothing about versions or prices. Never on a card face or slab. Looks: css/top-tier.css.
   MosjesTopTier.tag(cardId) → the label's html, '' for any other card. */
(function (global) {
  'use strict';
  const tag = (cardId) => (global.MosjesMarketPrices && global.MosjesMarketPrices.isTopTier(cardId) ? '<i class="top-tier">Top Tier</i>' : '');
  global.MosjesTopTier = { tag };
})(window);
