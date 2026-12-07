/* Bench v2: the traders in the shared online market. There is no server: whoever runs the hourly catch-up
   (js/market/fire-jobs.js) also moves them. Wallets live in market/world.npcs.
   - In the catch-up transaction: allowances, and what they pay for the boosters they open.
   - Right after it: each booster slab goes on the shelf in its own transaction, with the day marked in market/npcPacks
     (firestore.rules: one per trader per day), so a refused one never stops the market.
   - Right after it: each listing a trader buys is its own transaction, so firestore.rules can check that the trader's
     wallet drops by exactly the price. The seller collects the coins like any sale (js/market/fire-keep.js).
   - Any time: a rival whose clock ran out takes its slab from the shelf (js/market/rivals.js), one transaction each. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const N = () => global.MosjesNpcs;
  const T = () => global.MosjesMarketTime;
  const J = () => global.MosjesMarketJobs;
  const H = () => global.MosjesMarketHeat;
  const newId = (t) => 'n' + t.toString(36) + Math.floor(Math.random() * 1e9).toString(36);

  const worth = (s, x, t) => J().price(s, x.cardId, x.grade, x.finish || 'normal', t, true);

  F.npcStep = () => {
    const added = F.pulled = [];   // this catch-up's new slabs (so a trader's "full" counts them too); written after it
    return (s, t) => {
      if (!N().on()) return;
      s.npcs = N().pay(s.npcs, T().dayKey(t));
      if (t < Date.now() + (s.offset || 0) - global.MosjesMarketConfig.npcs.replayHours * J().HOUR) return;
      N().pulls(s.npcs, F.stock.concat(added), (id, g, f) => J().price(s, id, g, f, t, true), Math.random, t).forEach((p) => {
        s.cert += 1;
        const slab = N().listed(Object.assign(p.slab, { cert: s.cert }), p.trader, s.npcs, worth(s, p.slab, t), Math.random);
        added.push(Object.assign(slab, { pday: Math.round(Date.parse(T().dayKey(t)) / 86400000) }));
      });
    };
  };
  /* The booster slabs of the last catch-up, one transaction each. */
  F.npcPulls = async function () {
    for (const slab of (F.pulled || []).splice(0)) {
      await F.fs().runTransaction(F.api().db, async (tx) => {
        const ref = F.ref('market/npcPacks'), doc = await tx.get(ref), days = (doc.exists() && doc.data().days) || {};
        if ((days[slab.owner] || 0) >= slab.pday) return;
        tx.set(F.ref('stock/n-' + slab.owner + '-' + slab.pday), slab);
        tx.set(ref, { days: Object.assign({}, days, { [slab.owner]: slab.pday }) });
      }).catch((e) => console.warn('[npcs] booster', e));
    }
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
    tx.set(F.ref('stock/' + newId(now)), N().listed(Object.assign(F.forShelf(l.slab), { id: null, inAt: now }), trader, s.npcs, worth(s, l.slab, now), Math.random));
    tx.set(F.ref('market/world'), F.worldDoc(s));
    return true;
  }).catch((e) => { console.warn('[npcs] buy', e); return false; });

  F.npcTake = (stockId) => F.fs().runTransaction(F.api().db, async (tx) => {
    const ws = await tx.get(F.ref('market/world')), xs = await tx.get(F.ref('stock/' + stockId));
    if (!ws.exists() || !xs.exists()) return false;
    const s = Object.assign(F.blankWorld(0), ws.data()), x = xs.data(), now = Date.now() + (s.offset || 0);
    if (!global.MosjesRivals.gone(x, now)) return false;
    s.npcs = N().pay(s.npcs, T().dayKey(now));
    const paid = N().take(s.npcs, x, N().shopPrice(x, worth(s, x, now)));
    s.heat = H().applySale(J().heatNow(s, now), x.cardId, 'buy', true);
    s.lastTick = Math.max(s.lastTick, now);
    tx.delete(F.ref('stock/' + stockId));
    tx.set(F.ref('sales/S' + stockId), { t: x.takeAt, kind: 'market', cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal',
      price: paid, buyer: x.rival, buyerName: x.rivalName, seller: x.owner || 'market', sellerName: x.ownerName || null, ref: stockId });
    tx.set(F.ref('market/world'), F.worldDoc(s));
    return true;
  }).catch((e) => { console.warn('[npcs] take', e); return false; });

  let taking = null;
  /* Every slab whose rival's time is up, one at a time. */
  F.takeDue = function () {
    if (!taking) {
      const due = F.stock.filter((x) => global.MosjesRivals.gone(x, F.now()));
      taking = (async () => { for (const x of due) await F.npcTake(x.id); })().finally(() => { taking = null; });
    }
    return taking;
  };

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
