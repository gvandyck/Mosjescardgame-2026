/* Bench v2: the way in to the Weekend Trader (#trader): the alert bar (css/alert-bar.css) on Home while he is in town,
   (not on the Market since 21 Dec: he has his own Market tab). MosjesTraderBanner.html(always) → the bar, or ''. */
(function (global) {
  'use strict';
  function html(always) {
    const M = global.MarketService, U = global.MosjesMarketUI;
    if (!M || !U || !global.MosjesRuil) return '';
    const now = M.now ? M.now() : Date.now(), h = global.MosjesRuil.hours(now);
    if (!h.open && !h.late && !always) return '';
    /* After the told time he is still on his way: no word on how long (Gandalf, 9 Dec). */
    return U.bar(h.open ? 'trader' : 'trader away', 'a', 'href="#trader"', h.open ? 'Daggoe Van Obby is in town' : 'Daggoe Van Obby',
      h.open ? 'Until Sunday 23:59' : h.late ? 'He just called, he’s running a bit late' : 'Back ' + global.MosjesRuil.when(now) + ' ' + global.MosjesRuil.told(now));
  }
  global.MosjesTraderBanner = { html };
})(window);
