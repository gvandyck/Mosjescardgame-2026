/* Bench v2: sell a raw (not slabbed) copy to the shop (Gandalf, 6 Dec 2026).
   Price = the card's own market price at the copy's grade (js/market/prices.js gradePrice, Normal, Heat 1) × a small share
   (config.rawSell.share, 2.5%) × finish (Holo ×3, Confetti ×10), at least 1. So a 10/10 pays far more than a 7/10, a strong
   card more than a weak one, and a 100-coin pack's five cards are worth about 57 coins (10 cards ≈ 1 pack).
   Any copy may be sold, even the last one or one in your deck (the deck then misses it). The button lives in the Collection's
   Condition block (js/app/slabs.js). isFresh() stays for old callers and is always false.
   MosjesSellRaw.price(cardId, copyOrFinish) / .sell(cardId, copyIndex) / .isFresh(copy) / .fullIn(copy). */
(function (global) {
  'use strict';
  const CFG = () => (global.MosjesMarketConfig && global.MosjesMarketConfig.rawSell) || { share: 0.025, typicalGrade: 8, min: 1, finish: { wavey: 30, normal: 1, holo: 3, confetti: 10 } };
  const FRESH_MS = 24 * 3600 * 1000;
  const FINISH_X = { normal: 1, holo: 3, confetti: 10, wavey: 30 };
  const Save = () => global.MosjesSave;

  /* Got in the last 24 hours? (now: for tests) */
  const isFresh = () => false;
  /* "in 7 hours" / "in 1 hour" / "in a few minutes": when a fresh copy sells for the full price. */
  function fullIn(copy) {
    const h = Math.ceil((copy.got + FRESH_MS - Date.now()) / 3600000);
    return h <= 0 ? 'in a few minutes' : 'in ' + h + (h === 1 ? ' hour' : ' hours');
  }
  /* copyOrFinish: a copy ({ finish, scores }) or just a finish (then it counts as a typical copy: grade 8). */
  function price(cardId, copyOrFinish) {
    const c = typeof copyOrFinish === 'object' && copyOrFinish ? copyOrFinish : { finish: copyOrFinish }, k = CFG();
    const g = c.scores && global.MosjesCopies ? global.MosjesCopies.gradeOfCopy(c) : 0, M = global.MosjesMarketPrices;
    const grade = g > 0 ? g : k.typicalGrade, fin = (k.finish || FINISH_X)[c.finish] || 1;
    return Math.max(k.min || 1, Math.round(k.share * M.gradePrice(cardId, grade))) * fin;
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

  global.MosjesSellRaw = { FRESH_MS, FINISH_X, isFresh, fullIn, price, sell };
})(globalThis);
