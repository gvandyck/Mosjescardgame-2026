/* Bench v2 Slab Market: EVERY market number in one place (Gandalf, 2 Dec 2026: "so I can tune them after playtests").
   The plan: docs/slab-market/PLAN.md (copy of "Obby Card Game 2.0 - Slab Market Plan (2 Dec)"). Change a number here, reload, done.
   Grade odds for pulled copies live here too (js/app/copies.js reads them). */
(function (global) {
  'use strict';
  const HOUR = 3600 * 1000, DAY = 24 * HOUR;

  global.MosjesMarketConfig = {
    /* ---------- grades ---------- */
    /* Pulled copies, out of 100-ish (weights: the 7-to-10 rows of the plan's table; Gandalf 2 Dec: pulls stay 7 or better,
       so these 78 are scaled up to 100 → a 10 is about 7.7 in 100). Lower grades only come from wear in games. */
    gradeOdds: [[10, 6], [9.5, 5], [9, 9], [8.5, 12], [8, 18], [7.5, 12], [7, 16]],

    /* ---------- prices (section 2 of the prompt) ---------- */
    /* Base price at grade 6 (p6) and grade 10 (p10), Normal finish, per drop level.
       Our rarities map to the plan's drop levels (Gandalf, 2 Dec): ● common → Common, ◆ uncommon → Rare, ★ rare → Chase. */
    dropLevelOf: { common: 'common', uncommon: 'rare', rare: 'chase' },
    basePrice: { common: { p6: 40, p10: 600 }, rare: { p6: 100, p10: 1500 }, chase: { p6: 250, p10: 4000 } },
    /* Per card, by hand: { 'card-id': { p6: 120, p10: 2000 } } or { 'card-id': { level: 'chase' } }. */
    priceOverride: {},
    belowSixStep: 0.7,                       // below grade 6: p6 × 0.7^(6 − g)
    finish: { normal: 1, holo: 1.8, confetti: 5 },
    grailBonus: 2,                           // a Confetti 10 (the Obby grail): extra ×2
    trendingBonus: 1.5,

    /* ---------- Heat (section 3) ---------- */
    heat: {
      start: 1, min: 0.4, max: 3,
      // [this card, same friend (other cards of the same Mosje name), same type, counter type (the type that beats it)]
      soldToMarket: [0.94, 0.97, 0.99, 1.01],
      boughtFromMarket: [1.06, 1.03, 1.01, 0.99],   // also a Weekly Deal
      playerSaleFactor: 0.5,                        // player-to-player sale or Trade offer: half of these effects
      recoveryPerHour: 0.05,                        // every hour Heat += (1 − Heat) × 0.05
      wobble: [0.96, 1.04],                         // once a day every card × random(0.96–1.04)
      metaBonus: 1.01                               // each card in the winning deck of a battle
    },
    beats: { Physical: 'Digital', Digital: 'Creative', Creative: 'Physical' },   // Physical > Digital > Creative > Physical

    /* ---------- selling and buying (section 4) ---------- */
    quickSellShare: 0.9,                     // the Market pays 90% of the live price
    minListPrice: 50,
    listDays: [1, 3, 7],
    dailyQuickSellLimit: 0,                  // 0 = off; e.g. 5 = at most 5 quick sells per player per day
    /* Grading fee (Gandalf, 6 Dec): by the card's rarity × the copy's finish, so grading is about break-even on average
       (an average Normal slab: Common ~210, Uncommon ~530, Rare ~1400) and a good grade makes a profit. prices.js gradingFee(). */
    gradingFee: { common: 200, uncommon: 500, rare: 1300 },
    gradingFinish: { normal: 1, holo: 1.5, confetti: 3 },

    /* ---------- events (section 5) ---------- */
    trending: { hours: 24, perWeek: [1, 2] },

    /* ---------- Weekly Deals (section 6) ---------- */
    deals: {
      count: 3, days: 7, timeZone: 'Europe/Amsterdam',
      level: [['common', 60], ['rare', 30], ['chase', 10]],
      // [finish, grade, weight out of 100]
      gradeFinish: [['normal', 8.5, 15], ['normal', 9, 35], ['normal', 9.5, 12], ['normal', 10, 5],
        ['holo', 8.5, 6], ['holo', 9, 14], ['holo', 9.5, 5], ['holo', 10, 3],
        ['confetti', 9, 3.5], ['confetti', 9.5, 1], ['confetti', 10, 0.5]],
      priceFactor: [0.7, 1.3]
    },

    /* ---------- Trade offers (section 7) ---------- */
    trades: { perWeek: [1, 2], days: 7, valueRange: [0.9, 1.15], gradeSteps: [-0.5, 0, 0.5], nearestCards: 5 },

    /* ---------- history ---------- */
    historyEveryHours: 6,                    // one point of the 7-day line every 6 hours
    historyDays: 7,
    salesKept: 300,
    /* Grade bands for the price line and the "average sale" (lowest grade of each band). */
    bands: [[10, '10'], [9, '9–9.5'], [7, '7–8.5'], [1, 'under 7']],

    /* ---------- bots (makes the board feel alive; off by default, the dev panel turns it on) ---------- */
    bots: { on: false, actionsPerDay: 6, sellShare: 0.6 },

    HOUR, DAY
  };
})(window);
