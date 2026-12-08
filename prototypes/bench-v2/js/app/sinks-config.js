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
    },
    /* Phase 1: the player level (js/app/level*.js). XP numbers are first guesses: tune them after the ledger numbers. */
    level: {
      curve: { base: 100, power: 1.5 },   // XP from a level to the next = base × level ^ power; no top level
      xp: {
        botWin: 30, botLoss: 10, botDraw: 10, botGamesPerDay: 20,   // Vs bot: only the first 20 games a day
        streakWins: 3, streakBonus: 20,                             // Vs bot: extra on every 3rd win in a row
        autoWin: 15, autoLoss: 5, autoDraw: 5,                      // Auto battle: only its paid fights
        sellPer: 100, sellMax: 60, sellHeldMs: 24 * 3600e3,         // a slab to the shop: yours, or held 24 h
        deal: 10, trade: 10, ruil: 100,
        booster: 5, freePack: 2, grade: 10, gradeTen: 25, firstCopy: 20, spin: 5,
        sinkPer: 200                                                // every coin sink: 1 XP per 200 coins spent
      },
      packEvery: 5, pack: 'obby-crew',    // a free booster at level 5, 10, 15, …
      badgeEvery: 10,                     // a new badge look every 10 levels
      oldPlayers: 0.5,                    // XP for what you did before the level existed, at half value
      titles: { duelist: 'De Taksert', trader: 'De Handelaar', collector: 'De Verzamelaar' },   // placeholder names
      unlocks: { studioCase: 5, engraving: 15, vitrine6: 20, signing: 25, playmats: 30 }       // each phase settles its own
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
