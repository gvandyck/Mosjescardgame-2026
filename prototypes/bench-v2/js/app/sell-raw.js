/* Bench v2: sell a raw (not slabbed) copy to the shop (Gandalf, 6 Dec 2026; one price since 7 Dec).
   Every copy of a card in one finish pays the SAME (Gandalf, 7 Dec: the price must not give the grade away):
   8% (config.rawSell.share) of the card's average value over the grades such a copy is pulled with
   (js/market/prices.js value(), without the market's swings), at least 1.
   Any copy may be sold, even the last one or one in your deck (the deck then misses it). The button lives in the Collection's
   Condition block (js/app/slabs.js). The sold copy goes on the Market as a loose card (js/market/loose.js). isFresh() stays for old callers and is always false.
   MosjesSellRaw.price(cardId, copyOrFinish) / .sell(cardId, copyIndex) / .isFresh(copy) / .fullIn(copy). */
(function (global) {
  'use strict';
  const CFG = () => (global.MosjesMarketConfig && global.MosjesMarketConfig.rawSell) || { share: 0.08, min: 1 };
  const FRESH_MS = 24 * 3600 * 1000;
  const Save = () => global.MosjesSave;

  /* Got in the last 24 hours? (now: for tests) */
  const isFresh = () => false;
  /* "in 7 hours" / "in 1 hour" / "in a few minutes": when a fresh copy sells for the full price. */
  function fullIn(copy) {
    const h = Math.ceil((copy.got + FRESH_MS - Date.now()) / 3600000);
    return h <= 0 ? 'in a few minutes' : 'in ' + h + (h === 1 ? ' hour' : ' hours');
  }
  /* The grades a copy in this finish is pulled with: [[grade, weight]]. */
  function pulled(finish) {
    const floor = ((global.MosjesMarketConfig || {}).finishMinGrade || {})[finish] || 0;
    return global.MosjesCopies.ODDS.filter(([g]) => g >= floor);
  }
  /* The card's value in this finish, averaged over those grades. Not rounded. */
  function average(cardId, finish) {
    let sum = 0, weight = 0;
    pulled(finish).forEach(([g, w]) => { sum += global.MosjesMarketPrices.value(cardId, g, finish) * w; weight += w; });
    return sum / weight;
  }
  /* copyOrFinish: a copy ({ finish }) or just a finish. Its scores are never looked at. */
  function price(cardId, copyOrFinish) {
    const finish = (typeof copyOrFinish === 'object' && copyOrFinish ? copyOrFinish.finish : copyOrFinish) || 'normal';
    const k = CFG();
    return Math.max(k.min || 1, Math.round(k.share * average(cardId, finish)));
  }

  /* Sell copy i to the shop (js/market/loose.js: out of the collection and the deck, coins in, on the Market for anyone).
     Resolves to { coins } or { error }. */
  async function sell(cardId, i) {
    const C = global.MosjesCopies;
    if (C.list(Save().me(), cardId).some((c) => !c.uid) || !C.list(Save().me(), cardId).length) Save().changeMe((p) => { C.sync(p); C.ids(p); });
    const c = i >= 0 ? C.list(Save().me(), cardId)[i] : null;
    return c ? global.MarketService.sellRaw([{ id: cardId, uid: c.uid }]) : { error: 'You have no copy like that to sell.' };
  }

  global.MosjesSellRaw = { FRESH_MS, isFresh, fullIn, pulled, average, price, sell };
})(globalThis);
