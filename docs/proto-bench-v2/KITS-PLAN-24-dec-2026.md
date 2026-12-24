# Bench v2: a kit for each Mosje (24 Dec 2026)

> **Status, 24 Dec 2026: built and live**, except the new cards (Links voor, Kom Dan!, the dice Place, the Energy search Piecie). Gandalf changed Texas Pizza and Circuit Zandvoort on the same day. Where this plan and the game differ, `prototypes/bench-v2/data/deck.json` is right.

**What to build:** 33 changes to the kits of 22 Mosjes, then 11 loose cards. Gandalf asked for this on 24 Dec 2026 ("make this into the game"). The review doc with his comments is https://claude.ai/artifact/B54sN55RZKyk2CzngKGJaw.

**Every old text is kept here.** Gandalf: "If you change mosjes/piecies effects, make sure to save the old effect if we decide the new ones are bad." The column "Old" is the live text at `85787e68`, the last commit before the kits. The full old card data is in `docs/proto-bench-v2/kits-24-dec-old-cards.json`.

## Rules for the build

- **One commit per Mosje set**, so a single kit can be taken back with `git revert` without touching the others.
- **Old behaviour stays reachable:** keep the commit id above in the changelog, and do not delete an old effect's function when another card still uses it.
- **Kits first, loose cards second** (Gandalf: "maybe just change the kits first").
- **Wording and effects:** each change names its effect in `docs/proto-bench-v2/EFFECT-LIBRARY.md`. Code an effect once and give it parameters; update that file in the same commit.
- **Not in this plan:** the two cost 3 cards (Gandalf dropped them), the starter decks (Gandalf: "Leave the decks as they are"), new card art.
- The 8 kits that do not change: Gandoe, The Destroyer; Tuk, The Healing Spirit; Coert, The Hawaiian Tech Savant; Jeffrey, The Silent Gambler; Ronald, Dr. Phil-osoof; Martin, The Precision Driver; Youri, The Speedrunner; Jisca, The Maestro.

## Checked with the bot so far

- Aad's ability with Turblow as 2 Energy: the Chain deck goes from 41.4% to 54.4% wins (3,200 fights, ±1.2).
- Checklist and Beatje Maken as "draw 1" abilities: fine. As "draw 2" they were too strong.
- Ironman 40 without a Gandoe: Tank deck 47.4% to 52.7% (640 fights only). Ironman 50 is not tested.
- Nothing else is tested. **Jeffrey, The Strongman's free tools need a bot test before they go live** (Jeffrey's Plates).
- Lab scripts: project files `bot-analysis/lab-scripts/` (`fix.cjs`, `flow-abilities.cjs`) and `prototypes/bench-v2/tools/bot-lab/`.

## Kit changes, in number order

| Set | Mosje | Card or attack | Change | Old (live at 85787e68) | New | Effect | Note |
|---|---|---|---|---|---|---|---|
| #002 | DJ 80/20, The Lucky Mixer | Draaitafels | Card text | Tool · Gear, cost 1. Attach to a Gandoe. Once during your turn, when his attack rolls dice, you may roll 1 of those dice again. | Attach to a Gandoe. When his attack rolls dice: 1 of those dice counts as a 6. | `DIE_SET` |  |
| #004 | Gandoe, The Cloude Wizard | Hocus Pocus | Attack | Attack (D**) 20×. Roll 3 dice. 20 damage for each 4+. | 30×. Roll 3 dice. 30 damage for each 4+. | `DICE_ATTACK` |  |
| #004 | Gandoe, The Cloude Wizard | MagicPrompt | Card text and cost | Gear, cost 0. Play only with a Gandoe in play. Search your deck for a tool, show it and put it into your hand. Shuffle your deck. | Cost 1. Play only with a Gandoe in play. Search your deck for a card and put it into your hand. Shuffle your deck. | `TUTOR` |  |
| #012 | Michelle, Iron Tuk | Ironman | Attack | Attack (P*) 30+. If you have a Gandoe in play: +30. | 50. | none (plain damage) | The Gandoe line goes. Her ability stays. |
| #018 | Aad, The Master Key | Sleuteltje Bijmaken | Attack becomes an ability | Attack (C). Search your deck for a tool and attach it to one of your Mosjes. Shuffle your deck. | Sleuteltje Bijmaken. Once during your turn: search your deck for a tool and attach it to one of your Mosjes. Shuffle your deck. | `TUTOR` | Bot-tested with the new Turblow: Chain deck 41% to 54% wins. |
| #018 | Aad, The Master Key | Turblow | Card text | Special Energy. Attach only to an Aad. When you attach this: search your deck for a tool and attach it to him. Shuffle your deck. | Attach only to an Aad. This counts as 2 Energy. | `ENERGY_DOUBLE` |  |
| #018 | Aad, The Master Key | Terras Aad | Card text | Place. Tools that players attach to an Aad cost 1 less Energy. | Attacks by an Aad do +20 for each tool attached to him. | `DAMAGE_UP_PER` |  |
| #021 | Alyssa, The Bulldozer | Ability | Ability | Ability. While Alyssa has 50 or more damage on her, Charge! does +20. | While Alyssa has 50 or more damage on her, Charge! does +40. | `DAMAGE_UP_IF` |  |
| #025 | Binti, The Sharp Tongue | Roast-boekje | Card text | Trick, cost 1. Play only with a Binti in play. Your opponent discards 1 random card from their hand. | Play only with a Binti in play. Your opponent discards 2 random cards from their hand. | `DISCARD_OPP` |  |
| #025 | Binti, The Sharp Tongue | Binti Brandt | Attack | Attack (C*) 40. Also put 5 damage on one of your opponent's Mosjes on de Bank. | 40. Also put 20 damage on one of your opponent’s Mosjes on de Bank. | `PUT_DAMAGE` |  |
| #029 | Chris, The Beatmaker | Perfect stepchart | Card text | Special Energy. Attach only to a Chris. While this is attached to him: his retreat costs 0. | Attach only to a Chris. While this is attached to him: if every die in his attack roll is 4+, that attack does +60. | `DAMAGE_UP_IF` | The dice jackpot. |
| #029 | Chris, The Beatmaker | Stepchart | Attack | Attack (C**) 20×. Roll 3 dice. 20 damage for each 4+. | 30×. Roll 3 dice. 30 damage for each 4+. | `DICE_ATTACK` |  |
| #029 | Chris, The Beatmaker | Beatje Maken | Attack becomes an ability | Attack (C). Draw 2. | Beatje Maken. Once during your turn: roll 1 die. 4+: draw 1. | `GAMBLE`, `DRAW` | A die, so it is not a copy of Checklist. DJ 80/20 can roll it again. |
| #031 | Chris, Widestance | Stepchart | Attack becomes an ability | Attack (P). Look at the top 3 cards of your deck. Put them back in any order. | Stepchart. Once during your turn: look at the top 3 cards of your deck. Put them back in any order. | `SCRY` |  |
| #033 | Cless, The Grinder | Late Night clicks | Card text | Special Energy. Attach only to a Cless. When you attach this: draw 1. | Attach only to a Cless. When you attach this: attach 1 Basic Energy from your discard pile to him. | `ENERGY_BACK` |  |
| #039 | FPS Coert | Headshot | Attack | Attack (D*). Put 30 damage on 1 of your opponent's Mosjes on de Bank. | 20. Also put 30 damage on one of your opponent’s Mosjes on de Bank. | `PUT_DAMAGE` | His ability (50 with a West) stays. |
| #042 | Flightsim Coert | Checklist | Attack becomes an ability | Attack (D). Draw 2. | Checklist. Once during your turn: draw 1. | `DRAW` | Bot-tested as draw 1: fine. Draw 2 was too strong. |
| #045 | Jeffrey, The Strongman | Ability | Ability | Ability. Jeffrey can hold 3 tools. | Jeffrey can hold 3 tools. Tools you attach to him cost 0. | `TOOL_LIMIT`, `COST_DOWN` | Needs a bot test before it goes live: with Jeffrey’s Plates this can get very strong. |
| #052 | Jeffrey, The Maple | Autoclicker | Card text | Tool · Gear, cost 1. Attach to a Jeffrey. At the end of your turn, if he did not attack this turn: draw 1. | Attach to a Jeffrey. His attacks don’t discard Energy from him. | `ENERGY_DROP` |  |
| #054 | Ming, The Natural | Zwoele Ming Power | Attack | Attack (C**) 50+. If you played a Place this turn: +20. | 50+. If you played a Place this turn: +40. | `DAMAGE_UP_IF` |  |
| #060 | Ronald, The Master Chef | Even Prepjes | Attack becomes an ability | Attack (P). Search your deck for a Ronald Kip or Kannetje Melk and attach it to this Mosje. Shuffle your deck. | Even Prepjes. Once during your turn: search your deck for a Ronald Kip or Kannetje Melk, show it and put it into your hand. Shuffle your deck. | `TUTOR` | To your hand now, not attached. |
| #065 | Parkour West, The Flow Fighter | Grip-schoenen | Card text | Tool · Gear, cost 1. Attach to a West. His retreat costs 1 less. | Attach to a West. His retreat costs 0. | `COST_DOWN` |  |
| #076 | Alyssa, Fissa Fissa! | Ability | Ability | Ability. When you play a Place: remove 10 damage from Alyssa. | When you play a Place: remove 30 damage from Alyssa. | `HEAL` |  |
| #076 | Alyssa, Fissa Fissa! | Links voor | New card | (new card) | Place. Attacks by an Alyssa do +30. | `DAMAGE_UP` | New card. Named by Gandalf: left front, where the group always meets to dance. |
| #077 | AZN Cless, The Wild Card | Wild Card | Attack | Attack (P**) 20×. Roll 3 dice. 20 damage for each 4+. | 30×. Roll 3 dice. 30 damage for each 4+. | `DICE_ATTACK` |  |
| #077 | AZN Cless, The Wild Card | ChestPress | Card text | Tool · Gear, cost 1. Attach to a Cless. He gets +20 HP. | Attach to a Cless. He gets +40 HP. | `HP_UP` |  |
| #080 | Cless, The Teacher | Proefwerk | Attack | Attack (C**) 50. | 50+. +10 for each card in your hand (max +40). | `DAMAGE_UP_PER` |  |
| #083 | Coert, KasteLuck | God Pack | Attack | Attack (P**) 20+. Show the top 3 cards of your deck: +20 for each Mosje or Special Energy among them (max +60). Put them on the bottom of your deck. | 20+. Show the top 3 cards of your deck: +30 for each Mosje or Special Energy among them (max +90). Put them on the bottom of your deck. | `DAMAGE_UP_PER`, `SCRY` |  |
| #083 | Coert, KasteLuck | Pakje Openen | Attack | Attack (P). Draw 2. | 10. Look at the top 3 cards of your deck. Put 1 of them into your hand and the rest on the bottom of your deck. | `SCRY` | Not "10. Draw 1.": that is Overhoren already. |
| #088 | Martin, Señor West | ¡Olé! | Attack | Attack (P**) 20. The Defending Mosje can't attack during your opponent's next turn. | 20+. The Defending Mosje can’t attack during your opponent’s next turn. If it has 3 or more Energy attached: +40. | `LOCK`, `DAMAGE_UP_IF` |  |
| #088 | Martin, Señor West | Siësta | Attack becomes an ability | Attack (P). Remove 20 damage from this Mosje. | Siësta. Once during your turn, while Martin is on de Bank: remove 20 damage from him. | `HEAL` |  |
| #091 | FPS West | Flank | Attack | Attack (D*) 20. Also put 10 damage on 1 of your opponent's Mosjes on de Bank. | 20. Also put 20 damage on one of your opponent’s Mosjes on de Bank. | `PUT_DAMAGE` | 20, so it is not a copy of the new Headshot. |
| #091 | FPS West | Minimap | Card text | Gear, cost 0. Play only with a West and a Coert in play. Look at the top 3 cards of your deck and put them back in any order. | Play only with a West and a Coert in play. Switch your opponent’s Active with one of their Mosjes on de Bank. | `SWITCH` |  |

## Loose cards, after the kits

| Card | Change | Old (live at 85787e68) | New | Effect | Gap it fills | Note |
|---|---|---|---|---|---|---|
| Bong Hit Demolition | Card text | Substance, cost 1. Target 1 opponent Mosje. Destroy 1 tool attached to it. | Cost 1. Target 1 opponent Mosje. Discard 1 Energy from it or destroy 1 tool attached to it. | `ENERGY_STRIP`, `TOOL_DESTROY` | Energy off a big hitter |  |
| Kom Dan! | New card | (new card) | Piecie, cost 1. Switch your opponent’s Active with one of their Mosjes on de Bank. | `SWITCH` | Switching | New Piecie. Working name. |
| Harde Didde | Card text | Attack, cost 1. Target 1 opponent Mosje with 30 HP or less left. It is Knocked Out. | Cost 1. Target 1 opponent Mosje with 60 HP or less left. It is Knocked Out. | `KO` | Finisher |  |
| Kleine Taks | Card text | Attack, cost 1. Put 60 damage on one of your opponent's Mosjes on de Bank. | Cost 1. Put 60 damage on one of your opponent’s Mosjes. | `PUT_DAMAGE` | Finisher | The Active too. |
| Dikke Taks | Card text | Attack, cost 2. Put 30 damage on each of your opponent's Mosjes. Draw 1. | Cost 2. Put 50 damage on each of your opponent’s Mosjes. Draw 1. | `PUT_DAMAGE`, `DRAW` | Finisher |  |
| Dubbele Dosis | Card text | Trick, cost 1. This turn, add 2 to every die in your next attack roll. No effect on Full Combo. | Cost 1. This turn, every die in your next attack roll counts as a 6. No effect on Full Combo. | `DIE_SET` | Dice prize |  |
| (new Place, no name yet) | New card | (new card) | Place, cost 0. Attacks that roll dice do +30. | `DAMAGE_UP` | Dice prize | New Place. Needs a name. |
| Warm Kannetje Melk | Card text | Food, cost 2. Put 30 damage on your opponent's Active. During their next turn it can't use its most expensive attack. | Cost 2. Put 30 damage on your opponent’s Active. It can’t attack during your opponent’s next turn. | `PUT_DAMAGE`, `LOCK` | Control |  |
| Nog Niet Klaar | Card text | Snelle, cost 2. When your Active would be Knocked Out by an attack: it stays in play with 10 HP left. | Cost 2. When your Active would be Knocked Out by an attack: it takes no damage from that attack. Remove 60 damage from it. | `PREVENT`, `HEAL` | Control |  |
| Pot of Weed | Card text | Substance, cost 1. Draw 2. | Cost 1. Draw 3. | `DRAW` | Cards |  |
| (new Piecie, no name yet) | New card | (new card) | Piecie, cost 0. Search your deck for up to 2 Basic Energy, show them and put them into your hand. Shuffle your deck. | `TUTOR` | Energy supply | New Piecie. Needs a name. |

## Three texts changed so that no two cards are the same

| Card | First idea | Now | Why |
|---|---|---|---|
| Pakje Openen (Coert, KasteLuck) | "10. Draw 1." | "10. Look at the top 3 cards of your deck. Put 1 of them into your hand and the rest on the bottom of your deck." | "10. Draw 1." is Overhoren (Cless, The Teacher) already. |
| Beatje Maken (Chris, The Beatmaker) | "Once during your turn: draw 1." | "Once during your turn: roll 1 die. 4+: draw 1." | The first idea was the same ability as Checklist (Flightsim Coert). |
| Flank (FPS West) | 30 damage on de Bank | 20 damage on de Bank | With 30 it was the same attack as the new Headshot (FPS Coert). |

## Open points for Gandalf

- Names for the two new loose cards (the dice Place and the Energy search Piecie). "Kom Dan!" is a working name.
- "This counts as 2 Energy" on Turblow: as tested it also pays tool and retreat costs. Special Energy still pays only the "any" part of an attack cost.
- New cards go at the end as a new set (`docs/proto-bench-v2/CARD-NUMBERS.md`): Links voor gets the next free number, even though it belongs to Alyssa, Fissa Fissa!.
