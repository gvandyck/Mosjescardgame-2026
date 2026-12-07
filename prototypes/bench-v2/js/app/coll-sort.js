/* Bench v2: the Collection's sort (Gandalf, 6 Dec 2026: "sort on value" and "sort on rarity, Holo > rare > uncommon etc").
   Pure: cards + player in, a new ordered list out. Cards you don't own always go last, in card-number order.
   - number: the card number (#001 first), the old order.
   - value:  your best copy's worth (js/app/profile-worth.js: what the shop pays now), highest first.
   - rarity: your best copy's finish first (Wavey > Confetti > Holo > Common), then the card that is hardest to pull.
   A second tap on the chosen sort turns it round (Gandalf, 7 Dec): # goes last card first (missing cards in their places),
   Value and Rarity go low first. Ties stay in card-number order.
   MosjesCollSort.SORTS = [[key, label]], .order(cards, p, key, turned), .flips(key). */
(function (global) {
  'use strict';
  const SORTS = [['number', '#'], ['value', 'Value'], ['rarity', 'Rarity']];
  /* The harder a card is to pull, the higher it ranks (its pull weight, js/market/card-values.js). */
  const foilOnly = (id) => !!(((global.MOSJES_DECK || {}).cards || []).find((c) => c.id === id) || {}).foilOnly;
  const pullRank = (id) => { const v = (global.MosjesCardValues || {})[id]; return v && !foilOnly(id) ? -v.weight : 0; };   // a foil-only card is the hardest of all
  /* No loose copy: the slab (or the card at the grader) stands for it. */
  const cased = (p, id) => (global.MosjesCopies.list(p, id).length ? null : global.MosjesOwned.cased(p, id));
  const bestFinish = (p, id) => { const x = cased(p, id); return x ? x.finish : global.MosjesCopies.best(p, id); };
  const finRank = (p, id) => global.MosjesCopies.rank(id, bestFinish(p, id));   // the ladder (js/app/copies.js)
  const worth = (p, id) => {
    const W = global.MosjesWorth, x = cased(p, id);
    if (!W) return 0;
    return x && x.slab ? W.slab(x.slab) : W.copy(id, global.MosjesCopies.bestCopy(p, id) || bestFinish(p, id));
  };
  const KEYS = {
    value: (p, c) => [worth(p, c.id), pullRank(c.id)],
    rarity: (p, c) => [finRank(p, c.id), pullRank(c.id), worth(p, c.id)]
  };

  function order(cards, p, key, turned) {
    const k = KEYS[key], dir = turned ? -1 : 1;
    const own = (c) => global.MosjesOwned.has(p, c.id);
    const num = (c) => c.number || 0;
    if (!k) return turned ? cards.slice().sort((a, b) => num(b) - num(a)) : cards.slice();
    const score = {};
    cards.forEach((c) => { score[c.id] = own(c) ? k(p, c) : null; });
    return cards.slice().sort((a, b) => {
      const sa = score[a.id], sb = score[b.id];
      if (!sa || !sb) return (sa ? -1 : sb ? 1 : 0) || num(a) - num(b);
      for (let i = 0; i < sa.length; i++) if (sb[i] !== sa[i]) return dir * (sb[i] - sa[i]);
      return num(a) - num(b);
    });
  }

  global.MosjesCollSort = { SORTS, order, pullRank, flips: (key) => key === 'number' || !!KEYS[key] };
})(window);
