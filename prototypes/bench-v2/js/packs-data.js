/* Generated from data/packs.json — edit that file, then run: node tools/make-packs-js.cjs */
globalThis.MOSJES_PACKS = {
  "status": "Decided by Gandalf 29 Nov 2026 (Store + Pack opening chat), changed 30 Nov: a card's finish (Normal, Holo, Confetti) is per copy, not a rarity. A slot's \"holo\" and \"confetti\" = % chance its card comes out in that finish; only the last card of a pack can (BUILD-DECISIONS.md): Holo 1 in 4 boosters (25%, was 20% until 15 Dec), Confetti 1 in 100 packs, Wavey 3 in 1000 (waveyPct; was 2 until 15 Dec). 7 Dec: every card can sit in any slot and comes in every version (Common = the plain copy, Holo, Confetti, Wavey); which card you pull depends only on its strength (weights: tools/make-card-values.cjs). dubbelPct = Dubbel zien (digital only, Gandalf 7 Dec): rolled once per pack in the shiny slot; on a hit that slot becomes a random substance card with art. Never shown to players. 14 Dec: \"mosjesPerPack\" = the Mosjes a pack holds on average; the Shop lifts the Mosje weights of that pack to get there. 15 Dec: \"box\" = a booster box: that many packs of this booster for one price, cheaper than loose packs (Gandalf, 15 Dec: something to save up for; the Shop works out \"save\" itself), plus 1 free card of this booster in the \"gift\" finish (or, \"waveyPct\" % of the time, Wavey; never told to players), on top of the box, apart from the packs. \"rarity\" below is only the price group (grading fee, deals, base price), never a label a player sees. Edit here, then run: node tools/make-packs-js.cjs",
  "startCoins": 500,
  "waveyPct": 0.3,
  "dubbelPct": 0.1,
  "foilOnly": {
    "note": "Cards marked foilOnly in deck.json (Gandalf, 7 Dec): never a plain copy. A pack's shiny slot holds each version of each of them 1 time in oneIn; no other slot, deal, trade or deck gives one.",
    "oneIn": { "holo": 25000, "woozy": 100000, "grinna": 100000, "confetti": 100000, "wavey": 1000000, "dubbel": 1000000, "coderegen": 1000000 },
    "own": { "lichten-aan": { "holo": 25000, "woozy": 100000, "grinna": 100000, "confetti": 100000, "wavey": 1000000, "dubbel": 1000000 } }
  },
  "booster": {
    "note": "Eclipse booster (Gandalf 29 Nov 2026). Placeholders: pack size, set name and price-on-the-pack. cards must match the slots of the obby-crew pack (checked by make-packs-js).",
    "cards": 5, "set": "Set 1", "showPrice": false,
    "hintGlow": { "holo": "holo", "confetti": "rainbow", "wavey": "wavey", "dubbel": "dubbel", "woozy": "woozy", "grinna": "grinna", "coderegen": "coderegen" },
    "hintGlowNote": "The shake before a flip is only for shiny copies: Holo, Confetti, Wavey, Dubbel zien (Gandalf, 7 Dec). Face-down cards never glow (6 Dec: it ruins the surprise)"
  },
  "rarities": [
    { "id": "common",   "name": "Common",    "symbol": "●", "rank": 1 },
    { "id": "uncommon", "name": "Uncommon",  "symbol": "◆", "rank": 2 },
    { "id": "rare",     "name": "Rare",      "symbol": "★", "rank": 3 }
  ],
  "rarity": {
    "energy-physical": "common", "energy-digital": "common", "energy-creative": "common",
    "kannetje-melk": "common", "kleine-taks": "common", "rebouleh": "common", "kan-het": "common", "larry-zegeltje": "common", "stripje-bennies": "common", "tikker": "common", "grammetje-pieter": "common", "sleutelpuntje": "common", "blikje-monsteros": "common", "broodje-doner": "common", "chefs-special": "common", "afblijven": "common", "dubbele-dosis": "uncommon", "warm-kannetje-melk": "rare", "dikke-taks": "rare",
    "ronald-kip": "uncommon", "varkenspootjes": "uncommon",
    "te-hard-gaan": "uncommon", "bowie-stormey": "uncommon", "protector": "uncommon", "ff-haaltje-nemen": "uncommon",
    "gym": "uncommon", "arcade": "uncommon", "bank-chilling": "uncommon",
    "gandoe-cloude-wizard": "rare", "coert-tech-savant": "rare", "binti-sharp-tongue": "rare", "youri-speedrunner": "rare",
    "jeffrey-strongman": "rare", "michelle-iron-tuk": "rare", "alyssa-bulldozer": "rare", "ronald-dr-phill-osoof": "rare",
    "protein-shake": "common", "texas-pizza": "common", "laat-me-chillen": "common", "stookerino": "common", "shhh-popo": "common", "tempiecie": "common", "hawaiishirt": "common", "bong-hit-demolition": "common", "slecht-gezet": "common", "aansteker": "common", "je-weet-niet": "common",
    "coerts-bong": "uncommon", "fles-fireman": "uncommon", "mouse": "uncommon", "keyboard": "uncommon", "yoke-pedals": "uncommon", "firewall": "uncommon", "boxing-gloves": "uncommon", "malibu-cola": "uncommon", "pot-of-weed": "uncommon", "super-saiyan-mos": "uncommon", "harde-didde": "uncommon", "jantje-jantje": "uncommon", "koksmes": "uncommon", "dumbbells": "uncommon", "viannapoes": "uncommon", "katten-vogels": "uncommon", "mings-daggoe": "uncommon", "tony": "uncommon", "de-belt": "uncommon", "jensen": "uncommon", "bodyguard": "uncommon", "nog-niet-klaar": "uncommon", "jammertje-gepakt": "uncommon", "woonkamer": "uncommon", "het-podium": "uncommon", "de-box": "uncommon", "eendjes-voeren": "uncommon", "ronnies-kitchen": "uncommon", "dooie-boel": "uncommon", "zo-is-natuur": "uncommon",
    "ronald-master-chef": "rare", "aad-master-key": "rare", "chris-widestance": "rare", "parkour-west": "rare", "gandoe-destroyer": "rare", "fps-coert": "rare", "martin-precision-driver": "rare", "flightsim-coert": "rare", "jeffrey-silent-gambler": "rare", "ming-natural": "rare", "tuk-healing-spirit": "rare", "dj-8020": "rare", "jeffrey-maple": "rare", "cless-grinder": "rare", "chris-beatmaker": "rare",
    "alyssa-fissa-fissa": "rare", "azn-cless-wild-card": "rare", "cless-teacher": "rare", "coert-kasteluck": "rare", "martin-senor-west": "rare", "fps-west": "rare", "jisca-maestro": "rare", "draaitafels": "uncommon", "magicprompt": "common", "shadowboxen": "uncommon", "knijpkat": "uncommon", "thuiszorg": "uncommon", "turblow": "uncommon", "terras-aad": "uncommon", "rugbybal": "uncommon", "rugby-training": "uncommon", "roast-boekje": "uncommon", "perfect-stepchart": "uncommon", "dancepad": "uncommon", "late-night-clicks": "uncommon", "night-vision": "common", "de-cockpit": "uncommon", "jeffreys-plates": "uncommon", "punto-banco": "uncommon", "lucky-coin": "common", "autoclicker": "uncommon", "silverstone": "uncommon", "zwoele-ming-power": "common", "obby-keuken": "uncommon", "grip-schoenen": "uncommon", "de-daken": "uncommon", "racestuur": "uncommon", "track-highscore": "common", "circuit-zandvoort": "uncommon", "youris-beta": "uncommon", "youris-woonkamer": "uncommon", "perron": "uncommon", "chestpress": "uncommon", "glute-day": "uncommon", "headset": "uncommon", "sniper": "uncommon", "glock-18c": "uncommon", "as-val": "uncommon", "ginyu-scam": "rare", "instant-dining": "uncommon", "hospitality-awards": "uncommon", "elites": "uncommon", "lichten-aan": "uncommon", "red-rebel": "uncommon", "hart-van-goud": "uncommon", "airdrop": "uncommon", "perfect-shot": "uncommon", "tarkovia": "uncommon", "tarkovia-woods": "uncommon", "tarkovia-icebreaker": "uncommon", "tarkovia-labs": "uncommon", "kanji-flashcards": "common", "homeschool": "uncommon", "tezloezoe": "uncommon", "toploader": "uncommon", "pre-order-market": "uncommon", "boosterpackkie": "common", "senor-wests-sombrero": "uncommon", "those-eyelashes-tho": "uncommon", "gekke-vogels": "uncommon", "a-mili": "common", "dikke-jonko": "common", "affoe": "common", "straffoe": "common", "frenssen": "uncommon", "blensen": "uncommon", "bijna-welloe": "common", "dubbele-temminks": "rare", "gevalletje-klakkeloos": "uncommon", "obby-1": "uncommon", "obby-2": "uncommon", "minimap": "common", "blaze-grenade": "uncommon"
  },
  "packs": [
    {
      "id": "obby-crew", "name": "Eclipse Booster", "price": 300, "look": "eclipse", "face": "ECLIPSE",
      "mosjesPerPack": 0.5,
      "bundle": { "count": 5, "price": 1250 },
      "box": { "count": 50, "price": 10000, "gift": "confetti", "waveyPct": 10 },
      "art": "assets/mosje-art/Gandoe The Unpredictable Wizard.jpeg", "artPos": "50% 22%",
      "slots": [
        {}, {}, {},
        {},
        { "holo": 25, "confetti": 1 }
      ],
      "cards": ["dj-8020", "draaitafels", "gandoe-cloude-wizard", "keyboard", "magicprompt", "gandoe-destroyer", "boxing-gloves", "de-box", "de-belt", "shadowboxen", "michelle-iron-tuk", "bowie-stormey", "knijpkat", "tuk-healing-spirit", "eendjes-voeren", "thuiszorg", "hart-van-goud", "aad-master-key", "turblow", "terras-aad", "alyssa-bulldozer", "katten-vogels", "rugbybal", "rugby-training", "binti-sharp-tongue", "varkenspootjes", "tony", "roast-boekje", "jeffrey-strongman", "dumbbells", "gym", "jeffreys-plates", "jeffrey-silent-gambler", "lucky-coin", "punto-banco", "jeffrey-maple", "autoclicker", "ming-natural", "mings-daggoe", "instant-dining", "hospitality-awards", "zwoele-ming-power", "ronald-dr-phill-osoof", "fles-fireman", "obby-keuken", "ronald-master-chef", "koksmes", "chefs-special", "ronald-kip", "ronnies-kitchen", "alyssa-fissa-fissa", "energy-physical", "energy-digital", "energy-creative", "kannetje-melk", "dikke-jonko", "protein-shake", "laat-me-chillen", "malibu-cola", "broodje-doner", "warm-kannetje-melk", "rebouleh", "kan-het", "bong-hit-demolition", "larry-zegeltje", "pot-of-weed", "stripje-bennies", "tikker", "grammetje-pieter", "sleutelpuntje", "a-mili", "affoe", "straffoe", "ff-haaltje-nemen", "bank-chilling", "dooie-boel", "zo-is-natuur", "perron", "obby-1", "obby-2", "dubbele-dosis", "aansteker", "bodyguard", "stookerino", "ginyu-scam"]
    },
    {
      "id": "frosty", "name": "Frosty Booster", "price": 300, "look": "frost", "face": "FROSTY",
      "mosjesPerPack": 0.5,
      "bundle": { "count": 5, "price": 1250 },
      "box": { "count": 50, "price": 10000, "gift": "confetti", "waveyPct": 10 },
      "slots": [
        {}, {}, {},
        {},
        { "holo": 25, "confetti": 1 }
      ],
      "cards": ["chris-beatmaker", "perfect-stepchart", "chris-widestance", "dancepad", "cless-grinder", "late-night-clicks", "coert-tech-savant", "hawaiishirt", "coerts-bong", "texas-pizza", "fps-coert", "mouse", "night-vision", "flightsim-coert", "yoke-pedals", "firewall", "de-cockpit", "parkour-west", "grip-schoenen", "de-daken", "martin-precision-driver", "racestuur", "track-highscore", "circuit-zandvoort", "youri-speedrunner", "blikje-monsteros", "youris-beta", "youris-woonkamer", "azn-cless-wild-card", "viannapoes", "chestpress", "glute-day", "cless-teacher", "kanji-flashcards", "homeschool", "coert-kasteluck", "tezloezoe", "toploader", "pre-order-market", "boosterpackkie", "martin-senor-west", "senor-wests-sombrero", "those-eyelashes-tho", "fps-west", "headset", "sniper", "glock-18c", "as-val", "red-rebel", "airdrop", "perfect-shot", "tarkovia", "tarkovia-woods", "tarkovia-icebreaker", "tarkovia-labs", "minimap", "blaze-grenade", "jisca-maestro", "het-podium", "gekke-vogels", "energy-physical", "energy-digital", "energy-creative", "te-hard-gaan", "kleine-taks", "super-saiyan-mos", "harde-didde", "shhh-popo", "tempiecie", "jantje-jantje", "slecht-gezet", "dikke-taks", "afblijven", "jensen", "nog-niet-klaar", "je-weet-niet", "jammertje-gepakt", "frenssen", "blensen", "bijna-welloe", "dubbele-temminks", "gevalletje-klakkeloos", "arcade", "woonkamer", "silverstone"]
    },
    {
      "id": "duure", "name": "Duure Booster", "price": 500, "shop": false, "look": "gold", "face": "DUURE", "bestOf": 2, "perk": "2× CHANCE OF A 10",
      "shinyMosjePct": 50, "shinyMosjeTenPct": 50,
      "note": "Not on the Shop shelf since 30 Dec (\"shop\": false; Gandalf: the Alt Art Booster replaces it, packs rotate). Take that word away to bring it back. The daily claim, the wheel, level rewards and gifts still give it. Every card (no cards list). Each card's hidden grade is rolled twice, the higher counts (Gandalf, 9 Dec). 15 Dec (Gandalf: \"half are Mosjes\"): when the last card is a Holo, Confetti or Wavey, it is a Mosje shinyMosjePct % of the time, and that Mosje is a 10 at least shinyMosjeTenPct % of the time. Not for Fuzzy or foil-only cards.",
      "slots": [
        {}, {}, {},
        {},
        { "holo": 25, "confetti": 1 }
      ]
    },
    {
      "id": "alt-art",
      "name": "Alt Art Booster",
      "price": 500,
      "look": "alt",
      "face": "ALT ART",
      "perk": "1 ALT ART IN EVERY PACK",
      "mosjesPerPack": 0.4,
      "extraAltPct": 10,
      "note": "29 Dec 2026 (Gandalf): 4 normal cards (any card) + 1 Alt Art, always the last card. An \"alt\" slot holds an Alt Art (data/deck.json alts). extraAltPct = the chance that one of the 4 is a second Alt Art, always a foil. woozy / grinna = % chance of those two foils, which only Alt Arts have. The price, the odds and that chance are proposals.",
      "slots": [{}, {}, {}, {}, { "alt": true, "holo": 25, "woozy": 2, "grinna": 2, "confetti": 1 }]
    },
    {
      "id": "free-weekly", "name": "Free Daily Pack", "blurb": "A small free pack, a new one every day", "price": 0, "free": "weekly", "gives": "duure",
      "note": "25 Dec (Gandalf): the daily claim gives 1 of the \"gives\" pack (Duure). The 3-card pack below is only still here for players who have an unopened one.",
      "art": "assets/mosje-art/Jeffrey-The-Strongman.JPG", "artPos": "50% 22%",
      "slots": [
        {}, {},
        { "holo": 5, "confetti": 1 }
      ]
    }
  ]
};
/* Alt Arts: the price group of their card. */
Object.assign(globalThis.MOSJES_PACKS.rarity, {"shadowboxen-alt":"uncommon","varkenspootjes-alt":"uncommon","ronnies-kitchen-alt":"uncommon","tikker-alt":"common","ff-haaltje-nemen-alt":"uncommon","dikke-jonko-alt":"common","affoe-alt":"common","straffoe-alt":"common","de-belt-alt":"uncommon","boxing-gloves-alt":"uncommon","de-box-alt":"uncommon","grip-schoenen-alt":"uncommon","gandoe-destroyer-alt":"rare","michelle-iron-tuk-alt":"rare","rugbybal-alt":"uncommon","fps-coert-alt":"rare","night-vision-alt":"common","minimap-alt":"common","ming-natural-alt":"rare","ronald-dr-phill-osoof-alt":"rare","fps-west-alt":"rare","het-podium-alt":"uncommon","eendjes-voeren-alt":"uncommon","energy-physical-alt":"common","energy-digital-alt":"common","energy-creative-alt":"common"});
