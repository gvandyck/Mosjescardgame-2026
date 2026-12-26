/* Bench v2: the traders in the shared online market. There is no server: whoever runs the hourly catch-up
   (js/market/fire-jobs.js) also moves them. What they remember lives in market/world.npcs.
   - Right after the catch-up: each booster slab goes on the shelf in its own transaction, with the day marked in
     market/npcPacks (firestore.rules: one per trader per day), so a refused one never stops the market. There it also gets
     its cert and, for a 10, its No. (js/market/fire-grade.js).
   - Any time: a rival whose clock ran out takes its slab from the shelf (js/market/rivals.js), one transaction each. */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const N = () => global.MosjesNpcs;
  const T = () => global.MosjesMarketTime;
  const J = () => global.MosjesMarketJobs;
  const H = () => global.MosjesMarketHeat;
  const P = () => global.MosjesMarketPrices;

  const worth = (s, x, t) => Math.round(J().price(s, x.cardId, x.grade, x.finish || 'normal', t) * global.MosjesLowNo.factor(x));   // its No. counted

  F.npcStep = () => {
    const added = F.pulled = [];   // this catch-up's new slabs (so a trader's "full" counts them too); written after it
    return (s, t) => {
      if (!N().on()) return;
      s.npcs = N().state(s.npcs);
      if (t < Date.now() + (s.offset || 0) - global.MosjesMarketConfig.npcs.replayHours * J().HOUR) return;
      N().pulls(s.npcs, F.stock.concat(added), (id, g, f) => J().price(s, id, g, f, t), Math.random, t).forEach((p) => {
        const slab = N().listed(p.slab, p.trader, worth(s, p.slab, t), Math.random);
        added.push(Object.assign(slab, { pday: Math.round(Date.parse(T().dayKey(t)) / 86400000) }));
      });
    };
  };
  /* The booster slabs of the last catch-up, one transaction each. */
  F.npcPulls = async function () {
    for (const slab of (F.pulled || []).splice(0)) {
      await F.grading(async (tx) => {
        const ref = F.ref('market/npcPacks'), doc = await tx.get(ref), days = (doc.exists() && doc.data().days) || {};
        if ((days[slab.owner] || 0) >= slab.pday) return;
        const id = 'n-' + slab.owner + '-' + slab.pday, mint = await F.mint(tx, slab);
        tx.set(F.ref('stock/' + id), mint(Object.assign({}, slab), id));
        tx.set(ref, { days: Object.assign({}, days, { [slab.owner]: slab.pday }) });
      });
    }
  };

  F.npcTake = (stockId) => F.fs().runTransaction(F.api().db, async (tx) => {
    const ws = await tx.get(F.ref('market/world')), xs = await tx.get(F.ref('stock/' + stockId));
    if (!ws.exists() || !xs.exists()) return false;
    const s = Object.assign(F.blankWorld(0), global.MosjesClean.world(ws.data())), x = xs.data(), now = Date.now() + (s.offset || 0);
    if (!global.MosjesRivals.gone(x, now)) return false;
    const price = P().buyFor(worth(s, x, now));
    s.heat = H().applySale(J().heatNow(s, now), x.cardId, 'buy', true);
    s.lastTick = Math.max(s.lastTick, now);
    tx.delete(F.ref('stock/' + stockId));
    tx.set(F.ref('sales/S' + stockId), { t: x.takeAt, kind: 'market', cardId: x.cardId, grade: x.grade, finish: x.finish || 'normal',
      price, buyer: x.rival, buyerName: x.rivalName, seller: x.owner || 'market', sellerName: x.ownerName || null, ref: stockId });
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
})(window);
