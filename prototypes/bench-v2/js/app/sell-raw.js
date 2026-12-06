/* Bench v2: sell a raw (not slabbed) copy to the shop for a fixed price (Gandalf, 6 Dec 2026).
   Price = rarity (Common 25, Uncommon 50, Rare 125) × finish (Normal 1, Holo 3, Confetti 10). Any copy may be sold,
   even the last one or one in your deck (the deck then misses it). The button lives in the Collection's
   Condition block (js/app/slabs.js).
   No pack loop (6 Dec): a pack costs 100 for 5 cards, so a copy you got in the last 24 hours sells for the old low
   price (Common 5, Uncommon 10, Rare 25 × finish). Copies remember when they became yours (copies.js `got`);
   copies from before that have no time and sell for the full price.
   MosjesSellRaw.price(cardId, copyOrFinish) / .sell(cardId, copyIndex) / .isFresh(copy) / .fullIn(copy). */
(function (global) {
  'use strict';
  const PRICES = { common: 25, uncommon: 50, rare: 125 };
  const FRESH_PRICES = { common: 5, uncommon: 10, rare: 25 };
  const FRESH_MS = 24 * 3600 * 1000;
  const FINISH_X = { normal: 1, holo: 3, confetti: 10 };
  const Save = () => global.MosjesSave;

  function rarityOf(cardId) {
    const P = global.MOSJES_PACKS, r = P && P.rarity && P.rarity[cardId];
    return PRICES[r] ? r : 'common';
  }
  /* Got in the last 24 hours? (now: for tests) */
  const isFresh = (copy, now) => !!(copy && copy.got && (now || Date.now()) - copy.got < FRESH_MS);
  /* "in 7 hours" / "in 1 hour" / "in a few minutes": when a fresh copy sells for the full price. */
  function fullIn(copy) {
    const h = Math.ceil((copy.got + FRESH_MS - Date.now()) / 3600000);
    return h <= 0 ? 'in a few minutes' : 'in ' + h + (h === 1 ? ' hour' : ' hours');
  }
  /* copyOrFinish: a copy ({ finish, got }) or just a finish (then it counts as an old copy). */
  function price(cardId, copyOrFinish) {
    const c = typeof copyOrFinish === 'object' && copyOrFinish ? copyOrFinish : { finish: copyOrFinish };
    return (isFresh(c) ? FRESH_PRICES : PRICES)[rarityOf(cardId)] * (FINISH_X[c.finish] || 1);
  }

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
      got = price(cardId, c);
      p.coins = (p.coins | 0) + got;
    });
    return got == null ? { error: 'You have no copy like that to sell.' } : { coins: got };
  }

  global.MosjesSellRaw = { PRICES, FRESH_PRICES, FRESH_MS, FINISH_X, rarityOf, isFresh, fullIn, price, sell };
})(globalThis);
