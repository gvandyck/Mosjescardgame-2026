/* Bench v2 population report online (js/market/pop.js): ONE document, market/pop, shared by every player.
   Reads: 1 when a screen first shows the numbers, then kept 5 minutes (no listener). Writes: +1 read +1 write per slab, inside
   a transaction: F.mint (a slab the Market makes) and countPop (your own slab, when you reveal it).
   F.popRead(tx) → add(slab); FirestoreMarketService.countPop(slab), .pop() → { cards } (never an error: {} when unreachable). */
(function (global) {
  'use strict';
  const F = global.MosjesFire;
  const Fire = global.FirestoreMarketService;
  const Pop = () => global.MosjesPop;
  const KEEP = 5 * 60e3;
  let kept = null;   // { at, doc }

  /* Read the tally now (all reads of a transaction come before its writes); add(slab) writes one card's new entry. */
  F.popRead = async function (tx) {
    const ref = F.ref('market/pop'), d = await tx.get(ref), doc = d.exists() ? d.data() : {};
    return (slab) => {
      if (!Pop().counts(doc, slab)) return;
      const entry = Pop().added((doc.cards || {})[slab.cardId], slab);
      doc.cards = Object.assign({}, doc.cards, { [slab.cardId]: entry });
      tx.set(ref, { cards: { [slab.cardId]: entry } }, { merge: true });
      if (kept) kept.doc = doc;
    };
  };

  Object.assign(Fire, {
    /* Your own slab, revealed: on the tally. Offline or refused: it stays off (the recount tool puts it right). */
    countPop(slab) {
      if (!global.navigator.onLine || !Pop().counts(null, slab)) return Promise.resolve({});
      return F.grading(async (tx) => { (await F.popRead(tx))(slab); return {}; });
    },
    async pop() {
      if (kept && Date.now() - kept.at < KEEP) return { cards: kept.doc.cards || {} };
      try {
        await F.start();
        const d = await F.fs().getDoc(F.ref('market/pop'));
        kept = { at: Date.now(), doc: d.exists() ? d.data() : {} };
        return { cards: kept.doc.cards || {} };
      } catch (e) { return {}; }
    }
  });
})(window);
