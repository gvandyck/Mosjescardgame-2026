/* Bench v2: loose cards in the shared online market: loose/{cardId_finish}, one transaction per move (js/market/loose.js).
   firestore.rules: copies are only added by a seller who is paid and loses that copy in the same write; a buy takes exactly
   one out while the buyer's coins drop by at least the record's ask. So a copy is bought only once. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire, L = global.MosjesLoose, Fire = global.FirestoreMarketService;
  const PER = 20;   // records written in one transaction
  const liveAt = (cardId, g, finish) => F.price(F.view(), cardId, g, finish, F.now());
  L.reads(Fire, () => F.loose, liveAt);
  const getRec = async (tx, k) => { const s = await tx.get(F.ref('loose/' + k)); return s.exists() ? s.data() : null; };

  Fire.sellRaw = async function (picks) {
    const mine = Save.me(), byRec = {};
    picks.forEach((x) => {
      const copy = global.MosjesCopies.list(mine, x.id).find((c) => c.uid === x.uid);
      if (copy) { const k = L.key(x.id, copy.finish); (byRec[k] || (byRec[k] = [])).push(x); }
    });
    const keys = Object.keys(byRec), total = { copies: 0, coins: 0 };
    if (!keys.length) return { error: 'You have no copy like that to sell.' };
    for (let i = 0; i < keys.length; i += PER) {
      const part = keys.slice(i, i + PER);
      const reads = async (tx) => { const loose = {}; for (const k of part) loose[k] = await getRec(tx, k); return { loose }; };
      const r = await F.act({ world: false }, reads, (c) => {
        const out = L.take(c.p, [].concat(...part.map((k) => byRec[k])));
        if (!out.copies) F.stop('You have no copy like that to sell.');
        L.byKey(out.sold).forEach((g) => { const next = L.shelve(c.loose[g.key], g); if (next) c.tx.set(F.ref('loose/' + g.key), next); });
        F.ledger(c, out.coins, 'raw-sell', null);
        return { copies: out.copies, coins: out.coins };
      });
      if (r.error) return total.copies ? total : r;   // what already went stays sold
      total.copies += r.copies; total.coins += r.coins;
    }
    return total;
  };
  Fire.buyRaw = function (cardId, finish, seen) {
    const k = L.key(cardId, finish);
    return F.act({ world: false }, async (tx) => ({ rec: await getRec(tx, k) }), (c) => {
      if (!c.rec || !c.rec.list.length) F.stop('Someone was faster: that card is gone.');
      const price = L.price(c.rec, liveAt);
      if (seen && price > seen) F.stop('The price just went up. Look again.');
      if (c.p.coins < price) F.stop('You need ' + price + ' coins.');
      const d = L.draw(c.rec, Math.random);
      c.tx.set(F.ref('loose/' + k), d.rec);
      global.MosjesLedger.change(c.p, -price, 'buy');
      global.MosjesCopies.put(c.p, cardId, Object.assign({}, d.copy, { got: Date.now() }));
      global.MosjesLedger.event(c.p, 'got-cards');
      F.ledger(c, -price, 'raw-buy', k);
      return { cardId, finish, price };
    });
  };
})(window, window.MosjesSave);
