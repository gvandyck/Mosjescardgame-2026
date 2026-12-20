/* Bench v2: loose cards in the shared online market: loose/{cardId_finish}, one transaction per move (js/market/loose.js).
   firestore.rules: copies are only added by a seller who is paid and loses that copy in the same write; a buy takes exactly
   one out while the buyer's coins drop by at least the record's ask. So a copy is bought only once. */
(function (global, Save) {
  'use strict';
  const F = global.MosjesFire, L = global.MosjesLoose, Fire = global.FirestoreMarketService;
  const PER = 20;   // records written in one transaction
  const AGAIN = [1000, 3000];   // a part that failed (connection, two writes at once) is tried again after these waits
  const NONE = 'You have no copy like that to sell.';
  const liveAt = (cardId, g, finish) => F.price(F.view(), cardId, g, finish, F.now());
  L.reads(Fire, () => F.loose, liveAt);
  const getRec = async (tx, k) => { const s = await tx.get(F.ref('loose/' + k)); return s.exists() ? s.data() : null; };

  /* onPart({ copies, coins }) after every part. What could not be sold after trying again is `left`: those cards stay yours. */
  Fire.sellRaw = async function (picks, onPart) {
    const mine = Save.me(), byRec = {};
    picks.forEach((x) => {
      const copy = global.MosjesCopies.list(mine, x.id).find((c) => c.uid === x.uid);
      if (copy) { const k = L.key(x.id, copy.finish); (byRec[k] || (byRec[k] = [])).push(x); }
    });
    const keys = Object.keys(byRec), total = { copies: 0, coins: 0 };
    if (!keys.length) return { error: NONE };
    for (let i = 0; i < keys.length; i += PER) {
      const part = keys.slice(i, i + PER);
      const reads = async (tx) => { const loose = {}; for (const k of part) loose[k] = await getRec(tx, k); return { loose }; };
      const once = () => F.act({ world: false }, reads, (c) => {
        const out = L.take(c.p, [].concat(...part.map((k) => byRec[k])));
        if (!out.copies) F.stop(NONE);
        const sum = {};   // the summary's entries, in the same write (js/market/loose-index.js, firestore.rules)
        L.byKey(out.sold).forEach((g) => { const next = L.shelve(c.loose[g.key], g); if (next) { c.tx.set(F.ref('loose/' + g.key), next); sum[g.key] = F.looseEntry(next); } });
        if (Object.keys(sum).length) c.tx.set(F.ref(F.INDEX), { recs: sum }, { merge: true });
        F.ledger(c, out.coins, 'raw-sell', null);
        return { copies: out.copies, coins: out.coins };
      });
      let r = await once();
      for (const wait of AGAIN) {
        if (!r.error || r.error === NONE || r.full) break;   // a used-up daily limit does not come back in seconds
        await new Promise((go) => setTimeout(go, wait));
        r = await once();
      }
      if (r.error === NONE) continue;   // these already went (another tab, or a try that did arrive)
      if (r.error) {   // what already went stays sold
        if (!total.copies) return r;
        const now = Save.me();
        total.left = picks.filter((x) => global.MosjesCopies.list(now, x.id).some((c) => c.uid === x.uid)).length;
        return total;
      }
      total.copies += r.copies; total.coins += r.coins;
      if (onPart) onPart(total);
    }
    return total.copies ? total : { error: NONE };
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
      c.tx.set(F.ref(F.INDEX), { recs: { [k]: F.looseEntry(d.rec) } }, { merge: true });
      global.MosjesLedger.change(c.p, -price, 'buy');
      global.MosjesCopies.put(c.p, cardId, Object.assign({}, d.copy, { got: Date.now() }));
      global.MosjesLedger.event(c.p, 'got-cards');
      F.ledger(c, -price, 'raw-buy', k);
      return { cardId, finish, price };
    });
  };
})(window, window.MosjesSave);
