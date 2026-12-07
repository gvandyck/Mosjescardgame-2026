/* Bench v2: the traders on one device (?local): they move inside the local world's catch-up (js/market/catch-up.js).
   Wallets live in the world (st.npcs). */
(function (global) {
  'use strict';
  const W = global.MosjesMarketWorld;
  const N = () => global.MosjesNpcs;
  const T = () => global.MosjesMarketTime;
  const value = (cardId, g, finish) => W.price(cardId, g, finish, true);

  /* The wallets as of now. */
  W.wallets = function () {
    const s = W.load();
    s.npcs = N().pay(s.npcs, T().dayKey(W.now()));
    return s.npcs;
  };
  /* One catch-up step. last: the step that reaches "now" (boosters are only opened there). */
  W.npc = function (s, t, hours, last) {
    if (!N().on()) return;
    s.npcs = N().pay(s.npcs, T().dayKey(t));
    N().shop(s.npcs, s.stock, s.listings, value, W.rng, hours, t).forEach((buy) => {
      const l = buy.listing;
      const r = global.LocalMarketService._move(l, buy.trader.id, buy.trader.name, null);   // pays the seller
      if (r.error) return;
      s.npcs.coins[buy.trader.id] -= l.price;
      delete r.slab.heldUntil;
      s.stock.push(N().mark(Object.assign(r.slab, { inAt: t }), buy.trader));
    });
    if (!last) return;
    N().pulls(s.npcs, s.stock, value, W.rng, t).forEach((p) => {
      s.cert += 1;
      s.stock.push(N().mark(Object.assign(p.slab, { id: 'n' + t.toString(36) + Math.floor(W.rng() * 1e9).toString(36), cert: s.cert, at: t, inAt: t }), p.trader));
    });
  };
})(window);
