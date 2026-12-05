# Phase 71: audit of the 86 starter cards (D-01)

Made on `feature/v2.1-design-update` at f0770ea by reading the card text in `docs/obby-2.0/handover/card-list.md` next to the live `.js` engine. Not run in a browser: this is a read of the code.

**Verdicts**
- **right**: the engine does what the text says. Only a test is missing.
- **moved**: the same handler stays; a number, a condition or a leftover of the old text changes.
- **new**: the handler has to be written, or the old one is replaced whole.

**Totals: 27 right · 28 moved · 31 new** (86 cards).

| Kind | right | moved | new |
|---|---|---|---|
| Mosje abilities (15) | 1 | 9 | 5 |
| Personal Quests (12) | 12 | 0 | 0 |
| Piecies (42) | 11 | 13 | 18 |
| Snelle (8) | 2 | 3 | 3 |
| Places (9) | 1 | 3 | 5 |

Paths are under `src/`. "Plan" is the plan that changes the card and writes its unit test.

## Mosjes

| Card (id) | What the engine does today | Verdict | File | Plan |
|---|---|---|---|---|
| Alyssa, The Bulldozer (`mosje_alyssa_bulldozer`) | Fires at 30 MP lost from attacks in a turn, not 20. +25 MP and +10 Power are right; the Power sits in the old field `powerBoostUntilOwnerTurnEnd`. | moved | `engine/attack/unstoppableTrigger.js` | 71-11 |
| Chris, The BigStepper (`mosje_chris_ddr`) | Rolls only on a paid activation (`ctx.free` returns early). Max 2 free per turn and "ready, Needs hold" are right. | moved | `abilities/mosje/ddrChrisComboChain.js` | 71-11 |
| Jeffrey, The Strongman (`mosje_jeffrey`) | 3 attachments is right. The old Brute Force still runs: +10 MP on every Quest win of his owner, and his owner can't activate Piecies that give MP. | moved | `engine/attachments/attachRules.js`, `abilities/mosje/jeffreyBruteForce.js`, `engine/table/piecieActivationGate.js`, `rules/givesMpPiecies.js` | 71-07 |
| Michelle, Iron Tuk (`mosje_michelle`) | Old Tough Gamble: a die halves or doubles her Quest win. Nothing on attacks. | new | `abilities/mosje/michelleToughGamble.js` | 71-11 |
| Ronald, The Master Chef (`mosje_ronald_chef`) | Old Strategic Insight: pay 2 Energy, set a card of the opponent's hand aside. No food bonus. | new | `abilities/mosje/ronaldChefStrategicInsight.js` | 71-04 |
| Coert, The Hawaiian Tech Savant (`mosje_coert_tech`) | Draw-step option at the start of the turn: pay 1 Energy per card, up to 2. | right | `abilities/mosje/coertTechExtraResources.js` | 71-12 |
| FPS Coert (`mosje_fps_coert`) | Fires on a 6 only (text: 5 or 6). Reads the Quest's category, not the rolled trait. The hit is not recorded as a Target. | moved | `abilities/mosje/fpsCoertHeadshot.js` | 71-13 |
| FPS West (`mosje_fps_west`) | Old guess game: name a card type, +20 or −10 MP later. | new | `abilities/mosje/fpsWestGuess.js`, `fpsWestTacticalAnalysis.js` | 71-13 |
| Gandoe, The Cloude Wizard (`mosje_gandoe_wizard`) | Old Chaos Roll: a die at the start of the turn (−10 MP / nothing / +10 Power). | new | `abilities/mosje/gandoeWizardChaosRoll.js` | 71-12 |
| Youri, The Speedrunner (`mosje_youri`) | Right, except that it always draws 1 (text: from Level 2). | moved | `abilities/mosje/youriSpeedActivate.js` | 71-12 |
| Binti, The Sharp Tongue (`mosje_binti`) | 10 MP and the opponent's discard are right. No Level 2 upgrade, no "not two turns in a row". Her own discard writes the pile itself, so Discarded can't fire. | moved | `abilities/mosje/bintiCuttingWords.js` | 71-14 |
| DJ 80/20, The Lucky Mixer (`mosje_dj_8020`) | Rerolls 1 die on any Quest roll, also the opponent's. No Level 2 upgrade. | moved | `abilities/mosje/djLuckyBeats.js`, `canDjReroll.js` | 71-15 |
| Jeffrey, The Silent Gambler (`mosje_jeffrey_gambler`) | Right, plus an old extra: on a 5–6 the next Quest win this turn gives +15 MP. | moved | `abilities/mosje/jeffreyGamblerHighStakes.js`, `jeffreyGamblerQuestBonus.js` | 71-15 |
| Ming, The Natural (`mosje_ming_natural`) | Costs no Energy. A non-Piecie also gives +15 MP. The activate-or-hand choice is asked before the card is seen. | moved | `abilities/mosje/mingNaturalLuckyDraw.js` | 71-15 |
| Ronald, Dr. Phill-osoof (`mosje_ronald_mastermind`) | Old Master Plan: pay 2 Energy, activate a Piecie from the discard pile. | new | `abilities/mosje/ronaldMastermindMasterPlan.js` | 71-14 |

Not on a card, but live for starter Mosjes: the old synergy lines of Binti (with Coert: food +10 MP), Youri (with Chris: free Speed Activate) and FPS West (with FPS Coert: +10 MP on a Quest win, reveal the hand). They are switched off in 71-12, 71-13 and 71-14 (Claude's call, see the index).

## Personal Quests

Needs, Pay and Roll are data in `data/personalQuests.js` and run through the generic attempt of Phase 70 (`engine/personalQuests/`). All 12 match their text. None has a test of its own.

| Card (id) | Needs · Pay · Roll in the data | Verdict | Plan |
|---|---|---|---|
| Charge! (`pq_charge`) | 31+ MP · lose 30 MP · Str, 2× 4+ | right | 71-19 |
| Knocked Down, Not Out (`pq_knocked_down_not_out`) | lost MP since last turn start and 50+ MP · 1 ready food · Str, 1× 5+ | right | 71-19 |
| Michelinster (`pq_michelinster`) | Ronald Kip ready and 2 Mosjes · 1 food from hand · Str, 2× 4+ | right | 71-19 |
| Sterke Jongen (`pq_sterke_jongen`) | Gym in play · 1 ready gear · Str, 2× 4+ | right | 71-19 |
| Headshot (`pq_headshot`) | 1 ready gear · none · Tech, 1× 6 | right | 71-19 |
| Vibe Coded (`pq_vibe_coded`) | 1 ready gear · none · Tech, any 2 the same | right | 71-19 |
| World Record Run (`pq_world_record_run`) | none · 2 gear from hand · Tech, 2× 4+ | right | 71-19 |
| Aloha Tech Support (`pq_aloha_tech_support`) | 1 ready gear and 5+ other cards · 2 Energy · Tech, 2× 4+ | right | 71-19 |
| Beginner's Luck (`pq_beginners_luck`) | none · 1 Energy · Art, 1× 6 | right | 71-19 |
| Binti Brandt (`pq_binti_brandt`) | opponent has 2 or fewer cards · 1 Piecie from hand · Art, 2× 4+ | right | 71-19 |
| High Roller (`pq_high_roller`) | none · any Energy · Art +1 die per 2 Energy, 2× 5+ | right | 71-19 |
| Lucky Crescendo (`pq_lucky_crescendo`) | Skiffa in play · none · Art, 2× 5+ | right | 71-19 |

## Piecies

| Card (id) | What the engine does today | Verdict | File | Plan |
|---|---|---|---|---|
| Kleine Taks (`piecie_kleine_taks`) | 10 MP at the end of this turn and of the owner's next turn, as a card effect; stays in its slot, bound to the target, discarded after the second tick or when the target leaves. | right | `abilities/piecie/attackPiecies.js` | 71-05 |
| Snoeiertje (`piecie_snoeiertje`) | +10 Power, then −10 MP at the end of the turn. No Combo. | moved | `abilities/piecie/attackPiecies.js` | 71-05 |
| Super Saiyan Mos (`piecie_super_saiyan_mos`) | +30 Power this turn. | right | `abilities/piecie/attackPiecies.js` | 71-02 |
| Te Hard Gaan (`piecie_te_hard_gaan`) | +20 Power, then −10 MP at the end of the turn (text: 10 MP is the price, paid first). | moved | `abilities/piecie/attackPiecies.js` | 71-05 |
| Hawaii Pizza (`piecie_hawaii_pizza`) | Nothing (pending). | new | — | 71-03 |
| Kannetje Melk (`piecie_kannetje_melk`) | +25 MP. | right | `abilities/piecie/mpPiecies.js` | 71-02 |
| Late Night Döner (`piecie_broodje_doner`) | +35 MP (text: +10 Power until the end of your next turn). | new | `abilities/piecie/mpPiecies.js` | 71-03 |
| Protein Shake (`piecie_protein_shake`) | +25, or +35 with Str ★★★ or in the Boxing Ring; target needs a Str star. Text: Needs a Physical Mosje, +30. | moved | `abilities/piecie/mpPiecies.js`, `rules/piecieTargets.js` | 71-03 |
| Ronald Kip (`piecie_ronald_kip`) | +50; with Ronald, The Master Chef +60 and draw 1. Text: +40; draw 1 with any Ronald. | moved | `abilities/piecie/mpPiecies.js` | 71-03 |
| Varkenspootjes (`piecie_varkenspootjes`) | A Binti +40, any other Mosje −15; flagged Target. | right | `abilities/piecie/mpPiecies.js` | 71-03 |
| Controller (`piecie_controller`) | +10 MP; the +1 die goes to the player's next Quest, whichever Mosje rolls (text: the Mosje that got the MP). | moved | `abilities/piecie/gearPiecies.js` | 71-06 |
| Dancepad (`piecie_dancepad`) | Nothing (pending). | new | — | 71-06 |
| Dumbbells (`piecie_dumbbells`) | Attaches (70-04), then the old effect: +20 MP, draw 1 at Str ★★★. No die. Still in `GIVES_MP_PIECIES` and has an old target rule. | new | `abilities/piecie/gearPiecies.js`, `rules/piecieTargets.js` | 71-07 |
| Hawaiishirt (`piecie_hawaiishirt`) | Attaches; no effect (pending). | new | — | 71-07 |
| Headset (`piecie_headset`) | Nothing (pending). | new | — | 71-06 |
| Keyboard (`piecie_keyboard`) | Needs a Digital Mosje; +10 MP, draw 1. | right | `abilities/piecie/gearPiecies.js` | 71-06 |
| Koksmes (`piecie_koksmes`) | Attaches; no effect (pending). | new | — | 71-07 |
| MagicPrompt (`piecie_magicprompt`) | Nothing (pending). | new | — | 71-06 |
| Mouse (`piecie_mouse`) | +10 MP and look at the top 2 of a deck (text: search your deck for a gear Piecie). | new | `abilities/piecie/gearPiecies.js` | 71-06 |
| Rugbybal (`piecie_rugbybal`) | Attaches; no effect (pending). | new | — | 71-07 |
| Schetsboek (`piecie_schetsboek`) | Nothing (pending). | new | — | 71-06 |
| Bowie & Stormey (`piecie_bowie_stormey`) | 10 less, 20 less for a Gandoe (DJ counted), Michelle or Tuk, until the end of the owner's next turn: right. Old extra: a Gandoe with Michelle or a Tuk are both covered and gain 10 MP at the next turn start. | moved | `abilities/piecie/petPiecies.js` | 71-10 |
| Blikje Monsteros (`piecie_blikje_monsteros`) | Nothing (pending). | new | — | 71-05 |
| Larry / Zegeltje (`piecie_larry_zegeltje`) | Right, plus an old extra: on 1–2 the player also discards 1 card. | moved | `abilities/piecie/substancePiecies.js` | 71-08 |
| Ronald's Fles Fireman (`piecie_ronalds_fles_fireman`) | Nothing (pending). | new | — | 71-05 |
| Afblijven! (`piecie_afblijven`) | 10 less (text: 20), from activation until the owner's next turn starts (text: during the opponent's next turn). | moved | `abilities/piecie/utilityProtectPiecies.js` | 71-10 |
| Bagga of Greed (`piecie_bagga_of_greed`) | Draw 2, discard 1. | right | `abilities/piecie/utilityDrawPiecies.js` | 71-08 |
| Boosterpackkie (`piecie_boosterpackkie`) | Draw 1; with a Coert: that Coert gains 10 MP (not in the text) and a 5–6 draws 1 more. | moved | `abilities/piecie/utilityDrawPiecies.js` | 71-08 |
| Ctrl+S (`piecie_momentum_boost`) | Old Momentum Boost: +15 MP and +10 on a Quest win this turn. | new | `abilities/piecie/mpPiecies.js`, `engine/quests/applyMomentumBoostWin.js` | 71-10 |
| Dikke Plaat (`piecie_dikke_plaat`) | +1 die; with DJ 80/20 or Alyssa, Fissa Fissa! one reroll on that Quest. | right | `abilities/piecie/utilityDicePiecies.js` | 71-09 |
| Dubbele Dosis (`piecie_quest_prep`) | +1 die and a reroll (text: +2 dice). | moved | `abilities/piecie/utilityDicePiecies.js` | 71-09 |
| Gekke Dobbel (`piecie_loaded_dice`) | +1 die; with a Jeffrey on the field a reroll (text: a Jeffrey gets +2 dice). | moved | `abilities/piecie/utilityDicePiecies.js` | 71-09 |
| In De Groove (`piecie_perfect_rhythm`) | Each later Piecie this turn draws 1, max 2; Chris, The BigStepper on the field gains 10 MP each time. | right | `abilities/piecie/utilityDrawPiecies.js`, `engine/turnManager.js` (`applyPerfectRhythmDraw`) | 71-09 |
| Jantje Jantje... (`piecie_jantje_jantje`) | Right, plus an old extra: on a hit the chosen Mosje gets +20 Power this turn. | moved | `abilities/piecie/attackRevealPiecies.js` | 71-05 |
| Kladje (`piecie_energy_surge`) | Old Shoettoe: only with a Mosje at 20 MP or less, +30 MP. No Discarded. | new | `abilities/piecie/mpPiecies.js`, `rules/piecieConditions.js` | 71-08 |
| Rebouleh (`piecie_redbull`) | One more use of an activated once-per-turn ability; the use pays its Energy again. | right | `abilities/piecie/utilityChainPiecies.js` | 71-10 |
| Spiegelen (`piecie_eendjes_voeren`) | Old Nature's Gift: +30 or +40 MP on an own Mosje. | new | `abilities/piecie/mpPiecies.js` | 71-05 |
| Stookerino (`piecie_stookerino`) | The activator looks and picks the card; a Mosje gains 10 MP per Energy it cost. Text: the opponent picks; with a Binti you look first; no MP. | new | `abilities/piecie/utilityDrawPiecies.js` | 71-08 |
| TemPiecie (`piecie_tempiecie`) | Take a card from the pile (not a fallen Mosje); locked this turn. | right | `abilities/piecie/utilityHandPiecies.js` | 71-08 |
| Those Eyelashes Tho... (`piecie_those_eyelashes`) | Right, plus an old extra: one of your Mosjes gains 20 MP. The Need is a name search in a rule table. | moved | `abilities/piecie/utilityHandPiecies.js`, `rules/piecieConditions.js` | 71-08 |
| Zie je die Dingetjes (`piecie_zie_je_die_dingetjes`) | Take 1 of the top 3, the rest back in the order you pick. | right | `abilities/piecie/utilityDrawPiecies.js` | 71-08 |
| Zwoele Ming Power (`piecie_zwoele_ming_power`) | Nothing (pending). | new | — | 71-09 |

## Snelle

| Card (id) | What the engine does today | Verdict | File | Plan |
|---|---|---|---|---|
| Aansteker (`snelle_momentum_rush`) | Old Momentum Rush: one of your Mosjes gains 15 MP. No reaction moment. | new | `abilities/snelle/snelleMpEffects.js` | 71-16 |
| Chris's Handdoek (`snelle_chriss_handdoek`) | Nothing (pending). | new | — | 71-16 |
| Ff Haaltje Nemen (`snelle_ff_haaltje_nemen`) | Draws 2 (text: 1). | moved | `abilities/snelle/snelleMpEffects.js` | 71-16 |
| Je Weet Niet (`snelle_jeweetniet`) | The opponent rerolls every die of the held roll. | right | `abilities/snelle/snelleDiceEffects.js` | 71-16 |
| Jensen! (`snelle_jensen`) | Cancels, but the window also opens for a flagged Mosje ability (text: a Piecie or Snelle). | moved | `abilities/snelle/snelleCancelEffects.js`, `rules/snelleConditions.js` | 71-16 |
| Lucky Cóin (`snelle_lucky_coin`) | The player picks the dice: right. The Need is "an Art star" (text: a Creative Mosje). Old extra: with Art ★★★ the player picks the result. | moved | `abilities/snelle/snelleDiceEffects.js`, `rules/snelleConditions.js` | 71-16 |
| Oh nee toch niet (`snelle_emergency_healings`) | Old Emergency Healings: a Mosje about to lose MP gains 25 or 35 first. | new | `abilities/snelle/snelleProtectEffects.js` | 71-16 |
| Sleutelpuntje (`snelle_sleutelpuntje`) | +1 die, offered before the owner's own roll. | right | `abilities/snelle/snelleDiceEffects.js` | 71-16 |

## Places

| Card (id) | What the engine does today | Verdict | File | Plan |
|---|---|---|---|---|
| Coert's Caravan (`place_coerts_caravan`) | The first Piecie of 1+ Energy each turn is free for a player with a Coert (text: 2 Energy less). | moved | `engine/energy/getEffectiveCost.js` | 71-17 |
| De Box (`place_de_box`) | +10 Power and +1 Str die by a name search for Gandoe / Michelle / Tuk, so DJ 80/20 (a Gandoe) is missed. | moved | `abilities/place/placePower.js`, `engine/quests/questDiceSources.js` | 71-17 |
| Gym (`place_the_gym`) | Power and the Str die are right. Old extra: non-Physical Mosjes lose 10 MP at the start of their owner's turn. | moved | `abilities/place/placeTurnQuestEffects.js` | 71-17 |
| Nieuwe Gimma (`place_nieuwe_gimma`) | Nothing (pending). | new | — | 71-17 |
| Punto Banco (`place_punto_banco`) | Nothing (pending). | new | — | 71-18 |
| Ronnie's Kitchen (`place_ronnies_kitchen`) | Nothing (pending). | new | — | 71-04 |
| Skiffa (`place_skiffa`) | A Creative roller may reroll 1 die (Personal Quests too); Digital −10 Power. | right | `abilities/place/placeTurnQuestEffects.js`, `placePower.js` | 71-17 |
| Woonkamer (Discord) (`place_woonkamer_discord`) | Nothing (pending). | new | — | 71-17 |
| Youri's Woonkamer (`place_youris_woonkamer`) | Nothing (pending). | new | — | 71-18 |

## What the audit found besides the cards

- `tests/meta/card-coverage.test.ts` and `tests/abilities/piecies-coverage.test.ts` ask for a card-test-library row for every card that is not in `PENDING_STARTER_EFFECTS`. The card plans don't write browser rows (that is 71-20 to 71-23), so 71-01 adds a test-side list of cards whose row is still to come.
- `tests/data/starter-set-2-1.test.ts` pins the pending list at exactly 17. 71-01 changes it to "only ids of the 17".
- A new pause costs the screens and the bot nothing: `settlePendingChoice` shows any `pendingChoice` as a list of labels, and the bot takes the first option (`chooseTriggerChoice`). So in every new pause the first option has to be the safe one.
- An activated Mosje ability can't pause by itself. The existing way is a private `MOSJE_TRIGGERS` hook run by `runTriggerJobs` (Binti's `bintiDiscard`). The new abilities with a choice use that.
- The Ronald Kip stacking test uses MP Amplifier, one of the 17 archived cards.
