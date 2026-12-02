/* Bench v2 Slab Market: window.MarketService, the ONE door to the market. Screens only call these (all return Promises):
     getBoard(filter) getCard(cardId) quote(slabId) gradeCheck(cardId, lo, hi, finish)
     quickSell(slabId) buy(stockId) listForPlayers(slabId, price, days) cancelListing(id) buyListing(id)
     getWeeklyDeals() buyDeal(id) getTradeOffers() acceptTrade(id) declineTrade(id)
     startTrending(friend) getHistory(cardId) markSeen(ids) battleWon(cardIds)   (+ dev: jump, nextMonday, bots, reset)
   Phase A (now): LocalMarketService, in the browser with its own clock (js/market/local-service.js).
   Online later: a server version with the same methods (docs/slab-market/SERVER.md); swap it in here. */
(function (global) {
  'use strict';
  global.MarketService = global.LocalMarketService;
})(window);
