/* Bench v2: cards of yours the Market is holding (24 Dec 2026: with your only copy of a card up for trade, a full collection read 151 / 152).
   A slab or a loose card that is up for trade, or in an open offer, and a loose card that is for sale, leave your save until
   somebody takes them (js/market/swap.js). They are still yours, so they count as collected (js/app/owned.js); a slab for
   sale never leaves the save. Read only: from the live copy of the Market (online) or this device's world (?local).
   MosjesHeld: of(p, cardId) → [{ finish, scores, why: 'trade' | 'sale' }], load() fetches them, follow(fn) = call fn() when they change. */
(function (global) {
  'use strict';
  const online = () => !!global.MosjesSave && global.MosjesSave.mode === 'cloud';
  const F = () => global.MosjesFire;
  const mineStill = (o) => ['open', 'declined'].indexOf(o.status || 'open') >= 0;   // declined: on its way home

  /* The records with something of this player's in them. Online only your own are known (p is you). */
  function records(p) {
    if (online()) {
      const f = F();
      if (!f || !f.uid || f.uid !== global.MosjesSave.cloud.uid()) return { posts: [], offers: [], sales: [] };
      return { posts: f.swapPosts.filter((x) => x.owner === f.uid), offers: f.swapOut, sales: f.myListings };
    }
    const w = global.MosjesMarketWorld ? global.MosjesMarketWorld.load() : {};
    return { posts: (w.swapPosts || []).filter((x) => x.owner === p.id), offers: (w.swapOffers || []).filter((x) => x.from === p.id),
      sales: (w.listings || []).filter((x) => x.seller === p.id) };
  }
  const list = (x) => (Array.isArray(x) ? x : []);
  function all(p) {
    if (!p) return [];
    const r = records(p), out = [];
    const put = (x, why) => {
      if (!x || !x.cardId) return;
      const c = x.copy || x;
      out.push({ cardId: x.cardId, finish: c.finish || (c.holo ? 'holo' : 'normal'), scores: c.scores || null, why });
    };
    r.posts.filter((x) => (x.status || 'open') === 'open').forEach((x) => put(x.slab || x.card, 'trade'));
    r.offers.filter(mineStill).forEach((o) => list(o.slabs).concat(list(o.cards)).forEach((x) => put(x, 'trade')));
    r.sales.filter((l) => l.card && (l.status || 'open') === 'open').forEach((l) => put(l.card, 'sale'));
    return out;
  }
  const of = (p, id) => all(p).filter((x) => x.cardId === id);

  const fns = new Set();
  let listening = false, last = '';
  const sig = () => all(global.MosjesSave.me()).map((x) => x.cardId + x.finish + x.why).sort().join();
  function check() {
    const now = sig();
    if (now === last) return;
    last = now;
    fns.forEach((fn) => fn());
  }
  /* Online the Market's copy comes in after the first screen: a screen that shows the count calls this when it opens. */
  function load() {
    if (!online() || !F()) return;
    last = sig();
    if (!listening) { listening = true; F().onChange(check); }
    if (global.MosjesSupply && global.MosjesSupply.load) global.MosjesSupply.load();
  }

  global.MosjesHeld = { of, load, follow: (fn) => { fns.add(fn); return () => fns.delete(fn); } };
})(window);
