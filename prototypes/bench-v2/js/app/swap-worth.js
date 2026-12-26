/* Bench v2: the worth meter under a swap (Gandalf, 21 Dec 2026: "add a worth meter for cards when swapping, simple text").
   One muted line: "You give ≈ 3.200 · You get ≈ 2.900 · Fair". Fair = the two sides within 15% of the bigger one.
   A slab counts at the Market's price for that card, grade and finish (the number its tile shows, MarketService.priceNow);
   a raw card at the Market's price for a loose copy (js/market/loose.js ask); coins at face value.
   MosjesSwapWorth.of(x) / .sum(things, coins) / .verdict(give, get) / .line(give, get). */
(function (global) {
  'use strict';
  const FAIR = 0.15;
  const P = () => global.MosjesMarketPrices;
  const rawOf = (x) => (global.MosjesSwap.isCard(x) ? { cardId: x.cardId, finish: x.copy.finish || 'normal' } : x && x.raw ? { cardId: x.cardId, finish: x.finish || 'normal' } : null);
  /* One slab or raw card (a { cardId, copy }, or a news note { cardId, finish, raw }). */
  function of(x) {
    if (!x || !x.cardId) return 0;
    const r = rawOf(x);
    if (r) return global.MosjesLoose ? global.MosjesLoose.ask(r.cardId, r.finish) : 0;
    const M = global.MarketService, g = +x.grade, f = x.finish || (x.holo ? 'holo' : 'normal');
    const v = M && M.priceNow ? M.priceNow(x) : null;
    return v != null ? v : g > 0 ? Math.round(P().live(x.cardId, g, f, 1, false) * global.MosjesLowNo.factor(x)) : 0;
  }
  const sum = (things, coins) => (things || []).reduce((t, x) => t + of(x), 0) + (Number.isInteger(coins) && coins > 0 ? coins : 0);
  function verdict(give, get) {
    const big = Math.max(give, get);
    if (!big || Math.abs(get - give) <= FAIR * big) return 'Fair';
    return give > get ? 'You give more' : 'You get more';
  }
  function line(give, get) {
    const n = (v) => '<b>' + global.MosjesMarketUI.num(v) + '</b>';
    return '<p class="sw-worth" data-worth="' + verdict(give, get) + '">You give ≈ ' + n(give) + ' · You get ≈ ' + n(get) + ' · ' + verdict(give, get) + '</p>';
  }
  global.MosjesSwapWorth = { FAIR, of, sum, verdict, line };
})(window);
