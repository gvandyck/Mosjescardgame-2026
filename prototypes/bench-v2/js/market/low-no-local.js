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
  W.nextNo = function (slab) {
    const Tp = global.MosjesToppers, lists = W.load().toppers || {}, key = Tp.key(slab);
    return Tp.numbered(slab) ? Tp.next(lists[key], lists[Tp.oldKey(key)]) : 0;
  };
  global.LocalMarketService.breakNo = (slab, no) => { W.breakNo(slab, no); return Promise.resolve({}); };
})(window);
