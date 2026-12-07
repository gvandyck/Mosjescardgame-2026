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
    /* Supply (Gandalf, 7 Dec: the market responds to packs opened; js/market/supply.js). Copies of the card in that version
       that exist → price factor. Rows [up to this many, factor]; 0 = more than that. Suggested numbers: tune after playtests.
       The Market itself never pays the "few of them" bonus when it buys from you (Gandalf, 7 Dec). */
    supply: { on: true, normal: [[5, 1.3], [20, 1], [0, 0.8]], foil: [[1, 1.5], [3, 1.2], [0, 1]] },
    /* Numbered toppers (7 Dec): per card at most this many slabs of grade 10 in that version, stamped "1/1", "2/3"… */
    toppers: { wavey: 1, confetti: 3 },
    belowSixStep: 0.7,                       // below grade 6: p6 × 0.7^(6 − g)
    finish: { normal: 1, holo: 1.8, confetti: 5, wavey: 15 },   // Wavey 15: placeholder (7 Dec)
    finishMinGrade: { holo: 8, confetti: 8.5, wavey: 9.5 },   // a foil copy never drops below this grade (Gandalf, 7 Dec)
    grailBonus: 2,                           // a Confetti 10 (the Obby grail): extra ×2
    trendingBonus: 1.5,

    /* ---------- Heat (section 3) ---------- */
    heat: {
      start: 1, min: 0.4, max: 3,
      // [this card, same friend (other cards of the same Mosje name), same type, counter type (the type that beats it)]
      soldToMarket: [0.94, 0.97, 0.99, 1.01],
      boughtFromMarket: [1.06, 1.03, 1.01, 0.99],   // also a Weekly Deal
      playerSaleFactor: 0.5,                        // player-to-player sale or Trade offer: half of these effects
      recoveryPerHour: 0.01,                        // every hour Heat += (1 − Heat) × 0.01 (7 Dec: demand lasts ~3 days to half)
      wobble: [0.96, 1.04],                         // once a day every card × random(0.96–1.04)
      metaBonus: 1.01                               // each card in the winning deck of a battle
    },
    beats: { Physical: 'Digital', Digital: 'Creative', Creative: 'Physical' },   // Physical > Digital > Creative > Physical

    /* ---------- selling and buying (section 4) ---------- */
    quickSellShare: 0.1,                     // only with npcs.on false: what the Market pays (was 0.9: packs → slabs → sell printed coins)
    /* No free coins (Gandalf, 7 Dec: "close loopholes pls"; js/market/resale.js). */
    resellShare: 0.9,                        // the computer pays at most this part of what you paid the computer for a slab
    maxListShare: 3,                         // you may ask a friend at most 3× the live price
    /* The traders (Gandalf, 7 Dec: 10 with limited money, "Keep a cheap fallback"; js/market/npcs.js).
       SUGGESTED numbers, for Gandalf to check before this goes live. Admin can switch them off: config/market { npcs: { on: false } }. */
    npcs: {
      on: true,
      fallbackShare: 0.1,                    // no trader wants your slab: the Market still pays this part. 0.15 and up: opening
                                             // boosters to grade and sell earns coins again (tests/proto-bench-v2/market-loops.test.ts)
      shopMarkup: 1.2,                       // what the Market asks for a slab it holds
      startDays: 5, walletDays: 30,          // a wallet starts with 5 days of allowance and fills up to 30 days
      holds: 6, keepDays: 5,                 // a trader stops buying after 6 slabs in 5 days
      buyListings: false,                    // traders buying player listings is OFF (7 Dec): without a server, database rules
                                             // can't tell a real trader buy from a faked one (free coins for the seller)
      looksPerDay: 3,                        // how often a trader looks at your listings (when buyListings is on)
      boosterEveryDays: 1,                   // each opens a booster a day, at its own hour, and sells the best card
      replayHours: 48,                       // after a long quiet spell only the last 48 hours of boosters are played out
      /* A lively shelf (7 Dec, js/market/rivals.js): a rival eyes a slab and takes it when its time is up. */
      bigPrice: 1500,                        // "big" = grade 10, Confetti, Wavey, or this price: announced, always eyed
      eyeChance: 0.7,                        // other slabs get a rival this often
      takeHours: { big: [2, 12], other: [6, 48] },
      topValue: 2000,                        // "rich" traders only buy slabs worth at least this
      /* buy: the share of a slab's price a trader pays you; ask: what it asks on the shelf. Keep buy at 0.11 or lower:
         above that, buying boosters to grade and sell makes coins (tests/proto-bench-v2/booster-loop.test.ts). */
      types: { collector: { buy: 0.11, ask: 1.5 }, bargain: { buy: 0.105, ask: 1 }, flipper: { buy: 0.105, ask: 1.3 }, rich: { buy: 0.11, ask: 2, startDays: 20 } },   // rich start full enough to fight over a chase 10
      /* [id, name, type, allowance a day, favourite friend] */
      traders: [
        ['bot:npc-fleur', 'Trader Fleur', 'collector', 100, 'Coert'], ['bot:npc-sem', 'Trader Sem', 'collector', 100, 'Gandoe'],
        ['bot:npc-noor', 'Trader Noor', 'collector', 100, 'Jeffrey'],
        ['bot:npc-bas', 'Trader Bas', 'bargain', 100], ['bot:npc-daan', 'Trader Daan', 'bargain', 100], ['bot:npc-lotte', 'Trader Lotte', 'bargain', 100],
        ['bot:npc-finn', 'Trader Finn', 'flipper', 150], ['bot:npc-sara', 'Trader Sara', 'flipper', 150],
        ['bot:npc-max', 'Trader Max', 'rich', 400], ['bot:npc-evi', 'Trader Evi', 'rich', 400]
      ]
    },
    minListPrice: 50,
    listDays: [1, 3, 7],
    /* What the shop pays for a raw copy (Gandalf, 6 Dec, "last run at balancing packs vs selling cards"): a small share of what
       the same card is worth as a slab at its grade (so a 10/10 pays far more than a 7), × finish. 25/50/125 flat paid
       243 coins for a 100-coin pack; 5/10/25 paid 49. This pays about 57 (10 cards ≈ 1 pack). One number to tune: share. */
    rawSell: { share: 0.025, typicalGrade: 8, min: 1, finish: { normal: 1, holo: 3, confetti: 10, wavey: 30 },
      bulkFee: 0.10 },   // "Sell bulk" (7 Dec, js/app/sell-bulk.js): the part of the total you hand in for selling all spares in one tap
    /* Selling has no wait and no daily limit (Gandalf, 7 Dec: the traders pay so little that there is nothing to rush).
       Both can be switched back on here, or in config/market: minutes a bought slab waits before it can be sold or listed,
       and slabs a player may quick sell per day. 0 = off. */
    resaleWaitMinutes: 0,
    dailySellLimit: 0,
    /* An accidental buy (shelf, Daily Deal, player listing) can be taken back this long: full price back (7 Dec,
       js/market/buy-hold.js). 0 = off. Online, firestore.rules also stop at 2 minutes. At most buyUndoMax buys at once. */
    buyUndoMinutes: 2,
    buyUndoMax: 5,
    /* Grading fee (Gandalf, 6 Dec, second call): a small step by rarity, the same for every finish
       (the first try, 200/500/1300 × 1.5 Holo × 3 Confetti, was far too expensive). prices.js gradingFee(). */
    gradingFee: { common: 50, uncommon: 100, rare: 200 },
    gradingFinish: { normal: 1, holo: 1, confetti: 1, wavey: 1 },
    /* Grading takes time (Gandalf, 6 Dec: "slabbing takes a day, like IRL"): a sent card comes back after `hours`;
       Express: after `expressHours`, for `expressFee` × the fee. At most `slots` cards at the grader at once. js/app/slabs.js. */
    gradingTime: { hours: 24, expressHours: 1, expressFee: 3, slots: 3 },

    /* ---------- events (section 5) ---------- */
    /* The market's cycle (Gandalf, 6 Dec 2026: "make the /week /day (daily, faster gameplay)"): 'day' = new deals,
       Trade offers, a Trending plan and a free pack every day at 00:00 Amsterdam; 'week' = every Monday, as before. */
    cycle: 'day',
    trending: { hours: 4, perCycle: [1, 2] },

    /* ---------- Weekly Deals (section 6) ---------- */
    deals: {
      count: 3, days: 1, timeZone: 'Europe/Amsterdam',
      // Gandalf, 6 Dec 2026: "add more market sales for holos, maybe ONE confetti". Every day (6 Dec: 3, "so it looks tidy"): 2 deals from gradeFinish
      // (about half of them Holo) + exactly one Confetti deal from `confetti`. Raising `mix` rerolls the current deals once.
      mix: 5,
      level: [['common', 60], ['rare', 30], ['chase', 10]],
      // [finish, grade, weight out of 100]
      gradeFinish: [['normal', 8.5, 12], ['normal', 9, 28], ['normal', 9.5, 10], ['normal', 10, 4],
        ['holo', 8.5, 12], ['holo', 9, 20], ['holo', 9.5, 9], ['holo', 10, 5]],
      confetti: [['confetti', 9, 70], ['confetti', 9.5, 30]],   // never a 10: those are numbered toppers (7 Dec)
      priceFactor: [1.0, 1.3]                // never a discount: buy cheap + quick sell was free coins (Gandalf, 7 Dec: close loopholes)
    },

    /* ---------- Trade offers (section 7) ---------- */
    // coinShare: of the value your slab has over the card you get, the part that comes as coins (the same low share the traders pay)
    trades: { perCycle: [1, 2], days: 1, valueRange: [0.85, 1.0], gradeSteps: [-0.5, 0, 0.5], nearestCards: 5, coinShare: 0.1 },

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
