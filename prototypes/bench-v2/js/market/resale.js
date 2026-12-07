/* Bench v2: no free coins (Gandalf, 7 Dec 2026). The shop asks the price + a fifth and pays at most the price, so buying
   and selling straight back never earns and bought slabs need no cap. What is left to guard: the most you may ask a
   friend, and Trade offers, which never turn a slab into one that sells for more (a 9.5 never becomes a 10).
   Pure. MosjesResale: maxList(price), settle(offer, give, get). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  /* The highest price you may ask a friend, so a listing can't be used to hand over a pile of coins. */
  const maxList = (price) => Math.max(C().minListPrice, Math.ceil(price * C().maxListShare));
  /* A Trade offer at this moment. give / get: what each side sells for now. ok: it still stands; coins: what comes with it. */
  function settle(o, give, get) {
    const P = global.MosjesMarketPrices;
    const ok = get <= give && P.sellPart(o.get.grade, o.get.finish) <= P.sellPart(o.askGrade, o.askFinish);
    return { ok, coins: ok ? Math.max(0, Math.min(o.coins, give - get)) : 0 };
  }

  global.MosjesResale = { maxList, settle };
})(typeof window !== 'undefined' ? window : globalThis);
