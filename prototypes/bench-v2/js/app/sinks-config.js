/* Bench v2: every number of the coin sinks and the player level (docs/coin-sinks/PLAN.md), one section per phase.
   Each phase adds its own section. No logic here. */
(function (G) {
  'use strict';
  G.MosjesSinks = Object.assign(G.MosjesSinks || {}, {
    /* Phase 0: the coin ledger (js/app/ledger.js). */
    ledger: {
      days: 30,        // days of totals kept in your save (p.ledger)
      shareDays: 7,    // days of everyone's totals Gandalf can look at (ledgerTotals/{uid})
      /* Every reason a coin change may carry. Sinks are 'sink:<name>' (rent is 'sink:rent') and need no line here. */
      reasons: ['win', 'auto', 'spin', 'gift', 'godmode', 'pack', 'grading', 'express', 'sell', 'buy', 'friend-sell', 'friend-buy',
        'deal', 'trade', 'undo'],
      uncounted: ['godmode']   // playtest top-ups stay out of the totals
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
