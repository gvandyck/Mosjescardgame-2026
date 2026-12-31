/* Bench v2: every number of the coin sinks and the player level (docs/coin-sinks/PLAN.md), one section per phase.
   Each phase adds its own section. No logic here. */
(function (G) {
  'use strict';
  const vitrine = (slots, o) => Object.assign({ kind: 'vitrine', slots, name: 'Vitrine ' + slots }, o);
  const sleeve = (name, o) => Object.assign({ kind: 'sleeve', name }, o);
  const mat = (name, o) => Object.assign({ kind: 'mat', name, minLevel: 5 }, o);   // playmats open at level 5 (Gandalf, 22 Dec)
  /* A playmat you get with your level (level-track-config.js): never for sale, no price. Looks shows "Level N" until you have it. */
  const reward = (name, level) => ({ kind: 'mat', name, minLevel: level, reward: true });
  /* A look for the display case on your Profile (js/app/case-styles.js): comes with your level, never for sale. */
  const caseLook = (name, level) => ({ kind: 'case', name, minLevel: level, reward: true });
  const pic = (name, o) => Object.assign({ kind: 'pic', name }, o);
  const frame = (name, look) => ({ kind: 'frame', name: name + ' frame', look, rent: 10000 });   // worn around your picture (Gandalf, 15 Dec: 10.000 a week, was 100.000)
  G.MosjesSinks = Object.assign(G.MosjesSinks || {}, {
    /* Phase 0: the coin ledger (js/app/ledger.js). */
    ledger: {
      days: 30,        // days of totals kept in your save (p.ledger)
      shareDays: 7,    // days of everyone's totals Gandalf can look at (ledgerTotals/{uid})
      /* Every reason a coin change may carry. Sinks are 'sink:<name>' (rent is 'sink:rent') and need no line here. */
      reasons: ['win', 'auto', 'spin', 'gift', 'godmode', 'pack', 'grading', 'express', 'sell', 'buy', 'friend-sell', 'friend-buy',
        'deal', 'trade', 'undo', 'swap-coins', 'live', 'level', 'casino'],   // 'level': coins from the reward track at a level-up (22 Dec)
      uncounted: ['godmode']   // playtest top-ups stay out of the totals
    },
    /* Phase 1: the player level (js/app/level*.js). Gandalf, 8 Dec: playing earns by far the most XP, because trading
       already pays well in coins. One Vs bot win is worth twice a whole day of trading. */
    level: {
      curve: { base: 60, power: 0.9 },    // XP from a level to the next = base × level ^ power, to the nearest 10; no top level. 22 Dec base 50; 27 Dec base 60 (+20%, Gandalf: every level 20% heavier)
      xp: {
        botWin: 100, botLoss: 40, botDraw: 40, botGamesPerDay: Infinity,  // Vs bot: no daily cap (Gandalf, 23 Dec)
        streakWins: 3, streakBonus: 50,                             // Vs bot: extra on every 3rd win in a row
        autoWin: 60, autoLoss: 25, autoDraw: 25,                    // Auto battle: only its paid fights
        liveWin: 250, liveLoss: 100, liveDraw: 100,                 // a friend match: only the paid ones (live-pay.js)
        sellPer: 500, sellMax: 10, sellHeldMs: 24 * 3600e3,         // a slab to the shop: yours, or held 24 h
        deal: 5, trade: 5, tradeDayMax: Infinity,                    // selling, deals and trade offers: no daily cap (Gandalf, 23 Dec)
        ruil: 50,
        booster: 2, freePack: 2, grade: 5, gradeTen: 15, firstCopy: 10, spin: 5,
        boosterDayMax: Infinity,                                     // boosters: no daily cap (Gandalf, 23 Dec)
        sinkPer: 1000                                               // every coin sink: 1 XP per 1000 coins spent
      },
      /* What play from before the level existed is counted at: the numbers it launched with, so a friend who opens the
         game later does not jump past the ones who were there on the first evening. */
      before: { botWin: 30, botLoss: 10, botDraw: 10, autoWin: 15, autoLoss: 5, autoDraw: 5, booster: 5, grade: 10, gradeTen: 25 },
      packEvery: 1, pack: 'obby-crew',    // a free booster at every level-up (Gandalf, 8 Dec)
      trackPack: 'duure',                 // the Duure packs of the reward track (js/app/level-track-config.js)
      badgeEvery: 10,                     // a new badge look every 10 levels
      oldPlayers: 0.5,                    // XP for what you did before the level existed, at half value
      /* Your title: the play style picks the set, your level the name in it, [from level, name]. Gandalf picked the names, 26 Dec 2026, spread over the 75 levels of the reward track.
         A chosen title goes to friends as its place in these lists (level-rules.js titleList): a new name in the middle shifts the ones after it until a player opens the game again.
         both = neither side above bothMax percent. */
      bothMax: 60,
      titles: {
        collector: [[1, 'De Snuffelaar'], [5, 'De Spaarder'], [10, 'De Mapjesvuller'], [15, 'De Pakjesscheurder'], [20, 'De Kaartenjager'],
          [25, 'De Schatgraver'], [30, 'Super Verzamelaar'], [35, 'De Hoarder'], [40, 'De Kaartenjunk'], [45, 'De Zolder Is Vol'],
          [50, 'De Slabbaron'], [60, 'De Vitrinekoning'], [70, 'De Levende Vitrine'], [75, 'Huis Vol Karton']],
        duelist: [[1, 'De Uitdager'], [5, 'De Druktemaker'], [10, 'De Heethoofd'], [15, 'De Vechter'], [20, 'De Straatvechter'],
          [25, 'De Beuker'], [30, 'De Bottensloper'], [35, 'De Taksert'], [40, 'De Sloper'], [45, 'De Kampioen'],
          [50, 'De Onverslaanbare'], [60, 'De Eindbaas'], [70, 'De Levende Legende'], [75, 'De Obby God']],
        both: [[1, 'De Twijfelaar'], [15, 'De Allrounder'], [30, 'De Alleskunner'], [45, 'De Duizendpoot'], [60, 'De Grootmeester'], [75, 'Geen Leven Meer']]
      },
      unlocks: { studioCase: 5, vitrine6: 20, vitrine16: 69, playmats: 5 },   // signing needs no level (Gandalf, 8 Dec); playmats from 5 (Gandalf, 22 Dec)
      announce: { playmats: 'Unlocked: playmats in the Shop' }   // what the level-up screen says per unlock: add a line only once that screen exists
    },

    /* ---------- Phase 2: Slab Studio (js/app/studio.js) ----------
       Paid per slab. Every change costs the price again, also back to Clear. The first option is the free default.
       Design, 8 Dec: only the case changes colour (the label is never altered); a Wavey 10 can be recased too (Gandalf, 8 Dec).
       risk: every swap has this chance the card gets damaged and loses `step` of a grade (js/app/studio.js). */
    studio: {
      /* prices: a case with its own price; the rest cost `price`. Spiegelgoud (id gold) = 4x, looks only (Gandalf, 20 Dec). */
      case: { price: 500, prices: { gold: 2000 }, level: 5, risk: { chance: 0.05, step: 0.5 }, options: ['clear', 'frost', 'midnight', 'red', 'gold'],
        names: { clear: 'Clear', frost: 'Frost White', midnight: 'Midnight Black', red: 'Obby Red', gold: 'Spiegelgoud' } }
    },

    /* ---------- Play sleeves (js/app/sleeves.js; Gandalf, 31 Dec 2026) ----------
       A sleeve takes every hit of a battle, so the card in it never wears. `lasts` = battles that card is played in, before the
       sleeve is worn out. A pack is 100 sleeves for 10.000 (Gandalf). Colour and design are free to change. */
    playSleeves: { count: 100, price: 10000, lasts: 50, maxPacks: 9, ownColour: false },

    /* ---------- Phase 5: autographs (js/app/signing.js) ----------
       Gandalf, 8 Dec: only at the Weekend Trader. `prices` is what writing your own name on a slab costs, per pen (Gandalf, 8 Dec: you choose); `perWeek` is for all players
       together; no level needed. `trader` is the autograph on the slab he gives for a trade, `player` a paid one.
       firestore.rules repeat the silver price and `perWeek` (the gold price is checked by the game only): change both (tests/proto-bench-v2/slab-sinks.test.ts checks). */
    sign: { prices: { silver: 100000, gold: 150000 }, perWeek: 5, trader: 'obby', player: 'player',
      fonts: ['pen', 'brush', 'quill', 'marker'], sizes: [50, 200] },   // sizes in percent
        // the hands you can write in (js/app/sign-layout.js); a saved slab names one,

    /* ---------- Phase 4: Weekend Trader (js/app/ruil.js) ----------
       Every weekend, Amsterdam: from `day` at openHour until Sunday 23:59 (Gandalf, 20 Dec: "the entire weekend"; before, one random evening). Gandalf, 8 Dec: one request a visit; the prize is one random card
       (the same for everyone), always a Wavey graded 10 with the ObbyHouse autograph. He keeps what you hand in and puts it
       on the Market `holdDays` later. firestore.rules repeat the day (Friday 18:00 to Monday 00:00), the hold and the most slabs (5). */
    ruil: {
      day: 4,           // the day he comes, 0 = Monday: Friday
      openHour: 18.5,   // 18:30 is what players are told (Gandalf, 9 Dec); he is a bit later (ruil.js lateBy). The rules open at 18:00 on purpose: the game is the stricter one.
      perVisit: 1,           // requests a visit (at most 3), each with its own prize
      holdDays: 7,           // how long the slabs he took stay off the Market
      prizes: null,          // card ids that can be the prize; null = every card except The Protector and 1337 (noPrize in data/deck.json; Gandalf, 31 Dec: only from boosters and boxes)
      /* One of these is asked, picked by the week. minValue = what the slabs must sell for together.
         friend: slabs of one friend's Mosjes · type: Mosjes of one type · finish: any card. */
      requests: [
        { kind: 'value', count: 5, minValue: 150000 }   // 9 Dec (Gandalf): slabs worth 150.000 together (1 to 5 of them, any card): his signed slab is worth that
      ]
    },

    /* ---------- Phase 3 (Trofeeënkast + Vitrine), phase 6 (Sleeves + Playmats), phase 8 (Profile pictures), rent ----------
       Item ids and names are placeholders until the designs are signed off. firestore.rules lists the same ids and the
       numbered prices: tests/proto-bench-v2/flex-rules-sync.test.ts fails when they differ. */
    flex: {
      rent: { days: 7, warnHours: 24, goneKept: 10 },
      caseMove: 5000,   // the last 3 slabs from the right to below, or back (Gandalf, 26 Dec 2026: "switch later for a small fee")
      /* price = bought once, kept forever. rent = coins per 7 days. needs = another item you must have first. */
      items: {
        'vitrine-6': vitrine(6, { price: 25000, minLevel: 20 }),
        'vitrine-9': vitrine(9, { price: 100000, needs: 'vitrine-6' }),
        'vitrine-12': vitrine(12, { price: 250000, needs: 'vitrine-9' }),   // bought once since 26 Dec 2026 (Gandalf), was 40.000 a week
        'vitrine-16': vitrine(16, { price: 500000, minLevel: 69, needs: 'vitrine-12' }),   // 4 × 4: the row or the column you don't have yet (Gandalf, 26 Dec 2026)

        'sleeve-obby': sleeve('Obby', { price: 3000 }),
        'sleeve-middernacht': sleeve('Middernacht', { price: 6000 }),
        'sleeve-rook': sleeve('Rook', { price: 10000 }),
        'sleeve-eclipse': sleeve('Eclipse', { price: 15000 }),
        'sleeve-confetti': sleeve('Confetti', { rent: 25000 }),

        'mat-arcade': mat('Arcade', { price: 20000 }),
        'mat-bank': mat('Bank Chilling', { price: 20000 }),
        'mat-woonkamer': mat('#Woonkamer', { price: 30000 }),

        /* The playmats you get with your level. The number is only what Looks shows; level-track-config.js gives them.
           Change both (looks-levels.test.ts checks). */
        'mat-daken': reward('De Daken', 15),
        'mat-zandvoort': reward('Circuit Zandvoort', 19),
        'mat-punto-banco': reward('Punto Banco', 21),
        'mat-natuur': reward('Zo is Natuur', 23),
        'mat-keuken': reward('Ronnie’s Kitchen', 27),
        'mat-youri': reward('Youri’s Woonkamer', 29),
        'mat-gym': reward('Gym', 31),
        'mat-cockpit': reward('De Cockpit', 35),
        'mat-silverstone': reward('Silverstone', 37),
        'mat-roots': reward('Orange Roots', 41),
        'mat-glowing-sea': reward('Glowing Sea', 43),
        'mat-burning-sky': reward('Burning Sky', 45),
        'mat-crystals': reward('Crystals', 49),
        'mat-snow-valley': reward('Snow Valley', 51),
        'mat-star-valley': reward('Star Valley', 53),
        'mat-fire-swirl': reward('Fire Swirl', 57),
        'mat-red-tree': reward('Red Tree', 59),
        'mat-manta-sea': reward('Manta Sea', 61),
        'mat-lightning': reward('Lightning', 65),
        'mat-red-skyline': reward('Red Skyline', 67),
        'mat-night-wave': reward('Night Wave', 69),
        'mat-dragon-waves': reward('Dragon in Waves', 73),
        'mat-leaf-dragon': reward('Red Leaf Dragon', 75),
        'mat-overgrown-city': reward('Overgrown City', 50),
        /* Gandalf, 26 Dec: the Water, Fire and space looks of the display case ideas, as playmats near the end of the track. */
        'mat-nebula': reward('Nebula', 56),
        'mat-milky-way': reward('Milky Way', 63),
        'mat-galaxy': reward('Galaxy', 71),
        'mat-water': reward('Water', 72),
        'mat-fire': reward('Fire', 74),

        /* Gandalf, 26 Dec: the display case in other looks. The coolest ones (Carbon, nature, Museum, space) at the end of the 75 levels. */
        'case-table': caseLook('Card table', 12),
        'case-club': caseLook('Gentlemen’s club', 28),
        'case-jeweller': caseLook('Jeweller', 42),
        'case-champion': caseLook('Champion', 54),
        'case-museum': caseLook('Museum', 62),
        'case-carbon': caseLook('Carbon', 64),
        'case-grass': caseLook('Grass', 66),
        'case-land': caseLook('Land', 68),
        'case-air': caseLook('Air', 70),
        'case-water': caseLook('Water', 72),
        'case-fire': caseLook('Fire', 74),
        'case-space': caseLook('Deep space', 75),

        'pic-desert': pic('Desert', { price: 50000 }),
        'pic-jungle': pic('Jungle', { price: 50000 }),
        'pic-water': pic('Water', { price: 50000 }),
        'pic-cave': pic('Cave', { price: 50000 }),
        'pic-fire': pic('Fire', { price: 50000 }),
        'pic-lava': pic('Lava', { price: 50000 }),
        'pic-snow': pic('Snow', { price: 50000 }),
        'pic-swirl': pic('Swirl', { price: 50000 }),
        'pic-burst': pic('Burst', { price: 50000 }),
        'pic-stormey': pic('Stormey', { price: 50000 }),
        'pic-chagrijn': pic('Chagrijn', { price: 50000 }),   // grumpy tabby cats (Gandalf, 19 Dec)
        'pic-bliksem': pic('Bliksem', { price: 50000 }),
        /* Gandalf, 26 Dec: Bowie, and Vianna poes (Cless's cat). */
        'pic-bowie-scar': pic('Bowie, battle scar', { price: 50000 }),
        'pic-bowie-torn-ear': pic('Bowie, torn ear', { price: 50000 }),
        'pic-bowie-meow': pic('Bowie, meow', { price: 50000 }),
        'pic-bowie-high-five': pic('Bowie, high five', { price: 50000 }),
        'pic-bowie-sofa': pic('Bowie, sofa', { price: 50000 }),
        'pic-vianna': pic('Vianna poes', { price: 50000 }),
        'pic-vianna-close': pic('Vianna poes, close', { price: 50000 }),
        /* Gandalf, 26 Dec: Ming's Daggoe, and the cockatoos of Jisca and Alyssa. */
        'pic-daggoe': pic('Daggoe', { price: 50000 }),
        'pic-daggoe-wind': pic('Daggoe, in the wind', { price: 50000 }),
        'pic-daggoe-happy': pic('Daggoe, happy', { price: 50000 }),
        'pic-daggoe-tongue': pic('Daggoe, tongue out', { price: 50000 }),
        'pic-kaketoe': pic('Kaketoe', { price: 50000 }),
        'pic-kaketoes': pic('Kaketoes, cuddle', { price: 50000 }),
        'pic-kaketoe-loud': pic('Kaketoe, loud', { price: 50000 }),
        'pic-kaketoes-loud': pic('Kaketoes, loud', { price: 50000 }),

        /* Gandalf, 8 Dec: the weekly foils are frames around your own picture, not pictures of their own. */
        'frame-holo': frame('Holo', 'holo'),
        'frame-confetti': frame('Confetti', 'confetti'),
        'frame-wavey': frame('Wavey', 'wavey'),
        /* Gandalf, 24 Dec: "add all of them!" (css/frames.css). */
        'frame-lightning': frame('Lightning', 'lightning'),
        'frame-smoke': frame('Smoke', 'smoke'),
        'frame-gold': frame('Liquid gold', 'gold'),
        'frame-frost': frame('Frost', 'frost'),
        'frame-glitch': frame('Glitch', 'glitch'),
        'frame-orbit': frame('Orbit', 'orbit'),
        /* Gandalf, 26 Dec: three small polygon birds (js/app/birds.js). */
        'frame-birds': frame('Birds', 'birds'),
        /* Gandalf, 30 Dec: burning stone with embers, given with the Fire case (js/app/fire.js). Not for rent. */
        'frame-fire': { kind: 'frame', name: 'Fire frame', look: 'fire', minLevel: 74, reward: true }
      },
      /* Bought before the playmat went to the level track (Gandalf, 22 Dec): whoever bought it gets the coins back once they reach
         the level. Only a bought one: a playmat given with your level (grant) has no refund. flex-shop.js refund(). */
      refunds: { 'mat-gym': { level: 17, coins: 10000 } },
      /* "Uitgelicht": these can only be got in their own week, one per week, going round (Monday 00:00 Amsterdam). */
      featured: ['sleeve-eclipse', 'mat-woonkamer'],
      /* The ledger reason of a bought item; a rent payment is always sink:rent. */
      reasons: { vitrine: 'sink:vitrine', sleeve: 'sink:sleeve', mat: 'sink:playmat', pic: 'sink:picture', frame: 'sink:picture' },

      trophies: {
        price: [1000, 10000, 100000, 250000],   // Brons, Zilver, Goud, Platina (set trophies, Gandalf 20 Dec, and the casino ones, 29 Dec)
        at: { packs: [100, 1000, 10000], wins: [50, 500, 5000], graded: [25, 250, 2500], tycoon: [100000, 1000000, 10000000],
          'casino-won': [100000, 1000000, 10000000, 100000000], 'casino-lost': [100000, 1000000, 10000000, 100000000] },
        /* One set trophy per friend (the friend tags of src/data/mosjes.js: Tuk is Michelle, DJ 80/20 is Gandoe).
           A test fails when a Mosje card is in no set. */
        friends: {
          aad: ['aad-master-key'],
          alyssa: ['alyssa-bulldozer', 'alyssa-fissa-fissa'],
          binti: ['binti-sharp-tongue'],
          chris: ['chris-beatmaker', 'chris-widestance'],
          cless: ['cless-grinder', 'azn-cless-wild-card', 'cless-teacher'],
          coert: ['coert-tech-savant', 'fps-coert', 'flightsim-coert', 'coert-kasteluck'],
          gandoe: ['gandoe-cloude-wizard', 'gandoe-destroyer', 'dj-8020'],
          jeffrey: ['jeffrey-strongman', 'jeffrey-silent-gambler', 'jeffrey-maple'],
          jisca: ['jisca-maestro'],
          michelle: ['michelle-iron-tuk', 'tuk-healing-spirit'],
          ming: ['ming-natural'],
          ronald: ['ronald-dr-phill-osoof', 'ronald-master-chef'],
          west: ['martin-precision-driver', 'martin-senor-west', 'parkour-west', 'fps-west'],   // Martin is West: one set (18 Dec)
          youri: ['youri-speedrunner']
        },
        /* Ledger reasons that count (js/app/trophy-count.js; the ledger's own list is MosjesSinks.ledger.reasons).
           'sell' is the shop; 'friend-sell' does not count (Gandalf, 8 Dec). An Express grading is paid as 'express'. */
        saleReasons: ['sell'],
        gradeReasons: ['grading', 'express']
      },

      /* Numbered in order of buying, one per player (js/app/numbered.js). */
      mos: { key: 'gouden-mos', price: 1000000, max: 100000, reason: 'sink:trophy' },
      /* Limited picture drops: { id: 'pic-…', name, price, max, from (ms), until (ms) }. None until there is art. */
      drops: []
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
