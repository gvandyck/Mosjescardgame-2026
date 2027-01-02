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
    /* Top Tier (Gandalf, 7 Dec: "i want the highest of tier cards to be near 1million coins. like the top TOP cards").
       cards: add an id here to make it Top Tier; players see a "Top Tier" label on it (js/app/top-tier.js).
       price: the price of its grade 10 per foil, in place of the card's value × finish. Few copies make it dearer, like any
       card (`supply`, Gandalf, 26 Dec: "i want it to be dynamic too"): a Wavey 10 is 4.5 million when it is the only one.
       31 Dec, Gandalf: a 10 "at LEAST 2 or 3 mill" in Wavey, "up to 5mill" in the code rain (coderegen, shown as Elite), and no limit on what the
       shop pays ("nah, its fine"). Holo stays 150.000, so people play it.
       Lower grades follow the card's own grade curve, and each foil stays above every ordinary card at the same grade.
       Heat, swing and Trending still move it; Sell and Buy are the usual parts of it. */
    topTier: { cards: ['protector', 'elites', 'lichten-aan'], price: { holo: 150000, woozy: 600000, grinna: 600000, confetti: 750000, wavey: 3000000, dubbel: 4000000, coderegen: 5000000 } },
    /* Supply (Gandalf, 7 Dec: the market responds to packs opened; js/market/supply.js). Copies of the card in that version
       that exist → price factor. Rows [up to this many, factor]; 0 = more than that. Suggested numbers: tune after playtests.
       It is part of the price on screen, for buying and for selling. */
    supply: { on: true, normal: [[5, 1.3], [20, 1], [0, 0.8]], foil: [[1, 1.5], [3, 1.2], [0, 1]] },
    /* Top versions (7 Dec): the computer never makes a 10 in these (a deal, Trade offer or test bot gives a 9.5 instead).
       This is NOT the list of what gets a "No.": every 10 does (js/market/toppers.js). */
    toppers: { woozy: true, grinna: true, coderegen: true, wavey: true, confetti: true, dubbel: true },
    /* A low "No." is worth more (Gandalf, 26 Dec; js/market/low-no.js): × this for the lowest number left of that card and
       foil, the second and the third. When No. 1 breaks, No. 2 takes the first one. */
    lowNo: { on: true, place: [1.5, 1.25, 1.1], signed: 10000 },   // signed: an autograph on a No. 1 adds this many coins (Gandalf, 29 Dec)
    belowSixStep: 0.7,                       // below grade 6: p6 × 0.7^(6 − g)
    finish: { normal: 1, holo: 1.8, woozy: 4, grinna: 4, confetti: 5, wavey: 15, coderegen: 25, dubbel: 30 },   // Wavey 15: placeholder (7 Dec). Dubbel zien 30: half as common as Wavey, twice the factor
    finishMinGrade: { holo: 8, woozy: 8.5, grinna: 8.5, confetti: 8.5, wavey: 9.5, coderegen: 9.5, dubbel: 9.5 },   // a foil copy never drops below this grade (Gandalf, 7 Dec)
    grailBonus: 2,                           // a Confetti 10: extra ×2
    trendingBonus: 1.5,

    /* ---------- Heat (section 3) ---------- */
    heat: {
      start: 1, min: 0.4, max: 3,
      // [this card, same friend (other cards of the same Mosje name), same type, counter type (the type that beats it)]
      soldToMarket: [0.94, 0.97, 0.99, 1],          // selling never lifts another card (nothing to farm)
      boughtFromMarket: [1.06, 1, 1, 1],            // also a Daily Deal; only that card, so buying one never lifts another
      playerSaleFactor: 0.5,                        // a rival trader's buy: half of these effects (friend sales: no effect)
      recoveryPerHour: 0.01,                        // every hour Heat += (1 − Heat) × 0.01 (7 Dec: demand lasts ~3 days to half)
      wobble: [0.96, 1.04],                         // once a day every card × random(0.96–1.04)
      metaBonus: 1.01,                              // each card in the winning deck of a battle…
      metaMax: 1.1                                  // …up to this Heat: winning alone never beats the shop's markup
    },
    beats: { Physical: 'Digital', Digital: 'Creative', Creative: 'Physical' },   // Physical > Digital > Creative > Physical

    /* ---------- selling and buying: ONE Sell price, ONE Buy price (Gandalf, 7 Dec 2026) ----------
       The price on screen = value × Heat × swing × Trending × supply (js/market/prices.js).
       Buy: every shop seller asks that price × shopMarkup, Daily Deals too (frozen for the day).
       Sell: a grade 10 gets the whole price; a Wavey, Elite or Dubbel zien 9 / 9.5 half (`half`: their lowest grade is 9.5,
       Gandalf 7 Dec); a 9 or 9.5, or any Holo / Confetti below 10, a quarter; the rest 8%.
       Buying and selling straight back never earns (tests/proto-bench-v2/market-loops.test.ts). */
    shopMarkup: 1.2,                         // keep between 1 and 2 (firestore.rules)
    sellPart: { ten: 1, top: 0.5, half: ['wavey', 'coderegen', 'dubbel'], good: 0.25, rest: 0.08 },
    /* The shop bargains when a slab would sell for more than `from` (Gandalf, 31 Dec 2026; js/market/bargain.js): a new offer
       every day, 1% to 10% under the Sell price, now and then a bad day at 70%. A card's trend moves both a bit: badChance is
       about 1 day in 5 when it is down and 1 in 50 when it is up. from: 0 = off. */
    bargain: { from: 100000, off: [0.01, 0.10], badPart: 0.7, badChance: 0.1, trendSpan: 0.25, trendPull: 0.8, trendShift: 0.35 },
    maxListShare: 0,                         // 0 = no cap (Gandalf, 21 Dec: "set its price, like 100k, no limits"); was 3× the price
    /* The swing (the market's mood): every card slowly rises and falls on its own, the same for everyone.
       amount 0.22 = between about 0.80× and 1.25×, a new high or low every knotHours. 0 = off. */
    swing: { amount: 0.22, knotHours: 36 },
    mark: { high: 1.08, low: 0.92 },         // "high / low right now": this far from the 7-day average
    /* The traders (Gandalf, 7 Dec; js/market/npcs.js). They all pay the same (the Sell price) and never run out of coins.
       They open boosters, sell on the shelf and eye slabs. Admin can switch them off: config/market { npcs: { on: false } }. */
    npcs: {
      on: true,
      holds: 6, keepDays: 5,                 // a trader opens no booster while it holds 6 slabs from the last 5 days
      boosterEveryDays: 1,                   // each opens a booster a day, at its own hour, and sells the best card
      tenChance: 0.2,                        // that slab is a 10 about 1 in 5 (20 Dec, Gandalf: "a nice change to see a 10")
      replayHours: 48,                       // after a long quiet spell only the last 48 hours of boosters are played out
      /* A lively shelf (7 Dec, js/market/rivals.js): a rival eyes a slab and takes it when its time is up. */
      bigPrice: 1500,                        // "big" = grade 10, Confetti, Wavey, or this price: announced, always eyed
      eyeChance: 0.7,                        // other slabs get a rival this often
      takeHours: { big: [2, 12], other: [6, 48], ten: [48, 96] },   // ten: a trader's 10 stays 2–4 days (20 Dec), so players see it
      topValue: 2000,                        // "rich" traders only eye slabs worth at least this
      /* [id, name, type, favourite friend]. The ids are also listed in firestore.rules. */
      traders: [
        ['bot:npc-fleur', 'Trader Fleur', 'collector', 'Coert'], ['bot:npc-sem', 'Trader Sem', 'collector', 'Gandoe'],
        ['bot:npc-noor', 'Trader Noor', 'collector', 'Jeffrey'],
        ['bot:npc-bas', 'Trader Bas', 'bargain'], ['bot:npc-daan', 'Trader Daan', 'bargain'], ['bot:npc-lotte', 'Trader Lotte', 'bargain'],
        ['bot:npc-finn', 'Trader Finn', 'flipper'], ['bot:npc-sara', 'Trader Sara', 'flipper'],
        ['bot:npc-max', 'Trader Max', 'rich'], ['bot:npc-evi', 'Trader Evi', 'rich']
      ]
    },
    minListPrice: 1,   // Gandalf, 18 Dec: "make 1 the minimum" (was 50)
    /* Swap: slabs for slabs between players (8 Dec, js/market/swap.js). No time limit. An offer holds at most maxSlabs
       (also in firestore.rules), and you put up at most maxUp at once. */
    swap: { maxSlabs: 5, maxUp: 6, newsKept: 20 },
    /* A loose card (not slabbed): this part of its value at its grade and finish, without swings (js/app/sell-raw.js).
       A better card never pays less than a worse one; "Sell bulk" is these numbers added up (js/app/sell-bulk.js). */
    rawSell: { share: 0.08, min: 1 },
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
    gradingFinish: { normal: 1, holo: 1, woozy: 1, grinna: 1, coderegen: 1, confetti: 1, wavey: 1, dubbel: 1 },
    /* Grading takes time (Gandalf, 6 Dec: "slabbing takes a day, like IRL"; 7 Dec: half that): a sent card comes back after `hours`;
       Express: after `expressHours`, for `expressFee` × the fee. At most `slots` cards at the grader at once. js/app/slabs.js. */
    gradingTime: { hours: 12, expressHours: 0.5, expressFee: 3, fastMinutes: 0, slots: 3 },   // fastMinutes 0 = Instant (Gandalf, 22 Dec: "the fast tickets but 0min")
    /* Fast tickets (Gandalf, 21 Dec: "1 eu = 25 grades"): 1 ticket = 1 card back in `fastMinutes`, no coins. Paid with a free
       ING/Tikkie link (url; empty = not for sale yet); Gandalf presses Paid by hand (js/app/fast-tickets.js).
       on: false = hidden for everyone (Gandalf, 21 Dec: "hide it for now, we'll make a real working link later"). */
    tickets: { on: false, per: 25, euros: 1, url: '' },   // 22 Dec: no more €1 bank link (it was his ING request); tickets now come from a spliff
    /* Buy me a spliff (Gandalf, 22 Dec: "i want to give some free gradings for donating"): €4,20 through PayPal inside the game,
       with the player's account on the payment; the 15-minute check (tools/paypal/spliffs.cjs) asks PayPal if it is real and then
       adds `tickets` fast tickets (Instant). clientId: the PUBLIC id of his PayPal app (the secret is a GitHub secret only).
       Empty = the leaf only opens his PayPal.me page and the tickets stay hidden. js/app/spliff.js. */
    spliff: { clientId: 'BAAnzYKmuTbuwRZNcLIevqMDFWh9QS3N-XFF7oFUU69N0B-V7x_gGX0aw11y8-DDk5it5X3lPd899awq4Q', euros: '4.20', tickets: 50, comets: 1,   // his live app "Mosjes" (22 Dec)
      small: { euros: '1.33', tickets: 15, comets: 0, signs: 7 } },   // 29 Dec: the small one: €1,33 + 7 reads 1337. signs = free signatures, duure = Duure packs (spliff-extras.js). A change here: also PACKS in tools/paypal/spliffs.cjs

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
      mix: 6,
      level: [['common', 60], ['rare', 30], ['chase', 10]],
      // [finish, grade, weight out of 100]
      gradeFinish: [['normal', 8.5, 12], ['normal', 9, 28], ['normal', 9.5, 10], ['normal', 10, 4],
        ['holo', 8.5, 12], ['holo', 9, 20], ['holo', 9.5, 9], ['holo', 10, 5]],
      confetti: [['confetti', 9, 70], ['confetti', 9.5, 30]],   // never a 10: those are numbered toppers (7 Dec)
      // ...except now and then (Gandalf, 21 Dec: "allow it, but rarely", about once a week): on about 1 day in 7 the Confetti
      // deal is a top-version 10 instead, Wavey, Confetti or Fuzzy, any card. Its own dice (js/market/catch-up.js rollDay),
      // so on the other days the deals and their ids stay exactly as before.
      topTen: { chance: 1 / 7, table: [['wavey', 10, 1], ['confetti', 10, 1], ['dubbel', 10, 1]] }
    },

    /* ---------- Trade offers (section 7) ---------- */
    // valueRange: the card you get sells for this part of what yours sells for; bonus: card + coins come to 5–10% MORE than
    // yours (Gandalf, 20 Dec: "boost the profits a bit so you at least make a small dime"), random per offer
    trades: { perCycle: [1, 2], days: 1, valueRange: [0.85, 1.0], bonus: [0.05, 0.10], gradeSteps: [-0.5, 0, 0.5], nearestCards: 5 },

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
