/* Bench v2 Slab Market: window.MarketService, the ONE door to the market. Screens only call these (all return Promises):
     getBoard(filter) getCard(cardId) getStock() quote(slabId) gradeCheck(cardId, lo, hi, finish)
     quickSell(slabId) buy(stockId) listForPlayers(slabId, price) cancelListing(id) buyListing(id)
     getWeeklyDeals() buyDeal(id) getTradeOffers() acceptTrade(id) declineTrade(id)
     startTrending(friend) getHistory(cardId) markSeen(ids) battleWon(cardIds)   (+ dev: jump, nextMonday, bots, reset)
   Online (signed in, the cloud save): FirestoreMarketService, ONE market shared by every friend, live (js/market/fire-*.js,
   docs/slab-market/SERVER.md). ?local (the device save, the Playwright specs, playtesting alone): LocalMarketService, in this
   browser with its own clock (js/market/local-service.js). */
(function (global) {
  'use strict';
  const cloud = global.MosjesSave && global.MosjesSave.mode === 'cloud' && global.FirestoreMarketService;
  global.MarketService = cloud ? global.FirestoreMarketService : global.LocalMarketService;
  /* The broken numbers of the market in use (js/market/low-no.js). */
  global.MosjesLowNo.source = cloud ? () => global.MosjesFire.broken : () => global.MosjesMarketWorld.load().broken;
})(window);
