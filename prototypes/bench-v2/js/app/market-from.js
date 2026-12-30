/* Bench v2 Market: Take down for something of yours that is up for trade, asked from a card's own page
   (js/app/market-card-trade.js). The "From players" row is gone (Gandalf, 30 Dec 2026): what players sell stands in New on the
   market (market-new.js), what they trade under Trades (swap-screen.js). unpost(post, { redraw }). */
(function (global) {
  'use strict';
  function unpost(p, h) {
    const offers = (p.offers || []).length;
    return global.MosjesConfirm.open({ title: 'Take it down?', ok: 'Take down', cancel: 'Leave it up',
      html: '<p>' + (offers ? 'The ' + (offers === 1 ? 'offer' : 'offers') + ' on it will be sent back. ' : '') + 'It goes back to you.</p>' })
      .then(async (yes) => {
        if (!yes) return;
        const r = await global.MarketService.swapUnpost(p.id);
        global.MosjesMarketScreens.say(r.error || 'Taken down. It is back with you.');
        h.redraw();
      });
  }
  global.MosjesMarketFrom = { unpost };
})(window);
