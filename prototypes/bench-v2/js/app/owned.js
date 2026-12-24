/* Bench v2: which cards you HAVE (Gandalf, 7 Dec 2026: "i mean you ''have it''! slab or non slabs").
   A card counts when you have a loose copy, a slab of it, one at the grader, or one that is up for trade or for sale (js/app/held.js). Only for "how many different cards"
   and what the Collection shows. Deck, selling and grading stay on loose copies (p.collection / p.copies), and worth
   (js/app/profile-worth.js) already counts loose copies and slabs apart.
   MosjesOwned.has(p, id), .count(p, cards), .cased(p, id) → { slab (null = at the grader, or held: 'trade' | 'sale'), n, finish } or null. */
(function (global) {
  'use strict';
  const finishOf = (s) => s.finish || (s.holo ? 'holo' : 'normal');
  const rank = (s) => global.MosjesCopies.rank(s.cardId, finishOf(s));
  const atGrader = (p) => ((p && p.slabVault && p.slabVault.grading) || []).map((g) => g.slab).filter(Boolean);

  /* The card in a case: your shiniest, then highest, slab; else the one at the grader (its grade stays secret). */
  function cased(p, id) {
    const slabs = ((p && p.slabs) || []).filter((s) => s.cardId === id).sort((a, b) => rank(b) - rank(a) || b.grade - a.grade);
    if (slabs.length) return { slab: slabs[0], n: slabs.length, finish: finishOf(slabs[0]) };
    const away = atGrader(p).filter((s) => s.cardId === id).sort((a, b) => rank(b) - rank(a));
    if (away.length) return { slab: null, n: away.length, finish: finishOf(away[0]) };
    const held = global.MosjesHeld ? global.MosjesHeld.of(p, id) : [];
    return held.length ? { slab: null, held: held[0].why, n: held.length, finish: held[0].finish, scores: held[0].scores } : null;
  }
  const has = (p, id) => (((p && p.collection) || {})[id] || 0) > 0 || !!cased(p, id);
  const count = (p, cards) => cards.filter((c) => has(p, c.id)).length;

  global.MosjesOwned = { has, count, cased };
})(window);
