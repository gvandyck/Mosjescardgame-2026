# Bench v2: effect library

**One row per effect in the live game.** Every card, attack and ability that does the same thing is listed on the same row, so we can see which cards share an effect and code each effect once.

- Up to date with the live cards since the kits of 24 Dec 2026: 149 cards, 44 effects. The old text of every changed card: `kits-24-dec-old-cards.json`, and `bank-26-dec-old-cards.json` for the Bank abilities and tanks of 25 Dec.
- It has the same shape as the older list for the Obby 2.0 game, `docs/obby-2.0/effect-library.md`. That one is about MP and Quests and does not fit Bench v2. The Bench Wording List of 1 Dec is not in the repository.
- The column "Waiting" names the new cards of `KITS-PLAN-24-dec-2026.md` that are not built (Gandalf, 24 Dec: no new cards this round).

## How to use it

1. **Writing a card:** find the effect here first and copy its wording. Only the numbers, the friend and the timing change.
2. **A card that fits no row** is a new effect. Add a row for it here in the same commit as the card.
3. **Coding a card:** one effect should be one function that takes its numbers and its target as parameters. The column "Coded in today" shows where the effect's cards are handled now; an effect spread over many files is the first one to pull together.
4. **A card with two effects** is listed on both rows.

## Damage

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `DAMAGE_UP` | [who]’s attacks do +X. | **This turn:** Te Hard Gaan, Super Saiyan Mos, Sloepoe, Dobbeltje, Ronald's Fles Fireman, Scroll Gokken<br>**While attached:** Koksmes, Yoke & Pedals, Racestuur, Glock 18C, AS Val, Jeffrey's Plates, Tarkovia: Factory (stays on the Mosje; Tarkovia: Woods gives less damage taken instead, Tarkovia: Icebreaker more HP), Hospitality Awards, Malibu Cola<br>**Place:** Gym, #Woonkamer, Het Podium, De Box, Eendjes Voeren, De Daken, Silverstone, Obby #1, Instant Dining, Youri's Woonkamer | 20 | Links voor (new Place); new Place for attacks that roll dice | attack.js, costs.js, damage.js, piecies-2.js, piecies-3.js, piecies.js, sets-piecies.js, sets.js, setup.js, substance-ticks.js | One handler. The friend, the type and the amount are parameters. |
| `DAMAGE_UP_IF` | If [condition]: +X. | **Attack:** Op Slot, World Record Run, Zwoele Ming Power (attack)<br>**Ability:** Alyssa, The Bulldozer, FPS West, FPS Coert<br>**While attached:** Perfect stepchart (every die is 4+) | 8 |  | attack-2.js, damage.js, react.js, sets-piecies.js, sets.js | Ironman is a plain 50 since the kits. |
| `DAMAGE_UP_PER` | +X for each [thing] (max +Y). | **Piecie:** Boosterpekkie (the top 3 cards)<br>**Attack:** Crescendo, Proefwerk (each card in your hand), Aloha Tech Support (each extra Energy)<br>**Place:** Terras Aad (each tool attached) | 4 |  | actions.js, attack.js, damage.js, react.js, sets-attacks.js |  |
| `DAMAGE_DOWN` | [who] takes X less damage from attacks. | **While attached:** Bowie & Stormey, ViannaPoes, Katten & Vogels, Ming's Daggoe, Tony, Coert's Bong, Señor West's Sombrero, Headset (FPS Coert and FPS West)<br>**Place:** Rugby Training, De Cockpit, Obby keuken, Obby #2<br>**Ability:** Michelle, Iron Tuk<br>**One attack or one turn:** Laat me chillen!, Blaze Grenade, Boxing Gloves (after its attack) | 15 |  | damage.js, piecies-2.js, piecies.js, sets-snelle.js, sets.js | The five pets are one effect with a different friend each. |
| `PREVENT` | [who] takes no damage from [source]. | **Card:** The Protector, Zo is Natuur, Toploader, Afblijven!, Nog Niet Klaar (and it heals 60)<br>**Ability:** Over Alle Daken (your Active), Ronald, Dr. Phil-osoof (your Bank) | 7 |  | attack.js, core.js, damage.js, piecies-2.js, piecies-4.js, piecies.js, react.js, sets.js |  |
| `REDIRECT` | … takes that damage instead. | **Snelle:** The Protector, Bodyguard | 2 |  | attack.js, react.js |  |
| `THORNS` | Put X damage on the attacking Mosje. | **While attached:** Red Rebel (FPS West)<br>**Snelle:** Aansteker | 1 |  | react.js |  |
| `PUT_DAMAGE` | Put X damage on [target]. | **Piecie:** Kleine Taks, Dikke Taks, Warm Kannetje Melk, Baffoe<br>**Ability:** Headshot, Binti Brandt<br>**Attack:** Flank (40 with the tool Sniper)<br>**Tool:** Rugbybal<br>**Special Energy:** Perfect Shot (on de Bank) (their Active)<br>**Place:** Tarkovia (your own Active) | 10 |  | attack.js, damage.js, legal.js, piecies-2.js, piecies-4.js, piecies.js, sets-attacks.js, sets-piecies.js, sets.js | Not an attack: no Weakness, no reductions. |
| `SELF_DAMAGE` | Put X damage on [your own Mosje]. (a price) | **Piecie:** Te Hard Gaan, Sloepoe, Blikje Monsteros, Stripje Bennies<br>**Attack:** Charge!, Tot De Ochtend | 6 |  | attack.js, damage.js, piecies-3.js, piecies-4.js, piecies.js, sets-attacks.js, substance-ticks.js | Always written after the reward on Bench cards. |
| `DAMAGE_SWITCH` | Switch all damage on [your Mosje] with all damage on [their Mosje]. | **Snelle:** Ginyu Scam (your Active and the attacker) | 1 |  | sets-snelle.js (E.ginyu) | New on 2 Jan 2027. Never a Knock Out: 10 HP stays. |
| `KO` | Target 1 opponent Mosje with X HP or less left. It is Knocked Out. | **Piecie:** Harde Didde | 1 |  | piecies.js |  |
| `HP_UP` | It gets +X HP. | **Tool:** Dumbbells, ChestPress, Glute Day | 3 |  | core.js, piecies-2.js |  |
| `NO_WEAKNESS` | It has no Weakness. | **Tool:** Firewall | 1 |  | damage.js, piecies-2.js |  |

## Healing

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `HEAL` | Remove X damage from [target]. | **When attached:** Kannetje Melk, Ronald Kip, Varkenspootjes, Hart van Goud (a Michelle)<br>**Piecie:** Protein Shake, Texas Pizza, Broodje Döner, Chef's Special, Dikke Jonko, Affoe<br>**Snelle:** Thuiszorg, Bijna Welloe, Nog Niet Klaar<br>**Every turn:** Knijpkat, Señor West's Sombrero, Bank Chilling, Perron<br>**Attack:** Butter Landing<br>**Ability:** Alyssa, Fissa Fissa! | 19 |  | actions.js, attack.js, costs.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, piecies.js, sets-attacks.js, sets-piecies.js, sets-snelle.js, sets.js, setup.js | Most-used effect in the game. |
| `HEAL_UP` | … removes X more. | **Place:** Ronnie's Kitchen | 1 |  | costs.js |  |
| `OVER_3_TURNS` | Put this on one of your Mosjes. At the start of your next 3 turns: … Then discard this. | **Substance:** Larry, Stripje Bennies, Grammetje Pieter<br>**Tool:** Malibu Cola | 4 |  | damage.js, piecies-2.js, piecies-3.js, sets.js, substance-ticks.js | RULES.md §8b. |

## Dice

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `GAMBLE` | Roll 1 die. a–b: … c–d: … | **Piecie:** Kan het?!, Dobbeltje, Baffoe<br>**Attack:** Scroll Gokken<br>**Ability:** Tuk, The Healing Spirit, Jisca, The Maestro, Dikke Beat Maken<br>**Over 3 turns:** Larry, Grammetje Pieter | 10 |  | attack.js, damage.js, legal.js, piecies-3.js, piecies.js, sets-abilities.js, sets-piecies.js, sets-snelle.js, setup.js, substance-ticks.js | One layout for every roll: ranges first, result after the colon. The results are other effects from this list. |
| `DOUBLE_OR_NOTHING` | You may roll 1 die, up to 2 times. 4+: double this damage. 3 or lower: this attack does 0 and you stop. | **Attack:** Dubbel of Niks | 1 |  | attack-2.js, damage.js | Gandalf, 25 Dec 2026. Only the printed damage doubles; boosts go on top. |
| `DIE_AS` | Each 3 you roll counts as a 4. | **Ability:** Jeffrey, The Silent Gambler (Shady Dice) | 1 |  | react.js (E.shadyDice) | Gandalf, 25 Dec 2026. All your dice, also while he is on de Bank. Two of him do the same as one. |
| `DICE_ATTACK` | Roll N dice. X damage for each 4+. | **For each 4+:** Hocus Pocus, Wild Card, Stepchart (Chris, The Beatmaker)<br>**All or nothing:** Drop de Beat<br>**Keep rolling:** Full Combo | 5 |  | attack-2.js, damage.js, piecies-4.js, react.js, sets-attacks.js, sets-piecies.js | Hocus Pocus, Wild Card and Stepchart are the same attack on three Mosjes (30 for each 4+ since the kits). |
| `REROLL` | Roll 1 of those dice again. | **Ability:** DJ 80/20, The Lucky Mixer<br>**Snelle:** Lucky Cóin | 2 |  | piecies-2.js, react.js, sets-snelle.js |  |
| `REROLL_OPP` | They roll all of them again. | **Snelle:** Je Weet Niet | 1 |  | react.js |  |
| `DIE_SET` | 1 of those dice counts as a 6. | **Tool:** Draaitafels (1 die)<br>**Piecie:** Dubbele Dosis (every die) | 2 |  | damage.js (E.sixes), react.js | New on 24 Dec. |

## Cards

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `DRAW` | Draw X. | **Piecie:** Pot of Weed, Track Highscore, Dikke Taks, Blikje Monsteros<br>**Attack:** Overhoren<br>**Ability:** Youri, The Speedrunner, Jisca, The Maestro, Dikke Beat Maken, Checklist<br>**Tool:** Dancepad, Youri's Beta<br>**Snelle:** Ff Haaltje Nemen, Kanji Flashcards<br>**Place:** Pre-order Market<br>**Over 3 turns:** Larry, Stripje Bennies | 17 |  | actions.js, attack.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, react.js, sets-abilities.js, sets-attacks.js, sets-piecies.js, sets-snelle.js, sets.js, substance-ticks.js | Second most-used effect. |
| `LOOT` | Discard 1 card. If you do, draw 1. | **Ability:** Cless, The Teacher<br>**Place:** Punto Banco | 2 |  | sets-abilities.js, sets.js |  |
| `TUTOR` | Search your deck for a [card], show it and put it into your hand. Shuffle your deck. | **To your hand:** Mouse, Keyboard, Zwoele Ming Power, Airdrop (a tool, when attached), Dikke Jonko, Affoe, Even Prepjes (ability)<br>**Any card, not shown:** MagicPrompt<br>**Attached straight away:** Sleuteltje Bijmaken (ability)<br>**Played straight away:** Gandoe, The Cloude Wizard (a Place) | 9 | new Piecie (up to 2 Basic Energy) | effects-lib.js (FX.search, FX.toolFromDeck) | Mouse and Keyboard have the same text. |
| `SCRY` | Look at the top X cards of your deck. Put them back in any order. | **Put back in any order:** Stepchart (Chris, Widestance; ability)<br>**Top card, may go to the bottom:** Homeschool, Minimap (tool, once during your turn)<br>**Keep 3 of the top 5:** Pakje Openen (ability)<br>**Show and count:** Boosterpekkie | 5 |  | attack-2.js, attack.js, damage.js, react.js, sets-abilities.js, sets-attacks.js, sets-piecies.js, sets.js |  |
| `PEEK_HAND` | Look at your opponent’s hand. | **Attack:** Bluf<br>**Piecie:** Night Vision, Chef's Special | 3 |  | attack.js, piecies-4.js, react.js, sets-piecies.js |  |
| `DISCARD_OPP` | Your opponent discards X cards from their hand. | **Piecie:** Stookerino, Jantje jantje jantje..., Roast-boekje, Tikker (both players) | 3 |  | piecies-2.js, sets-piecies.js | Who chooses is a parameter: they, you, or random. |
| `RECYCLE` | Put 1 [card] from your discard pile into your hand. | **Piecie:** TemPiecie | 1 |  | piecies-2.js |  |

## Energy

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `ENERGY_BACK` | Attach 1 Basic Energy from your discard pile to [target]. | **Attack:** Aloha Tech Support, Grinden<br>**When attached:** Late Night clicks, Tezloezoe (up to 2) | 4 |  | effects-lib.js (FX.energyBack) |  |
| `ENERGY_DROP` | Discard 1 Energy from this Mosje. (a price) | **Attack:** Lichten Uit, Vol Gas, Bossen, Hoogste Level<br>**Switched off for a Jeffrey:** Autoclicker (tool)<br>**Switched off for a Gandoe:** De Box (Place) | 6 |  | attack.js, piecies-4.js | The "big hit, expensive price" pattern. |
| `ENERGY_STRIP` | Discard 1 Energy from your opponent’s Active. | **Piecie:** Bong Hit Demolition (or destroy a tool) | 1 |  | effects-lib.js (FX.energyStrip) |  |
| `ENERGY_DOUBLE` | This counts as 2 Energy. | **Special Energy:** Turblow | 1 |  | costs.js (E.energyN) | New on 24 Dec. Still only pays the "any" part of a cost. |
| `ENERGY_ALL` | This counts as all the Energy for any attack this Mosje makes this turn. (then 1 Energy of any type) | **Special Energy:** 1337 (id elites) | 1 |  | costs.js, sets-abilities.js (e.all) | New on 31 Dec, Gandalf's words. |
| `COST_DOWN` | … costs X less. / … costs 0. | **Attacks:** Shadowboxen (and 10 less damage)<br>**Retreat:** Hawaiishirt, Grip-schoenen, Gekke Vogels, Arcade<br>**Tools:** Jeffrey, The Strongman (ability)<br>**Snelle:** Blensen! | 6 |  | legal.js, piecies-2.js, react.js, sets-snelle.js, sets.js |  |

## Moving and locks

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `SWITCH` | Switch [a Mosje] with one of [its owner’s] Mosjes on de Bank. | **Their Active:** no card now (FX.switchOpp stays)<br>**Place, yours, free:** Circuit Zandvoort (a West in or out)<br>**Snelle:** Bodyguard | 4 | Kom Dan! (new Piecie, the opponent’s Active) | effects-lib.js (FX.switchOpp), attack.js, react.js | Switching the opponent’s Active is new on 24 Dec. |
| `LOCK` | [who] can’t [do this] [for how long]. | **Ability:** ¡Olé! (once during the game)<br>**Attack:** Ongevraagd Advies, Op Slot<br>**Piecie:** Warm Kannetje Melk, Texas Pizza, Redbouleh, Shhh, popo komt!, Lichten Aan! (their whole side, 3 turns)<br>**Tool:** Jeffrey's Plates, AS Val (no Snelle while he attacks)<br>**Place:** Dooie Boel | 10 |  | attack-2.js, attack.js, core.js, damage.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, piecies.js, react.js, sets-attacks.js, sets.js, setup.js | What is locked is a parameter: retreat, attack, one attack, Snelle, Places. |
| `EXTRA_ATTACK` | Your Active may attack twice this turn. | **Piecie:** Redbouleh, Blikje Monsteros | 2 |  | piecies-4.js, piecies.js |  |
| `TOOL_LIMIT` | [Mosje] can hold X tools. | **Ability:** Jeffrey, The Strongman | 1 |  | legal.js |  |

## Interaction

| Effect | Wording | Cards in the live game | Count | Waiting | Coded in today | Note |
|---|---|---|---|---|---|---|
| `CANCEL` | Cancel it. | **Snelle:** Jensen!, Jammertje Gepakt!, Those Eyelashes Tho..., Frenssen!, Blensen! | 5 |  | react.js, sets-snelle.js |  |
| `COPY` | Its effect happens twice. / You get the same. | **Snelle:** Dubbele Temmings, Gevalletje Klakkeloos | 2 |  | sets-snelle.js |  |
| `TOOL_DESTROY` | Destroy 1 tool attached to it. | **Piecie:** Bong Hit Demolition | 1 |  | piecies-2.js |  |
| `TOOL_MOVE` | Move 1 tool attached to it to your Gandoe, The Destroyer. | **Piecie:** De Belt | 1 |  | piecies-2.js |  |
| `PLACE_DESTROY` | Destroy the Place in play. | **Piecie:** Slecht Gezet | 1 |  | effects-lib.js |  |
| `PLACE_REPLACE` | You may play a Place while a Place is in play. Destroy that Place first. | **Ability:** Ming, The Natural (from your hand); Gandoe, The Cloude Wizard (from your deck, for 1 Energy) | 2 |  | legal.js, mosje-abilities.js, effects-lib.js |  |

## One word per action

Gandalf, 24 Dec 2026: "make sure the effects have all universal Action words". Every card text uses the left wording. "Take" is only for damage a Mosje takes from an attack.

| Action | The one wording | Never write |
|---|---|---|
| Take the top card of your deck | Draw 2. | take, grab, pick up, get a card |
| Find a card in your deck | Search your deck for a tool, show it and put it into your hand. Shuffle your deck. | find, fetch, look for, take from your deck, "in your hand" |
| Get a card back from the discard pile | Put 1 Piecie from your discard pile into your hand. | take back, return, recover |
| See cards only you may see | Look at the top 3 cards of your deck. | check, peek, see |
| Let both players see a card | Show it. | reveal, turn over |
| Throw away a card or an Energy | Discard 1 Energy from this Mosje. | throw away, drop, lose, remove |
| Take a tool or a Place out of play | Destroy 1 tool attached to it. | discard, remove, break |
| Take over a tool | Move 1 tool attached to it to your Gandoe, The Destroyer. | take, steal, grab |
| Damage from an effect | Put 30 damage on your opponent’s Active. | deal, do, hit, "it takes 30 damage" |
| More damage from attacks | His attacks do +30. | deal, hit for, gets +30 damage |
| Less damage from attacks | He takes 30 less damage from attacks. | reduce, block, "that attack does 30 less" |
| No damage at all | It takes no damage from that attack. | prevent, ignore, is immune |
| Healing | Remove 30 damage from one of your Mosjes. | heal, restore, "has 30 removed" |
| An Energy or a tool onto a Mosje | Attach to a West. | put on, give, equip |
| A Substance that stays 3 turns | Put this on one of your Mosjes. | attach (it is not a tool) |
| Active and Bank change places | Switch your Active with one of your Mosjes on de Bank. | swap, change, trade |
| Pay to go to de Bank | His retreat costs 0. / His retreat costs 1 less. | "for free", is free |
| Dice | Roll 1 die. / You may roll 1 of those dice again. | throw, reroll, "roll 1 of them again" |
| A choice | Choose one of your Mosjes. | pick, select |
| A Piecie aimed at their Mosje | Target 1 opponent Mosje. | choose, pick |
| You are allowed to | You may … | you can |
| You are not allowed to | It can’t attack during your next turn. | cannot, may not, is unable to |
| Stop a card | Cancel it. | negate, counter, stop |
| A Mosje goes down | It is Knocked Out. | KO, dies, is destroyed, is defeated |
| More HP | He gets +20 HP. | gains, has |

### Fixed names

| Write | Not |
|---|---|
| your Active | your Active Mosje |
| Mosjes on de Bank | Bench, benched Mosjes |
| the Defending Mosje | the defender, the target |
| the attacking Mosje | the attacker |
| one of your Mosjes, one of your opponent’s Mosjes | 1 of your Mosjes |
| digits for counts: 1 tool, Draw 2, 3 dice | one tool, two cards |
| Basic Energy, Special Energy, tool, Place, Piecie, Snelle | item, equipment, location, spell |

## Cards that have exactly the same text today

These are the same effect with the same numbers on more than one card. They are listed so nobody adds a sixth by accident.

| Same text | Cards | Why it stays |
|---|---|---|
| "30×. Roll 3 dice. 30 damage for each 4+." | Wild Card (AZN Cless, The Wild Card), Stepchart (Chris, The Beatmaker) | The kit around each is different (Draaitafels, Glute Day, Perfect stepchart). |
| "90. Discard 1 Energy from this Mosje." | Lichten Uit (Gandoe, The Destroyer), Hoogste Level (Cless, The Grinder) | Different types and different kits. |
| "80. Discard 1 Energy from this Mosje." | Vol Gas (Martin, The Precision Driver), Bossen (Jeffrey, The Maple) | Autoclicker switches the price off for a Jeffrey, De Box for a Gandoe. |

The five pets (Bowie & Stormey, ViannaPoes, Katten & Vogels, Ming's Daggoe, Tony) and the Places that give a type +30 are one effect with a different friend each. That is on purpose.

## Names that are used twice

- **Stepchart** is an attack of Chris, The Beatmaker (dice) and of Chris, Widestance (look at the top 3, an ability).
- **Zwoele Ming Power** is an attack of Ming, The Natural and a Piecie. Gandalf keeps both.
