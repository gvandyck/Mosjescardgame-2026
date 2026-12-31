/* Bench v2: what a player's stuff is worth (Gandalf, 6 Dec 2026). Pure: player in, numbers out.
   - A loose copy counts at what the shop pays for it now (js/app/sell-raw.js: its base price at its grade × finish).
   - A slab counts at what the shop pays for it (js/market/prices.js sellFor), without today's swings or Trending.
   MosjesWorth.of(p) → { cards: { n, coins }, slabs: { n, coins }, coins, total }
   MosjesWorth.copy(cardId, finish) / .slab(s): one item's worth.
   Every screen shows these (14 Dec: Home and Profile differed). Online, slab prices need the friends' card counts, which
   arrive after the first screen: ready() = they are in (show '…' until then); complete() = they really loaded (false
   when they could not be read: don't keep that number); follow(fn) = call fn() each time a number on screen may be out of
   date (returns the stop function). */
(function (global) {
  'use strict';
  const finishOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  /* copyOrFinish: a copy (its condition counts) or just a finish (a typical copy). */
  const copy = (cardId, c) => (global.MosjesSellRaw ? global.MosjesSellRaw.price(cardId, c || 'normal') : 0);
  function slab(s) {
    const P = global.MosjesMarketPrices, g = +s.grade;
    if (s.ruil) return 0;   // a Traded Slab can't be sold
    const Low = global.MosjesLowNo, own = (v) => (Low ? Low.price(v, s) : Math.round(v));   // a low No., and an autograph on a No. 1 (js/market/low-no.js)
    return P && P.sellFor && g > 0 ? P.sellFor(own(P.live(s.cardId, g, finishOf(s), 1, false)), g, finishOf(s)) : 0;
  }

  /* A slab in the Vault, its pop-up and Sell multiple (Gandalf, 20 Dec: "martin is 90k, but te hard gaan is 110k.. but it's
     sorted on value"): what the shop pays for it right now, with today's Heat, swing and Trending, the same number as
     "Sell for" on its page. Until the Market is known: slab(s). The Profile keeps slab(s), without today's swings. */
  function slabNow(s) {
    const M = global.MarketService, v = M && M.sellNow ? M.sellNow(s) : null;
    return v == null ? slab(s) : v;
  }

  function of(p) {
    const items = [];
    const copies = (p && p.copies) || {};
    Object.keys(copies).forEach((id) => (copies[id] || []).forEach((c) => {
      items.push({ kind: 'card', cardId: id, finish: c.finish || 'normal', coins: copy(id, c) });
    }));
    const cards = items.slice();
    ((p && p.slabs) || []).forEach((s) => items.push({ kind: 'slab', cardId: s.cardId, finish: finishOf(s), grade: s.grade, id: s.id, coins: slab(s) }));
    const sum = (list) => list.reduce((t, x) => t + x.coins, 0);
    const slabs = items.filter((x) => x.kind === 'slab');
    const coins = Math.max(0, (p && p.coins) | 0);
    return {
      cards: { n: cards.length, coins: sum(cards) },
      slabs: { n: slabs.length, coins: sum(slabs) },
      coins,
      total: sum(items) + coins
    };
  }

  const supply = () => global.MosjesSupply || {};
  const ready = () => !supply().ready || supply().ready();
  const complete = () => ready() && (!supply().complete || supply().complete());

  const fns = new Set();
  function follow(fn) {
    const off = supply().watch ? supply().watch(fn) : null;
    fns.add(fn);
    return () => { fns.delete(fn); if (off) off(); };
  }
  /* Coins that change while you look (a friend buys your slab, another device). */
  const cloud = global.MosjesSave && global.MosjesSave.cloud;
  if (cloud && cloud.onChange) cloud.onChange(() => global.setTimeout(() => fns.forEach((fn) => fn()), 100));

  global.MosjesWorth = { of, copy, slab, slabNow, ready, complete, follow };
})(window);
