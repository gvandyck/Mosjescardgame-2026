/* Bench v2: no free coins (Gandalf, 7 Dec 2026). The shop asks the price + a fifth and pays at most the price, so buying
   and selling straight back never earns and bought slabs need no cap. What is left to guard: the most you may ask a
   friend, and Trade offers, which never turn a slab into one that sells for more (a 9.5 never becomes a 10).
   Pure. MosjesResale: maxList(price), settle(offer, give, get). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  /* The highest price you may ask a friend. Since 21 Dec there is no cap (config maxListShare 0, Gandalf: "set its price,
     like 100k, no limits"): only a ceiling of a billion, so a typo can't make a number the screens can't show. */
  const CEILING = 1e9;
  const maxList = (price) => (C().maxListShare ? Math.max(C().minListPrice, Math.ceil(price * C().maxListShare)) : CEILING);
  /* A Trade offer at this moment. give / get: what each side sells for now. ok: it still stands; coins: what comes with it.
     An offer made since 20 Dec carries its bonus (5–10%): card + coins may come to that much more than yours, never more
     (so a price drop on your side doesn't hand out extra). An older offer has none: it keeps its old terms. */
  function settle(o, give, get) {
    const P = global.MosjesMarketPrices;
    const ok = get <= give && P.sellPart(o.get.grade, o.get.finish) <= P.sellPart(o.askGrade, o.askFinish);
    const most = o.bonus ? Math.ceil(give * (1 + o.bonus)) : give;
    return { ok, coins: ok ? Math.max(0, Math.min(o.coins, most - get)) : 0 };
  }

  global.MosjesResale = { maxList, settle, CEILING };
})(typeof window !== 'undefined' ? window : globalThis);
