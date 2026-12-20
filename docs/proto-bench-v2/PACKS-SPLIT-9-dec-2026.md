# Bench v2: three booster packs (Gandalf, 9 Dec 2026)

Pack face mockups: design canvas "MOSJES booster packs: Eclipse, Frost, Gold" (https://claude.ai/artifact/5rTn2pqqxHGV4aLKbFJK4r): the big name on the face is the pack name (ECLIPSE, FROSTY, DUURE) with "BOOSTER PACK" under it; no flavour line and no "5 CARDS · SET 1".

**For Claude Code.** Build this after the sets plan (`SETS-PLAN-9-dec-2026.md`, branch `card/sets-9-dec`), because it uses
the new cards. Today there is one booster (`obby-crew`) that holds every card. Make it three packs. Do not go live
until Gandalf says so.

## The three packs
| Pack | Look | Price | Holds |
|---|---|---|---|
| **Eclipse Booster** (black) | the current Eclipse pack: black, dark grey, Obby red | 300 coins since 15 Dec (was 100), 5 cards | the Black list below |
| **Frosty Booster** (white) | the same pack layout in white / silver / grey / frost | 300 coins since 15 Dec (was 100), 5 cards | the Frost list below |
| **Duure Booster** (gold) | the same pack layout in gold | **500 coins**, 5 cards | every card of both lists |

- **Black and Frost are even (about 75 cards each), split by friend** (Gandalf chose this): every friend's Mosje sets stay
  whole in one pack, so a set is never split between packs, and both packs hold Mosjes of all three types (each pack
  can make a deck).
- **Gold:** every card's hidden grade is rolled **twice and the higher one counts** ("best of 2"). That is about double
  the chance of a 10 and fewer low grades. Finishes (Holo, Confetti, Wavey, Dubbel zien) and the shiny slot work as in
  the normal pack. Gold is a coin sink (see `docs/coin-sinks/`). Since 15 Dec half of its shiny cards are Mosjes, and half of
  those are a 10: `PACK-ECONOMY-15-dec-2026.md`.
- **The 3 Basic Energy** (Physical, Digital, Creative Energy) are in Black and Frost (and Gold), so each pack can make a deck.
- **The Protector** (foil only) keeps its current rule: only in a pack's shiny slot, in every pack.
- **Free Daily Pack:** draws from all cards, as now.
- **Remove the "5 CARDS · SET 1" text** from the booster pack face (all packs). The `booster.cards` / `booster.set`
  placeholders in `data/packs.json` then have no text on the pack.
- Pull weights, price groups and the shiny slot stay as they are; only the pool per pack changes.
- **Looks: approved by Gandalf (9 Dec)** on the canvas above. Same pack, same layers and rip; only the colours change:
  - Art layers (recoloured from `img/eclipse-art.svg` / `img/eclipse-top.svg`, already in the repo):
    Frosty `img/eclipse-art-frost.svg` + `img/eclipse-top-frost.svg`; Duure `img/eclipse-art-gold.svg` + `img/eclipse-top-gold.svg`.
    Eclipse keeps `img/eclipse-art.svg` + `img/eclipse-top.svg`. The crinkle layer is shared.
  - Big name on the face = the pack name: **ECLIPSE**, **FROSTY**, **DUURE** (was MOSJES), at 16cqw (was 17.5) so ECLIPSE fits.
    The line under it is **BOOSTER PACK** on all three. **Remove the flavour line** ("Voor de echte Mosjes") and the pill.
  - Text colours (css/eclipse.css, per pack class):
    Eclipse: as now. Frosty: tear rgba(40,62,86,.7), game rgba(34,52,74,.75), name #16263a with text-shadow 0 0 6cqw rgba(255,255,255,.9),
    kind #4f6f90. Duure: tear rgba(255,233,168,.75), game rgba(255,236,180,.85), name #ffe9a8 with text-shadow 0 0 6cqw rgba(245,179,1,.55), kind #e8c25a.
  - Pack names in the Store: Eclipse Booster, Frosty Booster, Duure Booster. The free daily pack keeps its own face.
- Store: three pack tiles; each pack's "Cards in this pack" list shows only its own cards.

## Black: Eclipse Booster (about 72 cards + 3 Basic Energy)
**Mosje sets (48):**
- Gandoe: DJ 80/20 · Draaitafels · Gandoe, The Cloude Wizard · Keyboard · MagicPrompt · Gandoe, The Destroyer · Boxing Gloves · De Box · De Belt · Shadowboxen
- Michelle: Michelle, Iron Tuk · Bowie & Stormey · Knijpkat · Tuk, The Healing Spirit · Eendjes Voeren · Thuiszorg
- Aad: Aad, The Master Key · Turblow · Terras Aad
- Ronald: Ronald, Dr. Phill-osoof · Ronald's Fles Fireman · Obby keuken · Ronald, The Master Chef · Koksmes · Chef's Special · Ronald Kip · Ronnie's Kitchen
- Jeffrey: Jeffrey, The Strongman · Dumbbells · Gym · Jeffrey's Plates · Jeffrey, The Silent Gambler · Lucky Cóin · Punto Banco · Jeffrey, The Maple · Autoclicker
- Binti: Binti, The Sharp Tongue · Varkenspootjes · Tony · Roast-boekje
- Ming: Ming, The Natural · Ming's Daggoe · Zwoele Ming Power
- Alyssa: Alyssa, The Bulldozer · Katten & Vogels · Rugbybal · Rugby Training · Alyssa, Fissa Fissa!

**Loose (24):**
- Substances (11): Redbouleh · Kan het?! · Bong Hit Demolition · Larry · Pot of Weed · Stripje Bennies · Tikker · Grammetje Pieter · Sleutelpuntje · Straffoe (Dobbeltje dropped 19 Dec)
- Special Energy (2): Kannetje Melk · Dikke Jonko
- Places (6): Bank Chilling · Zo is Natuur · Dooie Boel · Perron · Obby #1 · Obby #2
- Piecies (5): Protein Shake · Broodje Döner · Warm Kannetje Melk · Laat me chillen! · Malibu Cola

## Frost: Frosty Booster (about 74 cards + 3 Basic Energy)
**Mosje sets (47):**
- Coert: Coert, The Hawaiian Tech Savant · Hawaiishirt · Coert's Bong · Texas Pizza · FPS Coert · Mouse · Night Vision · Flightsim Coert · Yoke & Pedals · De Cockpit · Coert, KasteLuck · Tezloezoe · Toploader · Pre-order Market · Boosterpackkie
- Cless: Cless, The Grinder · Late Night clicks · AZN Cless, The Wild Card · ViannaPoes · ChestPress · Cless, The Teacher · Kanji Flashcards · Homeschool
- West: Parkour West · Grip-schoenen · De Daken · Martin, The Precision Driver · Racestuur · Track Highscore · Circuit Zandvoort · Martin, Señor West · Señor West's Sombrero · Those Eyelashes Tho... · FPS West · Minimap · Blaze Grenade
- Chris: Chris, The Beatmaker · Perfect stepchart · Chris, Widestance · Dancepad
- Youri: Youri, The Speedrunner · Blikje Monsteros · Youri's Beta · Youri's Woonkamer
- Jisca: Jisca, The Maestro · Het Podium · Gekke Vogels

**Loose (27):**
- Snelle (12, the whole counter chain stays together): Ff Haaltje Nemen · Jensen! · Frenssen! · Blensen! · Aansteker · Bodyguard · Nog Niet Klaar · Je Weet Niet · Jammertje Gepakt! · Bijna Welloe · Dubbele Temmings · Gevalletje Klakkeloos
- Places (3): Arcade · #Woonkamer · Silverstone (DDR arcade)
- Piecies (12): Te Hard Gaan · Kleine Taks · Super Saiyan Mos · Harde Didde · Stookerino · Shhh, popo komt! · TemPiecie · Jantje Jantje... · Slecht Gezet · Dikke Taks · Dubbele Dosis · Afblijven!

## Even again (Gandalf, 20 Dec 2026)
After Affoe (Doorroken) went into Eclipse and other cards into Frosty, the packs were 76 vs 78. **Ff Haaltje Nemen** (a
Substance Snelle) moved from Frosty to Eclipse, next to the other Substances: now **77 and 77**, 15 Mosjes each. Frosty
keeps the whole counter chain. A test keeps the two packs at most 1 card apart with the same number of Mosjes.

## Checks
- Every card is in exactly one of Black / Frost (except the 3 Basic Energy and The Protector), and Gold holds all.
  Add a test that fails when a new card is in no pack.
- A new card from now on: Gandalf picks its pack. A new Mosje set goes whole into one pack.

## Built (9 Dec 2026, branch `card/sets-9-dec`, not live)
`data/packs.json`: `obby-crew` is now the Eclipse Booster (id kept, so level-up, wheel and win rewards still give it), plus
`frosty` and `duure`. A pack with a `cards` list holds only those (+ the foil-only rule); no list = every card (Duure, free daily).
`bestOf: 2` on Duure (js/app/copies.js). `tools/make-packs-js.cjs` refuses a card that is in no list or in both.
Face: js/eclipse/face.js + css/eclipse.css; Store: three tiles, each with its own card list (js/app/store.js).
Picked: the Duure Booster has no 5-pack bundle (the doc names only 500 coins). A pack's Fuzzy (Dubbel zien) only swaps in a
substance card from its own pool. Test: tests/proto-bench-v2/packs-split.test.ts.

## Mosjes per pack (Gandalf, 14 Dec 2026)
With unchanged weights the split gave 49 Mosjes per 100 Eclipse packs and 46 per 100 Frosty packs (before: 50).
Gandalf chose 50 in both: `mosjesPerPack: 0.5` in `data/packs.json`, the Shop lifts that pack's Mosje weights to match
(`Store.mosjeBoost`). Duure and the free daily pack are unchanged.
