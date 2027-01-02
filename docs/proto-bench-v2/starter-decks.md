# MOSJES Bench v2: two starter decks

*Draft, 1 Dec 2026. Gandalf's brief: two opposing, easy-to-play decks with a variety of Mosjes; mixed types are fine where they fit the tactics; 2× of a Mosje is allowed; leave some Mosjes for boosters; Gandoe and Michelle in the same deck; no The Protector. Built only from the 71 cards in `card-list-for-design.md`. Not FINAL, not in `deck.json` yet.*

## Deck rules used
- **30 cards: 6 Mosjes, 13 Energy, 7 Piecies, 2 Snelle, 2 Places.** 6 Mosjes = about 1 in 6 openings without a Mosje (reshuffle rule in `RULES.md` §3); 3 Knock Outs win, and the Energy count was the real shortage.
- **2 types per deck** (4 + 2), so the Energy stays easy: two kinds of Basic Energy, nothing else to sort.
- **Up to 2× the same Mosje**, otherwise every friend once per deck, and no friend in both decks.
- Card limits from `RULES.md`: Kannetje Melk max 4, other Special Energy max 2, Jensen! max 2, Nog Niet Klaar max 1, max 1 Pet per Mosje.

## Why these two type mixes
Weakness (+20) follows Physical > Digital > Creative > Physical. Counted over all 36 Mosje pairs, **4 Physical + 2 Creative vs 4 Digital + 2 Creative is exactly even** (16 pairs each): Sterke Jongens gets +20 on Gamekamer's Digital Mosjes; Gamekamer gets +20 with its Digital Mosjes on Sterke Jongens' Creative ones and with its Creative Mosjes on the Physical ones.

| | Sterke Jongens | Gamekamer |
|---|---|---|
| Types | Physical 4 · Creative 2 | Digital 4 · Creative 2 |
| Plan | Big HP, tools and pets, hit hard, heal on the Bench | Speed up Energy, draw, Bench damage, tricks and dice luck |
| 2× copies | Alyssa, The Bulldozer | Coert, The Hawaiian Tech Savant |
| Friends | Alyssa, Michelle, Gandoe, Ronald, Ming | Coert, Cless, Jeffrey, Binti, Chris |
| Friend combos | Gandoe + Michelle (they box together): Bowie & Stormey and Dikke Jonko favour both | Coert + Binti: Tony favours both; Varkenspootjes for Binti |

## Sterke Jongens (Physical + Creative)
**Mosjes (6)**
- 2× Alyssa, The Bulldozer
- 1× Michelle, Iron Tuk
- 1× Gandoe, The Destroyer
- 1× Ronald, Dr. Phill-osoof (Creative)
- 1× Ming, The Natural (Creative)

**Energy (13)**
- 8× Physical Energy (Gekke highkick needs P P)
- 3× Creative Energy
- 2× Kannetje Melk (20 Dec 2026: was 1× Kannetje Melk + 1× Dikke Jonko; Jonko is a Piecie now)

**Piecies (7)**
- 1× Protein Shake
- 1× Te Hard Gaan
- 1× Super Saiyan Mos
- 1× Harde Didde
- 1× Koksmes (tool, a Ronald does +20)
- 1× Bowie & Stormey (pet, Gandoe or Michelle)
- 1× Katten & Vogels (pet, Alyssa)

**Snelle (2)**
- 1× Bodyguard
- 1× Brander

**Places (2)**
- 1× Gym
- 1× Bank Chilling

**Total: 30.**

## Gamekamer (Digital + Creative)
**Mosjes (6)**
- 2× Coert, The Hawaiian Tech Savant
- 1× Cless, The Grinder
- 1× Jeffrey, The Maple
- 1× Binti, The Sharp Tongue (Creative)
- 1× Chris, The Beatmaker (Creative: draws, and Stepchart hits per 4+)

**Energy (13)**
- 8× Digital Energy
- 3× Creative Energy
- 1× Coert's Bong (2 Coerts)
- 1× Varkenspootjes (Binti)

**Piecies (7)**
- 1× Mouse
- 1× Texas Pizza (Coert heals 40)
- 1× Kleine Taks
- 1× Jantje jantje jantje...
- 1× Bong Hit Demolition (answers Sterke Jongens' tools and pets)
- 1× Hawaiishirt (tool, a Coert retreats free)
- 1× Tony (pet, Coert or Binti)

**Snelle (2)**
- 1× Jensen!
- 1× Ff Haaltje Nemen

**Places (2)**
- 1× #Woonkamer
- 1× Arcade

**Total: 30.**

## Left for booster packs
**Mosjes (11):** DJ 80/20 The Lucky Mixer, Youri The Speedrunner, Gandoe The Cloude Wizard, FPS Coert, Flightsim Coert, Martin The Precision Driver, Jeffrey The Silent Gambler, Jeffrey The Strongman, Tuk The Healing Spirit, Ronald The Master Chef, Parkour West.
**Other:** The Protector, Ronald Kip, Ronald's Fles Fireman, Dumbbells, ViannaPoes, Ming's Daggoe, Kan het?!, Rebouleh, Laat me chillen!, Stookerino, TemPiecie, Shhh popo komt!, Slecht Gezet, De Belt, Jammertje Gepakt!, Nog Niet Klaar, Je Weet Niet, Het Podium, Ronnie's Kitchen, Dooie Boel, Zo is Natuur.

## Playtest watch
- **Win rate:** the Weakness is even on paper; check it stays near 50/50.
- **Energy:** 8 + 3 Basic per deck. Count turns where a Creative Mosje can't attack for lack of Creative Energy, and turns where Gandoe can't pay P P.
- **Sterke Jongens tankiness:** Michelle + Bowie & Stormey is the toughest line now that The Protector is out. Gamekamer's answers: Bong Hit Demolition, Jensen!.
- The new cards aren't coded yet, so the 400-game bot run can't test these decks until they are in `deck.json`.
