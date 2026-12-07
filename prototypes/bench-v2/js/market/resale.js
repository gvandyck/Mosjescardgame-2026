/* Bench v2: no free coins from buying and selling (Gandalf, 7 Dec 2026: "i dont want players to cheat the market anymore").
   A slab the computer sold you (shelf, Daily Deal, Trade offer) remembers what you paid: `paid`. The computer (the Market or
   a trader) never gives back more than config.resellShare of it, whatever Heat, Trending or supply do afterwards. The stamp
   stays on the slab when a friend buys it, so passing it around does not wash it off.
   Pure. MosjesResale: cap(slab), pay(price, slab), counted(slab, value), settle(offer, counted), maxList(live). */
(function (global) {
  'use strict';
  const C = () => global.MosjesMarketConfig;
  const stamped = (s) => !!s && typeof s.paid === 'number';
  /* The most the computer pays for this slab. */
  const cap = (s) => (stamped(s) ? Math.floor(s.paid * C().resellShare) : Infinity);
  const pay = (price, s) => Math.min(price, cap(s));
  /* What a Trade offer counts your slab as: its plain value, never more than you paid for it. */
  const counted = (s, value) => (stamped(s) ? Math.min(s.paid, value) : value);
  /* A Trade offer at the moment you take it: if your slab's value dropped since it was made, fewer coins come with it.
     { coins, paid }: paid = the stamp of the slab you get (what you gave, minus the coins you get back). */
  function settle(o, now) {
    const was = o.getValue + o.coins, t = Math.min(was, now);
    const coins = Math.max(0, o.coins - (was - t));
    return { coins, paid: Math.max(0, t - coins) };
  }
  /* The highest price you may ask a friend, so a listing can't be used to hand over a pile of coins. */
  const maxList = (live) => Math.max(C().minListPrice, Math.ceil(live * C().maxListShare));

  global.MosjesResale = { cap, pay, counted, settle, maxList };
})(typeof window !== 'undefined' ? window : globalThis);
