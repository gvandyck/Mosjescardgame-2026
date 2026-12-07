/* Bench v2: the traders in the shared online market. There is no server: whoever runs the hourly catch-up
   (js/market/fire-jobs.js) also moves them. Wallets live in market/world.npcs.
   - In the catch-up transaction: allowances, and the boosters they open (a slab on the shelf with their name).
   - Right after it: each listing a trader buys is its own transaction, so firestore.rules can check that the trader's
     wallet drops by exactly the price. The seller collects the coins like any sale (js/market/fire-keep.js). */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const N = () => global.MosjesNpcs;
  const T = () => global.MosjesMarketTime;
  const J = () => global.MosjesMarketJobs;
  const H = () => global.MosjesMarketHeat;
  const newId = (t) => 'n' + t.toString(36) + Math.floor(Math.random() * 1e9).toString(36);

  F.npcStep = (tx) => (s, t, hours, last) => {
    if (!N().on()) return;
    s.npcs = N().pay(s.npcs, T().dayKey(t));
    if (!last) return;
    N().pulls(s.npcs, F.stock, (id, g, f) => J().price(s, id, g, f, t, true), Math.random, t).forEach((p) => {
      s.cert += 1;
      tx.set(F.ref('stock/' + newId(t)), N().mark(Object.assign(p.slab, { cert: s.cert, at: t, inAt: t }), p.trader));
    });
  };

  F.npcBuy = (listingId, trader) => F.fs().runTransaction(F.api().db, async (tx) => {
    const ws = await tx.get(F.ref('market/world')), ls = await tx.get(F.ref('listings/' + listingId));
    if (!ws.exists() || !ls.exists()) return false;
    const s = Object.assign(F.blankWorld(0), ws.data()), l = ls.data(), now = Date.now() + (s.offset || 0);
    if (l.status !== 'open' || l.ends <= now || !s.npcs || !(s.npcs.coins[trader.id] >= l.price)) return false;
    s.npcs.coins[trader.id] -= l.price;
    s.heat = H().applySale(J().heatNow(s, now), l.slab.cardId, 'buy', true);
    s.lastTick = Math.max(s.lastTick, now);
    tx.update(F.ref('listings/' + listingId), { status: 'sold', buyer: trader.id, buyerName: trader.name, soldAt: now });
    tx.set(F.ref('sales/L' + listingId), { t: now, kind: 'listing', cardId: l.slab.cardId, grade: l.slab.grade, finish: l.slab.finish || 'normal',
      price: l.price, buyer: trader.id, buyerName: trader.name, seller: l.seller, sellerName: l.sellerName, ref: listingId });
    tx.set(F.ref('stock/' + newId(now)), N().mark(Object.assign(F.bare(l.slab), { id: null, inAt: now }), trader));
    tx.set(F.ref('market/world'), F.worldDoc(s));
    return true;
  }).catch((e) => { console.warn('[npcs] buy', e); return false; });

  /* The listings traders buy for the hours that were just played out. */
  F.npcShop = async function (hours) {
    if (!N().on() || !F.world) return 0;
    const now = F.now(), view = F.view();
    const wallets = N().pay(F.world.npcs ? F.clone(F.world.npcs) : null, T().dayKey(now));
    const picks = N().shop(wallets, F.stock, F.open, (id, g, f) => J().price(view, id, g, f, now, true), Math.random, hours, now);
    let bought = 0;
    for (const p of picks) if (await F.npcBuy(p.listing.id, p.trader)) bought += 1;
    return bought;
  };
})(window);
