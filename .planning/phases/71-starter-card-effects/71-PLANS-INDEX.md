# Phase 71: Starter Card Effects — plans index

26 plans, run one after the other by one executor at a time. `npm test` is green at the end of every plan and the game stays playable after each one. The plans are built from `71-AUDIT.md` (27 cards right, 28 moved, 31 new).

## Plans

| Plan | Goal | Cards | Decisions |
|---|---|---|---|
| 71-01 | Friend field on every Mosje, one helper per friend form, two Need kinds (a type, a friend), guards that follow the pending list | — | D-05, D-06, D-04 |
| 71-02 | Step handler for template cards (MP gain, draw, Power, +die as data); dice grants for a later Quest roll | Kannetje Melk, Super Saiyan Mos | D-03, D-02 |
| 71-03 | Food Piecies; Ronald Kip stacking test on 40 MP | Late Night Döner, Protein Shake, Ronald Kip, Hawaii Pizza, Varkenspootjes | D-03, D-38 |
| 71-04 | Ronald, The Master Chef's food bonus and Ronnie's Kitchen; stacking test with both | Ronald, The Master Chef · Ronnie's Kitchen | D-10, D-32, D-38 |
| 71-05 | MP price on activation; attack Piecies | Te Hard Gaan, Ronald's Fles Fireman, Blikje Monsteros, Snoeiertje, Kleine Taks, Spiegelen, Jantje Jantje... | D-22, D-23, D-25 |
| 71-06 | Gear that is played and discarded | Controller, Dancepad, Keyboard, Mouse, MagicPrompt, Schetsboek, Headset | D-30, D-06 |
| 71-07 | Attach gear; Jeffrey, The Strongman | Dumbbells, Koksmes, Rugbybal, Hawaiishirt · Jeffrey, The Strongman | D-29, D-21 |
| 71-08 | Tricks that draw, look and move cards; Discarded reaches every hand discard | Kladje, Stookerino, Those Eyelashes Tho..., Boosterpackkie, Larry / Zegeltje, Bagga of Greed, Zie je die Dingetjes, TemPiecie | D-26, D-27 |
| 71-09 | Tricks that change a Quest roll | Dubbele Dosis, Gekke Dobbel, Dikke Plaat, Zwoele Ming Power, In De Groove | D-28, D-06 |
| 71-10 | Protection and Rebouleh | Ctrl+S, Bowie & Stormey, Afblijven!, Rebouleh | D-24, D-20, D-03 |
| 71-11 | Physical Mosjes | Alyssa, The Bulldozer · Chris, The BigStepper · Michelle, Iron Tuk | D-07, D-08, D-09 |
| 71-12 | Digital Mosjes A | Coert, The Hawaiian Tech Savant · Gandoe, The Cloude Wizard · Youri, The Speedrunner | D-11, D-14, D-15, D-20 |
| 71-13 | Digital Mosjes B | FPS Coert · FPS West | D-12, D-13 |
| 71-14 | Creative Mosjes A | Binti, The Sharp Tongue · Ronald, Dr. Phill-osoof | D-16, D-19, D-27 |
| 71-15 | Creative Mosjes B | DJ 80/20 · Jeffrey, The Silent Gambler · Ming, The Natural | D-17, D-18, D-21 |
| 71-16 | Snelle | Aansteker, Chris's Handdoek, Ff Haaltje Nemen, Je Weet Niet, Jensen!, Lucky Cóin, Oh nee toch niet, Sleutelpuntje | D-31 |
| 71-17 | Places A | Coert's Caravan, De Box, Gym, Nieuwe Gimma, Skiffa, Woonkamer (Discord) | D-32, D-33 |
| 71-18 | Places B; the pending list is empty | Youri's Woonkamer, Punto Banco | D-32, D-04 |
| 71-19 | Personal Quests, each tested on its own Needs, Pay and Roll | the 12 Personal Quests | D-34 |
| 71-20 | Card-library rows: food, gear, attack, substance Piecies | 24 Piecies | D-35 |
| 71-21 | Card-library rows: pet and trick Piecies; archived Piecie rows removed; whole Piecie spec run | 18 Piecies | D-35 |
| 71-22 | Card-library rows: Mosjes; new Personal Quest registry and spec | 15 Mosjes, 12 Personal Quests | D-35 |
| 71-23 | Card-library rows: Snelle and Places; Jensen! chains on a targeting card | 8 Snelle, 9 Places | D-35, D-36 |
| 71-24 | Quest rows on the Phase 70 numbers; one full run of the card library with a list | — | D-35 |
| 71-25 | Coverage guard for the 86 starter cards; both pending lists deleted | — | D-37, D-04 |
| 71-26 | Bot defaults for every new pause; seeded bot games on the three starter decks | — | D-39 |

## Coverage: decision → plan

| D | Plan | D | Plan | D | Plan |
|---|---|---|---|---|---|
| D-01 | `71-AUDIT.md` (done in planning) | D-14 | 71-12 | D-27 | 71-08, 71-14 |
| D-02 | 71-02, 71-05, 71-07, 71-10 | D-15 | 71-12 | D-28 | 71-09 |
| D-03 | 71-02, 71-10 | D-16 | 71-14 | D-29 | 71-07 |
| D-04 | 71-01, 71-18, 71-25 | D-17 | 71-15 | D-30 | 71-06 |
| D-05 | 71-01 | D-18 | 71-15 | D-31 | 71-16 |
| D-06 | 71-01 (helper); 71-06, 71-09, 71-16 | D-19 | 71-14 | D-32 | 71-04, 71-17, 71-18 |
| D-07 | 71-11 | D-20 | 71-10, 71-12 | D-33 | 71-17 |
| D-08 | 71-11 | D-21 | 71-07, 71-15 | D-34 | 71-19 |
| D-09 | 71-11 | D-22 | 71-05 | D-35 | every card plan (unit test); 71-20 to 71-24 (rows) |
| D-10 | 71-04 | D-23 | 71-05 | D-36 | 71-23 |
| D-11 | 71-12 | D-24 | 71-10 | D-37 | 71-25 |
| D-12 | 71-13 | D-25 | 71-05 | D-38 | 71-03, 71-04 |
| D-13 | 71-13 | D-26 | 71-08 | D-39 | 71-26 |

## Coverage: requirement → plan

| Requirement | Plans |
|---|---|
| SEFX-01 the 15 Mosje abilities | 71-04 (Ronald, The Master Chef), 71-07 (Jeffrey, The Strongman), 71-11, 71-12, 71-13, 71-14, 71-15; helpers in 71-01 |
| SEFX-02 the 59 Piecies, Snelle and Places | 71-02 to 71-10 (42 Piecies), 71-16 (8 Snelle), 71-04, 71-17, 71-18 (9 Places) |
| SEFX-03 the 12 Personal Quests | 71-19 |
| SEFX-04 §13 rulings | Kleine Taks 71-05 · Zwoele Ming Power 71-09 · Ctrl+S and Rebouleh 71-10 · Youri 71-12 · Binti 71-14 · Knocked Down, Not Out 71-19 |
| SEFX-05 a card test per starter card, Ronald Kip stacking test | 71-03, 71-04 (stacking) · 71-20 to 71-24 (rows) · 71-25 (guard) · 71-26 (bot run) |

## Order and why

1. **71-01 and 71-02 are the shared pieces.** Every later plan reads a friend through the helpers of 71-01, and most Piecies are a few steps on the handler of 71-02. 71-01 also changes the guards so a card can leave the pending list in the plan that writes its handler, without a browser row.
2. **Piecies by family, 71-03 to 71-10.** Food first: the Ronald Kip stacking test goes red the moment Ronald Kip changes, so D-38 starts in 71-03 and ends in 71-04 with the Chef and the Kitchen. Costs (71-05) before attach gear (71-07) because Ming's and Chris's free activations in later tests use both. 71-07 removes the old Jeffrey gate, which is why the MP-Piecie list is only edited, not deleted, in the plans before it.
3. **Mosjes after the Piecies, 71-11 to 71-15.** Their tests need working Piecies (Chris's chain, Ming's free activation, Binti discarding Kladje, Rebouleh's extra use). 71-12 builds the "activated ability with a pause" pattern that 71-13 and 71-15 reuse.
4. **Snelle, then Places, 71-16 to 71-18.** Chris's Handdoek and Oh nee toch niet use the dice grants; the Places add dice to rolls that the Snelle tests pin, so the Snelle come first. Youri's Woonkamer needs Youri (71-12). 71-18 empties the pending list.
5. **Personal Quests, 71-19**, after the Places they name and after the dice sources that reach their rolls.
6. **Card-library rows, 71-20 to 71-24**, in the real game, one registry family per plan so each run stays short. 71-24 ends with one full run and a list.
7. **71-25, the guard, then 71-26, the bot sweep, last**: the guard needs every unit test and row to exist; the bot run needs every card.

Unit tests of this phase are named `tests/**/starter-*.test.ts` and name the card ids they test. The guard of 71-25 relies on that.

## Calls for Gandalf

Text gaps the context does not settle. Each is the simplest reading, marked CC in its plan, and easy to change. After the phase the orchestrator adds them to `docs/obby-2.0/handover/rules.md` §15, as in Phase 70.

| # | Plan | Gap | Call made |
|---|---|---|---|
| 1 | 71-12, 71-13, 71-14 | Three starter Mosjes still have an old synergy line that is not in the 2.1 text (Youri with Chris: free Speed Activate; FPS West with FPS Coert: +10 MP on a Quest win and a free look at the hand; Binti with Coert: food +10 MP). | Switched off for these three. Booster Mosjes keep theirs. |
| 2 | 71-05 | Blikje Monsteros: "gain 2 Energy this turn". | A plain gain, max 6. Energy that is not spent carries over like any Energy. |
| 3 | 71-10 | Ctrl+S on a Level 1 Mosje. | No effect: the card stops a level drop, and a Level 1 Mosje at 0 MP goes sideways as always. |
| 4 | 71-10 | Do Bowie & Stormey and Afblijven! keep a Piecie slot while they last? | Yes, as today. Afblijven! only works during the opponent's turn. |
| 5 | 71-09 | "+1 die on one Quest this turn" on a card that names no Mosje (Dikke Plaat, Dubbele Dosis, Gekke Dobbel). | The die goes to that player's next Quest roll this turn, whichever Mosje rolls. Gekke Dobbel gives 2 when that Mosje is a Jeffrey. Controller's and Dancepad's die belongs to the Mosje the card picked. |
| 6 | 71-07, 71-17 | Hawaiishirt ("your first Piecie each turn costs 1 less") and Coert's Caravan ("can activate 1 Piecie for 2 less"): does the player choose which Piecie? | No. Hawaiishirt applies to the first Piecie activated each turn, also a 0-cost one. The Caravan applies to the first Piecie that costs 1 or more. Both add up, never below 0. |
| 7 | 71-15 | DJ 80/20 from Level 2: "reroll up to 2 dice". | Two single-die rerolls that turn, on one roll or on two. |
| 8 | 71-16, 71-17, 71-18 | Do Oh nee toch niet, Nieuwe Gimma and Punto Banco work on a Personal Quest roll? | Yes (rules §7: it counts as a Quest roll). Zwoele Ming Power does not, as its text says. |
| 9 | 71-13 | FPS Coert: a Quest that rolls "your best trait". | Does not count as a Quest that rolls Str or Tech. |
| 10 | 71-13 | FPS West: when do "they draw 1"? | Only when a card was put on the bottom. The 20 MP is a price: he must stay above 0. |
| 11 | 71-14 | Ronald, Dr. Phill-osoof used twice on the same Mosje before it rolls. | The marks add up (2 dice less), never below 1 die. |
| 12 | 71-12 | Gandoe, The Cloude Wizard with fewer than 3 cards in the deck. | He looks at what is there. With an empty deck the ability can't be used and costs nothing. |
| 13 | 71-18 | How is Punto Banco offered? | A question right before the roll, with the existing option list. The bot never plays it (Phase 73). |
| 14 | 71-16 | Jensen! and a Mosje ability that targets. | Jensen! reacts to a Piecie or Snelle only, as its text says. Today it is also offered against Binti's ability. |
| 15 | 71-09 | In De Groove with two Chrises on the field. | The first one gains the 10 MP (the starter set has one Chris). |
| 16 | 71-11 | Chris, The BigStepper: "you can" activate another Piecie. | The question gets a "no" option. |

## Risks

1. **Most of the work is old tests, not new code.** 59 of 86 cards change, and the old vitest files use those cards as fixtures all over (Ronald Kip, Momentum Rush, Dubbele Dosis, the Wizard's die, the Chef's ability). Each card plan names the likely files, but an executor will meet red tests in files no plan lists. The rule in every plan is "rewrite only the red ones to the new text"; a plan can still run long. 71-04, 71-07, 71-08 and 71-16 are the widest.
2. **The card library is red between the card plans and the registry plans.** `npm test` (vitest) stays green throughout, but the Playwright rows of changed cards pin the old text until 71-20 to 71-23. Do not release in between.
3. **Old Mosje abilities are deleted, not adapted.** Strategic Insight, the guess game, Chaos Roll, Master Plan, Tough Gamble and the Jeffrey gate go, with their bot inputs and tests. Leftovers that no card uses any more stay in the code where removing them touches the turn loop (`setAside`, `emergencyHealingsStep`, `fpsWestRevealHand`); each plan lists what it left.
4. **New abilities with a choice show as a plain list.** The Wizard's top 3, FPS West's card, Ming's activate-or-keep and the deck searches use the generic "Choose" modal with card names. They work and are tested, but they are not designed screens. Phase 72 decides.
5. **No reaction window for three things:** FPS Coert's 15 MP hit (it is a trigger inside the Quest result; the Target is recorded and shields are honoured), Ming's free activation and Chris's free activation. A Snelle that reacts to a Piecie activation can't answer those.
6. **Three places now add dice to a roll**: `player.questExtraDice` (booster cards), the new dice grants, and the dice sources. They add up and are clamped to 1..6, but a card that should give "this Mosje" a die and writes the old field gives it to any Mosje. 71-02 pins the grants; the old field is left for booster cards.
7. **Punto Banco is a roll option, not an engine pause.** The game asks before the roll; an online opponent or a replay sees only the result on the held roll. The gamble's two dice are drawn from the same dice queue as the Quest dice, before them.
8. **Call 1 changes how three starter Mosjes play** (no free Speed Activate for Youri with Chris, no +10 food with Binti and Coert, no FPS pair bonus). If Gandalf wants the lines kept, it is one data field per Mosje and a few test rows.
9. **The registry plans are long browser runs** (the library was 356 tests with one worker). They are split by family and run only their own rows; the one full run is 71-24. Rows that disagree with the game are listed, not bent.
10. **The guard of 71-25 finds unit tests by file name and card id.** A test that covers a card without naming its id, or in a file not called `starter-*`, does not count.
11. **The bot only gets legal defaults.** It will pay Te Hard Gaan's MP for nothing, bottom nothing with FPS West, and never play Punto Banco. Games may run to the turn cap; 71-26 asserts no crash and no refused call, not that games finish. Real play is Phase 73.
12. **`npm run test:sim` is not run by any executor.** It runs on the Example Decks, which hold starter cards that change here; run it by hand after 71-26.
13. **`src/data/mosjes.js` and `piecies.js` get new fields** (`friend`, `needs`, `activationCost`). The sync script only patches the fields it lists (70-04), so they survive a re-run, but a regenerated file from `gen_cards.py` would not carry them.
14. **File size.** `turnManager.js`, `mosjeAbilities.js` and `main.js` are far over the 80-line guideline already. The plans add calls there and put new logic in new small files; they do not split the big files.

## Not done here

- ROADMAP.md and STATE.md are not updated and nothing is committed (planning only).
- Booster cards, The Protector, Mosje Reborn ownership, on-screen attachments, the attack breakdown, the Personal Quest face, bot strategy, the version bump: later phases, per the context.
- `rules.md` §15 gets the calls above from the orchestrator after the phase, not from an executor.
