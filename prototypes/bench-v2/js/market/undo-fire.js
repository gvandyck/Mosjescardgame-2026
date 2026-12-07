/* Bench v2 shared Slab Market: undoBuy, ONE transaction (rules: js/market/buy-hold.js). Your buy's sale row is deleted and
   in the same write the thing goes back: the stock slab, the Daily Deal or the friend's listing (their game waits 2 minutes
   before it collects, fire-keep.js). firestore.rules allow this only for the buyer, within 2 minutes (server time), with
   exactly the price coming back. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const B = () => global.MosjesBuyHold;
  const SALE = { market: 'S', deal: 'D', listing: 'L' };
  const WHERE = { market: 'stock/', deal: 'weeklyDeals/', listing: 'listings/' };

  global.FirestoreMarketService.undoBuy = function (slabId) {
    const mine = global.MosjesSave.me(), held = mine && F.slabOf(mine, slabId), u0 = held && held.undo;
    if (!u0) return Promise.resolve({ error: 'Too late to undo this buy.' });
    const read = async (tx) => {
      const sale = await tx.get(F.ref('sales/' + SALE[u0.kind] + u0.ref));
      const thing = u0.kind === 'market' ? null : await tx.get(F.ref(WHERE[u0.kind] + u0.ref));
      return { sale: sale.exists() ? sale.data() : null, thing: thing && thing.exists() ? thing.data() : null };
    };
    return F.act({ world: true }, read, (c) => {
      const s = F.slabOf(c.p, slabId);
      if (!s) F.stop('That slab is not in your vault.');
      const why = B().blocked(s, c.uid, F.sales, c.now);
      if (why) F.stop(why);
      const u = s.undo, fs = F.fs();
      if (!c.sale || c.sale.buyer !== c.uid) F.stop('Too late to undo this buy.');
      if (u.kind === 'listing') {
        if (!c.thing || c.thing.status !== 'sold' || c.thing.buyer !== c.uid) F.stop('Too late to undo this buy.');
        if (c.thing.paid) F.stop('Too late: the seller already has your coins.');
        c.tx.update(F.ref('listings/' + u.ref), { status: 'open', buyer: fs.deleteField(), buyerName: fs.deleteField(), soldAt: fs.deleteField() });
      } else if (u.kind === 'market') {
        const owner = u.back.owner;   // the trader who sold it gives your coins back, if they still have them
        if (owner) {
          c.w.npcs = global.MosjesNpcs.pay(c.w.npcs, global.MosjesMarketTime.dayKey(c.now));
          if ((c.w.npcs.coins[owner] || 0) < u.price) F.stop('Too late: the trader already spent your coins.');
          c.w.npcs.coins[owner] -= u.price;
        }
        c.tx.set(F.ref('stock/' + u.ref), u.back);   // exactly as it was: seller, markup, rival and clock
      } else {
        c.tx.update(F.ref('weeklyDeals/' + u.ref), { soldTo: null, soldName: null });
      }
      c.tx.delete(F.ref('sales/' + SALE[u.kind] + u.ref));
      F.removeSlab(c.p, slabId);
      c.p.coins += u.price;
      F.ledger(c, u.price, 'buy-undo', u.ref);
      c.w.heat = B().heatBack(c.w.heat, s.cardId, u);
      return { coins: u.price };
    }).then((r) => (r.error && /permission/.test(r.error) ? { error: 'Too late to undo this buy.' } : r));
  };
})(window);
