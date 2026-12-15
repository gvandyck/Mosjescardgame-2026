/* Bench v2: the two numbers the trophies need that the game did not keep yet (8 Dec 2026).
   - p.stats.graded: slabs you sent to grading. Starts once from what you still have: slabs without a price stamp (not
     bought) plus the cards at the grader. (slabVault.cert is no count: it never went up, js/app/slabs.js.)
   - p.stats.salesCoins: coins from sales to the shop. Starts at 0: older sales were never written down.
   Both follow the ledger's reasons (sinks-config saleReasons / gradeReasons): listen() hears every coin change. */
(function (g) {
  'use strict';
  const C = () => g.MosjesSinks.flex.trophies;
  const saved = (p) => { const n = p && p.stats && p.stats.graded; return Number.isInteger(n) && n >= 0 ? n : null; };
  const fromSlabs = (p) => ((p && p.slabs) || []).filter((s) => !s.paid && !s.ruil && !s.swapped).length + ((p && p.slabVault && p.slabVault.grading) || []).length;
  const graded = (p) => (saved(p) != null ? saved(p) : fromSlabs(p));

  /* Write the starting count down once. True when it wrote. */
  function seed(p) {
    if (saved(p) != null) return false;
    p.stats = Object.assign({}, p.stats, { graded: fromSlabs(p) });
    return true;
  }
  const seeded = (p) => saved(p) != null;

  /* A coin change that went through. */
  function coins(p, delta, reason) {
    if (delta > 0 && C().saleReasons.includes(reason)) {
      p.stats = Object.assign({}, p.stats);
      p.stats.salesCoins = (p.stats.salesCoins || 0) + delta;
    }
    if (delta < 0 && C().gradeReasons.includes(reason)) {
      seed(p);
      p.stats = Object.assign({}, p.stats, { graded: p.stats.graded + 1 });
    }
  }

  /* A card taken back from the grader ungraded (js/app/grade-cancel.js): it was counted when you sent it. */
  function cancelled(p) {
    if (saved(p) > 0) p.stats = Object.assign({}, p.stats, { graded: p.stats.graded - 1 });
  }

  /* Once, on MosjesLedger.on: the ledger sends every coin change as an event { kind: reason, coins: delta }. */
  let heard = null;
  function listen() {
    const L = g.MosjesLedger;
    if (!L || !L.on || heard === L) return false;
    heard = L;
    L.on((p, ev) => coins(p, ev.coins, ev.kind));
    return true;
  }

  g.MosjesTrophyCount = { graded, seed, seeded, coins, cancelled, listen };
  listen();   // ledger.js is loaded long before this file
})(typeof window !== 'undefined' ? window : globalThis);
