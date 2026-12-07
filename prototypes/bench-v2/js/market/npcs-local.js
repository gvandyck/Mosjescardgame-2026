/* Bench v2: the traders on one device (?local): they move inside the local world's catch-up (js/market/catch-up.js).
   Wallets live in the world (st.npcs). */
(function (global) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const N = () => global.MosjesNpcs;
  const T = () => global.MosjesMarketTime;
  const value = (cardId, g, finish) => W.price(cardId, g, finish, true);
  const worth = (x) => value(x.cardId, x.grade, x.finish || 'normal');
  const R = () => global.MosjesRivals;

  /* The wallets as of now. */
  W.wallets = function () {
    const s = W.load();
    s.npcs = N().pay(s.npcs, T().dayKey(W.now()));
    return s.npcs;
  };
  const purse = () => W.load().npcs || W.wallets();   // not W.wallets() in a replay: that moves their calendar to today
  /* A slab going on the shelf, sold by this trader (null: the Market). */
  W.listed = (slab, trader) => N().listed(slab, trader, purse(), worth(slab), W.rng);
  /* Rivals whose time is up take their slab (the sale carries the moment they struck). */
  W.takes = function (now) {
    const s = W.load(), due = s.stock.filter((x) => R().gone(x, now));
    if (!due.length) return;
    s.stock = s.stock.filter((x) => due.indexOf(x) < 0);
    due.forEach((x) => {
      const paid = N().take(purse(), x, N().shopPrice(x, worth(x)));
      W.sale({ t: x.takeAt, kind: 'market', cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal', price: paid,
        buyer: x.rival, buyerName: x.rivalName, seller: x.owner || 'market', sellerName: x.ownerName || null });
      W.heatSale(x.cardId, 'buy', true);
    });
    s.sales.sort((a, b) => b.t - a.t);
  };
  /* One catch-up step. */
  W.npc = function (s, t, hours) {
    if (!N().on()) return;
    s.npcs = N().pay(s.npcs, T().dayKey(t));
    N().shop(s.npcs, s.stock, s.listings, value, W.rng, hours, t).forEach((buy) => {
      const l = buy.listing;
      const r = global.LocalMarketService._move(l, buy.trader.id, buy.trader.name, null);   // pays the seller
      if (r.error) return;
      s.npcs.coins[buy.trader.id] -= l.price;
      delete r.slab.heldUntil; delete r.slab.paid;   // on the shelf again: no stamp
      s.stock.push(W.listed(Object.assign(r.slab, { inAt: t }), buy.trader));
    });
    if (t < W.now() - global.MosjesMarketConfig.npcs.replayHours * 3600000) return;
    N().pulls(s.npcs, s.stock, value, W.rng, t).forEach((p) => {
      s.cert += 1;
      s.stock.push(W.listed(Object.assign(p.slab, { id: 'n' + t.toString(36) + Math.floor(W.rng() * 1e9).toString(36), cert: s.cert }), p.trader));
    });
    W.takes(t);
  };
})(window);
