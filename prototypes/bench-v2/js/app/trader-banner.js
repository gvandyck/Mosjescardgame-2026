/* Bench v2: the way in to the Weekend Trader (#trader): the alert bar (css/alert-bar.css) on Home while he is in town,
   and on the Market always (away: when he is back). MosjesTraderBanner.html(always) → the bar, or ''. */
(function (global) {
  'use strict';
  function html(always) {
    const M = global.MarketService, U = global.MosjesMarketUI;
    if (!M || !U || !global.MosjesRuil) return '';
    const h = global.MosjesRuil.hours(M.now ? M.now() : Date.now());
    if (!h.open && !always) return '';
    return U.bar(h.open ? 'trader' : 'trader away', 'a', 'href="#trader"', h.open ? 'The Weekend Trader is in town' : 'Weekend Trader',
      h.open ? 'Until Sunday 23:59' : 'Back Friday 18:00');
  }
  global.MosjesTraderBanner = { html };
})(window);
