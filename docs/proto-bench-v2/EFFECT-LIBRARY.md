# Bench v2: effect library

**One row per effect in the live game.** Every card, attack and ability that does the same thing is listed on the same row, so we can see which cards share an effect and code each effect once.

- Made on 24 Dec 2026 from the live card texts (`prototypes/bench-v2/js/deck.js` at `85787e68`): 149 cards, 43 effects.
- It has the same shape as the older list for the Obby 2.0 game, `docs/obby-2.0/effect-library.md`. That one is about MP and Quests and does not fit Bench v2. The Bench Wording List of 1 Dec is not in the repository.
- The column "Kit plan" shows where the plan of 24 Dec adds a card to an effect (`docs/proto-bench-v2/KITS-PLAN-24-dec-2026.md`). Those are not built yet.

## How to use it

1. **Writing a card:** find the effect here first and copy its wording. Only the numbers, the friend and the timing change.
2. **A card that fits no row** is a new effect. Add a row for it here in the same commit as the card.
3. **Coding a card:** one effect should be one function that takes its numbers and its target as parameters. The column "Coded in today" shows where the effect's cards are handled now; an effect spread over many files is the first one to pull together.
4. **A card with two effects** is listed on both rows.

## Damage

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `DAMAGE_UP` | [who]’s attacks do +X. | **This turn:** Te Hard Gaan, Super Saiyan Mos, Sloepoe, Dobbeltje, Ronald's Fles Fireman, Scroll Gokken<br>**While attached:** Koksmes, Yoke & Pedals, Boxing Gloves, Racestuur, Jeffrey's Plates, Shadowboxen, Malibu Cola<br>**Place:** Gym, #Woonkamer, Het Podium, De Box, Eendjes Voeren, De Daken, Silverstone, Obby #1, Youri's Woonkamer | 22 | Links voor (new Place); new Place for attacks that roll dice | attack.js, costs.js, damage.js, piecies-2.js, piecies-3.js, piecies.js, sets-piecies.js, sets.js, setup.js, substance-ticks.js | One handler. The friend, the type and the amount are parameters. |
| `DAMAGE_UP_IF` | If [condition]: +X. | **Attack:** Ironman, Op Slot, World Record Run, Zwoele Ming Power (attack)<br>**Ability:** Alyssa, The Bulldozer, FPS West, FPS Coert | 7 | ¡Olé! (the Defending Mosje has 3 or more Energy); Perfect stepchart (every die is 4+) | attack-2.js, damage.js, react.js, sets-piecies.js, sets.js | Ironman loses its condition in the kit plan. |
| `DAMAGE_UP_PER` | +X for each [thing] (max +Y). | **Attack:** Crescendo, God Pack | 2 | Terras Aad (each tool attached); Proefwerk (each card in your hand) | actions.js, attack.js, damage.js, react.js, sets-attacks.js |  |
| `DAMAGE_DOWN` | [who] takes X less damage from attacks. | **While attached:** Bowie & Stormey, ViannaPoes, Katten & Vogels, Ming's Daggoe, Tony, Coert's Bong, Señor West's Sombrero<br>**Place:** Rugby Training, De Cockpit, Obby keuken, Obby #2<br>**Ability:** Michelle, Iron Tuk<br>**One attack or one turn:** Laat me chillen!, Blaze Grenade | 14 |  | damage.js, piecies-2.js, piecies.js, sets-snelle.js, sets.js | The five pets are one effect with a different friend each. |
| `PREVENT` | [who] takes no damage from [source]. | **Card:** The Protector, Zo is Natuur, Toploader, Afblijven!<br>**Attack:** Over Alle Daken | 5 | Nog Niet Klaar (and it heals 60) | attack.js, core.js, damage.js, piecies-2.js, piecies-4.js, piecies.js, react.js, sets.js |  |
| `REDIRECT` | … takes that damage instead. | **Snelle:** The Protector, Bodyguard | 2 |  | attack.js, react.js |  |
| `THORNS` | Put X damage on the attacking Mosje. | **Snelle:** Aansteker | 1 |  | react.js |  |
| `SAVE` | It stays in play with X HP left. | **Snelle:** Nog Niet Klaar | 1 |  | react.js | Nog Niet Klaar moves to PREVENT in the plan. |
| `PUT_DAMAGE` | Put X damage on [target]. | **Piecie:** Kleine Taks, Dikke Taks, Warm Kannetje Melk, Straffoe<br>**Attack:** Headshot, Binti Brandt, Flank<br>**Tool:** Rugbybal | 8 |  | attack.js, damage.js, legal.js, piecies-2.js, piecies-4.js, piecies.js, sets-attacks.js, sets-piecies.js, sets.js | Not an attack: no Weakness, no reductions. |
| `SELF_DAMAGE` | Put X damage on [your own Mosje]. (a price) | **Piecie:** Te Hard Gaan, Sloepoe, Blikje Monsteros, Stripje Bennies<br>**Attack:** Charge!, Tot De Ochtend | 6 |  | attack.js, damage.js, piecies-3.js, piecies-4.js, piecies.js, sets-attacks.js, substance-ticks.js | Always written after the reward on Bench cards. |
| `KO` | Target 1 opponent Mosje with X HP or less left. It is Knocked Out. | **Piecie:** Harde Didde | 1 |  | piecies.js |  |
| `HP_UP` | It gets +X HP. | **Tool:** Dumbbells, ChestPress | 2 |  | core.js, piecies-2.js |  |
| `NO_WEAKNESS` | It has no Weakness. | **Tool:** Firewall | 1 |  | damage.js, piecies-2.js |  |

## Healing

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `HEAL` | Remove X damage from [target]. | **When attached:** Kannetje Melk, Ronald Kip, Varkenspootjes<br>**Piecie:** Protein Shake, Texas Pizza, Tikker, Broodje Döner, Chef's Special, Dikke Jonko, Affoe<br>**Snelle:** Thuiszorg, Bijna Welloe<br>**Every turn:** Knijpkat, Bank Chilling, Perron<br>**Attack:** Siësta, Butter Landing<br>**Ability:** Alyssa, Fissa Fissa! | 18 |  | actions.js, attack.js, costs.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, piecies.js, sets-attacks.js, sets-piecies.js, sets-snelle.js, sets.js, setup.js | Most-used effect in the game. |
| `HEAL_UP` | … removes X more. | **Place:** Ronnie's Kitchen | 1 |  | costs.js |  |
| `OVER_3_TURNS` | Put this on one of your Mosjes. At the start of your next 3 turns: … Then discard this. | **Substance:** Larry, Stripje Bennies, Grammetje Pieter<br>**Tool:** Malibu Cola | 4 |  | damage.js, piecies-2.js, piecies-3.js, sets.js, substance-ticks.js | RULES.md §8b. |

## Dice

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `GAMBLE` | Roll 1 die. a–b: … c–d: … | **Piecie:** Kan het?!, Dobbeltje, Straffoe, Boosterpekkie<br>**Attack:** Scroll Gokken, Over Alle Daken, Dubbel of Niks<br>**Ability:** Tuk, The Healing Spirit, Jisca, The Maestro<br>**Over 3 turns:** Larry, Grammetje Pieter | 11 | Beatje Maken (ability: 4+ draws 1) | attack.js, damage.js, legal.js, piecies-3.js, piecies.js, sets-abilities.js, sets-piecies.js, sets-snelle.js, setup.js, substance-ticks.js | One layout for every roll: ranges first, result after the colon. The results are other effects from this list. |
| `DICE_ATTACK` | Roll N dice. X damage for each 4+. | **For each 4+:** Hocus Pocus, Wild Card, Stepchart (Chris, The Beatmaker)<br>**All or nothing:** Drop de Beat<br>**Keep rolling:** Full Combo | 5 |  | attack-2.js, damage.js, piecies-4.js, react.js, sets-attacks.js, sets-piecies.js | Hocus Pocus, Wild Card and Stepchart are the same attack on three Mosjes. |
| `REROLL` | Roll 1 of those dice again. | **Ability:** DJ 80/20, The Lucky Mixer<br>**Tool:** Draaitafels<br>**Snelle:** Lucky Cóin | 3 |  | piecies-2.js, react.js, sets-snelle.js | Draaitafels moves to DIE_SET in the kit plan. |
| `REROLL_OPP` | They roll all of them again. | **Snelle:** Je Weet Niet | 1 |  | react.js |  |
| `DIE_PLUS` | Add X to every die in your next attack roll. | **Piecie:** Dubbele Dosis | 1 |  | piecies-4.js | Dubbele Dosis moves to DIE_SET in the plan. |
| `DIE_SET` | 1 of those dice counts as a 6. | none yet | 0 | Draaitafels (1 die); Dubbele Dosis (every die) | (not built) | New on 24 Dec. |

## Cards

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `DRAW` | Draw X. | **Piecie:** Pot of Weed, Track Highscore, Boosterpekkie, Dikke Taks, Blikje Monsteros<br>**Attack:** Checklist, Beatje Maken, Pakje Openen, Overhoren<br>**Ability:** Youri, The Speedrunner, Jisca, The Maestro<br>**When attached:** Late Night clicks<br>**Tool:** Dancepad, Youri's Beta, Autoclicker<br>**Snelle:** Ff Haaltje Nemen, Kanji Flashcards<br>**Place:** Pre-order Market<br>**Over 3 turns:** Larry, Stripje Bennies | 20 | Checklist (ability) | actions.js, attack.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, react.js, sets-abilities.js, sets-attacks.js, sets-piecies.js, sets-snelle.js, sets.js, substance-ticks.js | Second most-used effect. |
| `LOOT` | Discard 1 card. If you do, draw 1. | **Ability:** Cless, The Teacher<br>**Place:** Punto Banco | 2 |  | sets-abilities.js, sets.js |  |
| `TUTOR` | Search your deck for a [card], show it and put it into your hand. Shuffle your deck. | **To your hand:** Mouse, Keyboard, MagicPrompt, Zwoele Ming Power (Piecie), Dikke Jonko, Affoe<br>**Attached straight away:** Even Prepjes, Sleuteltje Bijmaken, Turblow | 9 | MagicPrompt (any card); Sleuteltje Bijmaken (ability); Even Prepjes (ability, to your hand); new Piecie (up to 2 Basic Energy) | attack-2.js, attack.js, piecies-2.js, sets-abilities.js, sets-piecies.js, sets.js | Mouse and Keyboard have the same text. |
| `SCRY` | Look at the top X cards of your deck. Put them back in any order. | **Put back in any order:** Stepchart (Chris, Widestance), Minimap<br>**Top card, may move or take it:** Homeschool, Coert, KasteLuck<br>**Show and count:** God Pack | 5 | Stepchart (Chris, Widestance) (ability); Pakje Openen (keep 1 of the top 3) | attack-2.js, attack.js, damage.js, react.js, sets-abilities.js, sets-attacks.js, sets-piecies.js, sets.js | Minimap leaves this effect in the kit plan. |
| `PEEK_HAND` | Look at your opponent’s hand. | **Attack:** Bluf<br>**Piecie:** Night Vision, Chef's Special | 3 |  | attack.js, piecies-4.js, react.js, sets-piecies.js |  |
| `DISCARD_OPP` | Your opponent discards X cards from their hand. | **Piecie:** Stookerino, Jantje Jantje..., Roast-boekje | 3 |  | piecies-2.js, sets-piecies.js | Who chooses is a parameter: they, you, or random. |
| `RECYCLE` | Put 1 [card] from your discard pile into your hand. | **Piecie:** TemPiecie | 1 |  | piecies-2.js |  |

## Energy

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `ENERGY_BACK` | Attach 1 Basic Energy from your discard pile to [target]. | **Attack:** Aloha Tech Support, Grinden<br>**Tool:** Tezloezoe | 3 | Late Night clicks (when attached) | attack.js, legal.js, piecies-2.js, sets-abilities.js |  |
| `ENERGY_DROP` | Discard 1 Energy from this Mosje. (a price) | **Attack:** Lichten Uit, Vol Gas, Bossen, Hoogste Level | 4 | Autoclicker switches it off for a Jeffrey | attack.js, piecies-4.js | The "big hit, expensive price" pattern. |
| `ENERGY_STRIP` | Discard 1 Energy from your opponent’s Active. | **Attack:** Dubbel of Niks | 1 | Bong Hit Demolition (or destroy a tool) | attack.js, damage.js |  |
| `ENERGY_DOUBLE` | This counts as 2 Energy. | none yet | 0 | Turblow | (not built) | New on 24 Dec. Still only pays the "any" part of a cost. |
| `COST_DOWN` | … costs X less. / … costs 0. | **Retreat:** Hawaiishirt, Grip-schoenen, Perfect stepchart, Gekke Vogels, Arcade, Circuit Zandvoort<br>**Tools:** Terras Aad<br>**Snelle:** Blensen! | 8 | Jeffrey, The Strongman (tools on him cost 0) | legal.js, piecies-2.js, react.js, sets-snelle.js, sets.js | Perfect stepchart and Terras Aad leave this effect in the kit plan. |

## Moving and locks

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `SWITCH` | Switch [a Mosje] with one of [its owner’s] Mosjes on de Bank. | **Attack:** Muurtje Over<br>**Snelle:** Bodyguard | 2 | Minimap (the opponent’s Active); Kom Dan! (new Piecie, the opponent’s Active) | attack.js, legal.js, react.js, sets.js | Switching the opponent’s Active is new on 24 Dec. |
| `LOCK` | [who] can’t [do this] [for how long]. | **Attack:** Ongevraagd Advies, ¡Olé!, Op Slot<br>**Piecie:** Warm Kannetje Melk, Tikker, Redbouleh, Shhh, popo komt!<br>**Tool:** Jeffrey's Plates<br>**Place:** Dooie Boel | 9 | Warm Kannetje Melk (can’t attack at all) | attack-2.js, attack.js, core.js, damage.js, legal.js, piecies-2.js, piecies-3.js, piecies-4.js, piecies.js, react.js, sets-attacks.js, sets.js, setup.js | What is locked is a parameter: retreat, attack, one attack, Snelle, Places. |
| `EXTRA_ATTACK` | Your Active may attack twice this turn. | **Piecie:** Redbouleh, Blikje Monsteros | 2 |  | piecies-4.js, piecies.js |  |
| `TOOL_LIMIT` | [Mosje] can hold X tools. | **Ability:** Jeffrey, The Strongman | 1 |  | legal.js |  |

## Interaction

| Effect | Wording | Cards in the live game | Count | Kit plan (24 Dec) | Coded in today | Note |
|---|---|---|---|---|---|---|
| `CANCEL` | Cancel it. | **Snelle:** Jensen!, Jammertje Gepakt!, Those Eyelashes Tho..., Frenssen!, Blensen! | 5 |  | react.js, sets-snelle.js |  |
| `COPY` | Its effect happens twice. / You get the same. | **Snelle:** Dubbele Temmings, Gevalletje Klakkeloos | 2 |  | sets-snelle.js |  |
| `TOOL_DESTROY` | Destroy 1 tool attached to it. | **Piecie:** Bong Hit Demolition | 1 |  | piecies-2.js |  |
| `TOOL_MOVE` | Move 1 tool attached to it to one of your Mosjes. | **Piecie:** De Belt | 1 |  | piecies-2.js |  |
| `PLACE_DESTROY` | Destroy the Place in play. | **Piecie:** Slecht Gezet | 1 |  | piecies.js |  |

## Cards that have exactly the same text today

These are the same effect with the same numbers on more than one card. They are listed so nobody adds a sixth by accident.

| Same text | Cards | In the kit plan |
|---|---|---|
| "20×: Roll 3 dice. 20 damage for each 4+." | Hocus Pocus (Gandoe, The Cloude Wizard), Wild Card (AZN Cless, The Wild Card), Stepchart (Chris, The Beatmaker) | All three go to 30 for each 4+. They stay the same attack; the kit around each is different (Draaitafels, ChestPress, Perfect stepchart). |
| "Draw 2." as an attack with no damage | Checklist (Flightsim Coert), Beatje Maken (Chris, The Beatmaker), Pakje Openen (Coert, KasteLuck) | All three change, each to something else. |
| "90. Discard 1 Energy from this Mosje." | Lichten Uit (Gandoe, The Destroyer), Hoogste Level (Cless, The Grinder) | No change. Different types and different kits. |
| "80. Discard 1 Energy from this Mosje." | Vol Gas (Martin, The Precision Driver), Bossen (Jeffrey, The Maple) | No change. Autoclicker switches the price off for a Jeffrey. |
| "Search your deck for a Digital Mosje, show it and put it into your hand. Shuffle your deck." | Mouse, Keyboard | No change. They sit in two different kits (FPS Coert and Gandoe, The Cloude Wizard). |

The five pets (Bowie & Stormey, ViannaPoes, Katten & Vogels, Ming's Daggoe, Tony) and the Places that give a type +30 are one effect with a different friend each. That is on purpose.

## Same effect, different words today

The live cards say the same thing in more than one way. New and changed cards use the first wording of each line. The other cards keep their text until Gandalf says otherwise.

| Effect | Use this | Also on live cards |
|---|---|---|
| Search | "show it and put it into your hand" | "put it in your hand" (Dikke Jonko, Affoe) |
| Bank damage | "one of your opponent's Mosjes on de Bank" | "1 of your opponent's Mosjes on de Bank" (Headshot, Flank, Rugbybal). Headshot and Flank change to "one of" in the kit plan. |
| Tool text | "Attach to a West. His attacks do +30." | "Attach: this Mosje's attacks do +20." (Koksmes, the pets, Dumbbells, Hawaiishirt), "Attach to a Digital Mosje: its attacks do +60." (Yoke & Pedals, Boxing Gloves, Firewall) |
| Attack twice | "Your Active may attack twice this turn." | "This turn, your Active Mosje may attack twice." (Redbouleh) |
| Self damage in a roll | "put 10 damage on it" | "it takes 10 damage" (Kan het?!) |
| No damage | "takes no damage" | "prevent all damage from attacks done to this Mosje" (Over Alle Daken) |
| Reroll | "you may roll 1 of those dice again" | "you can roll 1 of them again" (DJ 80/20), "roll 1 of those dice again" (Lucky Cóin) |
| Free retreat | "His retreat costs 0." | "may retreat a West for free" (Circuit Zandvoort, Arcade) |

## Names that are used twice

- **Stepchart** is an attack of Chris, The Beatmaker (dice) and of Chris, Widestance (look at the top 3). In the kit plan Widestance's becomes an ability with the same name.
- **Zwoele Ming Power** is an attack of Ming, The Natural and a Piecie. Gandalf keeps both.

## Effects that are new in the kit plan

| Effect | Wording | Cards |
|---|---|---|
| `DIE_SET` | 1 of those dice counts as a 6. | Draaitafels; Dubbele Dosis (every die) |
| `ENERGY_DOUBLE` | This counts as 2 Energy. | Turblow |
| `DAMAGE_UP_PER` with a new count | +X for each tool attached / each card in your hand | Terras Aad, Proefwerk |
| `DAMAGE_UP_IF` with a new condition | every die is 4+ / the Defending Mosje has 3 or more Energy | Perfect stepchart, ¡Olé! |
| `ENERGY_DROP` switched off | His attacks don't discard Energy from him. | Autoclicker |
| `SWITCH` on the opponent | Switch your opponent's Active with one of their Mosjes on de Bank. | Minimap, Kom Dan! |
| `COST_DOWN` on tools for one Mosje | Tools you attach to him cost 0. | Jeffrey, The Strongman |
| "Once during your turn" abilities from attacks | (the attack's own effect) | Sleuteltje Bijmaken, Beatje Maken, Stepchart (Widestance), Checklist, Even Prepjes, Siësta |
