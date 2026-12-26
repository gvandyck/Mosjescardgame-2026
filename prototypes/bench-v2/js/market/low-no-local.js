/* Bench v2: broken numbers on one device (?local), in the world's `broken` (the rule: js/market/low-no.js).
   W.breakNo(slab { cardId, finish }, no); LocalMarketService.breakNo the same, as a Promise. */
(function (global) {
  'use strict';
  const W = global.MosjesMarketWorld;
  W.breakNo = function (slab, no) {
    const s = W.load(), key = global.MosjesToppers.key(slab), list = global.MosjesLowNo.add(s.broken, key, no);
    if (!list) return;
    s.broken = Object.assign({}, s.broken, { [key]: list });
    W.save();
  };
  /* The No. a 10 the Market is about to make gets. */
  W.nextNo = (slab) => (global.MosjesToppers.numbered(slab) ? (W.load().toppers[global.MosjesToppers.key(slab)] || []).length + 1 : 0);
  global.LocalMarketService.breakNo = (slab, no) => { W.breakNo(slab, no); return Promise.resolve({}); };
})(window);
