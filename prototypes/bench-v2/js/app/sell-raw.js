/* Bench v2: sell a raw (not slabbed) copy to the shop for a fixed low price (Gandalf, 6 Dec 2026).
   Price = rarity (Common 5, Uncommon 10, Rare 25) × finish (Normal 1, Holo 3, Confetti 10). Any copy may be sold,
   even the last one or one in your deck (the deck then misses it). The button lives in the Collection's
   Condition block (js/app/slabs.js). MosjesSellRaw.price(cardId, finish) / .sell(cardId, copyIndex). */
(function (global) {
  'use strict';
  const PRICES = { common: 5, uncommon: 10, rare: 25 };
  const FINISH_X = { normal: 1, holo: 3, confetti: 10 };
  const Save = () => global.MosjesSave;

  function rarityOf(cardId) {
    const P = global.MOSJES_PACKS, r = P && P.rarity && P.rarity[cardId];
    return PRICES[r] ? r : 'common';
  }
  function price(cardId, finish) { return PRICES[rarityOf(cardId)] * (FINISH_X[finish] || 1); }

  /* Take copy i out of the collection (and the deck), add the coins. Returns { coins } or { error }. */
  function sell(cardId, i) {
    let got = null;
    Save().changeMe((p) => {
      const C = global.MosjesCopies;
      C.sync(p);
      const list = C.list(p, cardId);
      if (!list.length || !(i >= 0 && i < list.length)) return;
      const c = C.take(p, cardId, i);
      if (!c) return;
      if (global.MosjesDeck && Array.isArray(p.deck)) global.MosjesDeck.ensure(p);   // a sold copy leaves your deck
      got = price(cardId, c.finish);
      p.coins = (p.coins | 0) + got;
    });
    return got == null ? { error: 'You have no copy like that to sell.' } : { coins: got };
  }

  global.MosjesSellRaw = { PRICES, FINISH_X, rarityOf, price, sell };
})(globalThis);
