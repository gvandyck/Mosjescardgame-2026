/* Bench v2: a raw card for sale to players at your own price (Gandalf, 21 Dec 2026: "offer it to players for X coins, any
   price, like 100k, no limits"). The rules both markets share (js/market/local-service.js, fire-moves.js, fire-keep.js). Pure.
   A listing holds `card: { cardId, copy }` instead of `slab`. The copy LEAVES your save when you list it (like Swap) and comes
   back when you cancel; the buyer gets exactly that copy (same uid, same scores), and you collect the coins as with a slab.
   Others see the card and its finish, never the copy's scores. A copy in your deck can't be listed (take it out first).
   No undo for the buyer (a loose card bought from the shop has none either). Old tabs never see such a listing
   (js/market/clean.js before 21 Dec only lets slab listings through). */
(function (global) {
  'use strict';
  const S = () => global.MosjesSwap;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isRaw = (l) => !!(l && !l.slab && l.card && typeof l.card === 'object');
  /* The card a listing sells, slab or raw. */
  const cardIdOf = (l) => (isRaw(l) ? l.card.cardId : l && l.slab ? l.slab.cardId : null);
  const finishOf = (l) => (isRaw(l) ? (l.card.copy && l.card.copy.finish) || 'normal' : (l && l.slab && l.slab.finish) || 'normal');
  /* The copy to list, as { cardId, copy }, or { error }. */
  function pick(p, cardId, uid) {
    const why = S().whyCard(p, cardId, uid);
    if (why) return { error: why === 'In your deck. Take it out first.' ? 'This copy is in your deck. Take it out of your deck first.' : why };
    const copy = (global.MosjesCopies.list(p, cardId) || []).find((c) => c.uid === uid);
    return { card: { cardId, copy: clone(copy) } };
  }
  /* The row in the sales history: the card and its finish, no grade, no scores. */
  const saleRow = (l) => ({ kind: 'listing', raw: true, cardId: l.card.cardId, finish: finishOf(l) });
  global.MosjesRawListing = { isRaw, cardIdOf, finishOf, pick, saleRow };
})(typeof window !== 'undefined' ? window : globalThis);
