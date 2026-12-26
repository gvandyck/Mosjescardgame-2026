# MOSJES Bench v2: prototype rules (28 Nov 2026)

> **Exploration, not FINAL.** This is the ruleset for one playtest prototype. It does not replace `Rules (current, 15 Nov)`. Every number is a placeholder. The cards are in `deck.json`, and how they look is in the MOSJES Design System (`card-sheet.html`, `board-phone.html`).

Sources merged here: the Bench Variant Proposal (27 Nov, Energy section from 28 Nov evening), the Bench prototype playtest (Design Brainstorm Handover, 28 Nov) and Gandalf's picks on 28 Nov: one mixed 30-card deck, **Piecie costs paid by discarding attached Energy**, Midnight Glass UI.

## 1. Goal
Knock Out **3** of your opponent's Mosjes. You also win if your opponent's Active is Knocked Out and they have no Mosje on their Bench to move up.

## 2. The board (per player)
- **Active:** 1 Mosje. Only the Active attacks and gets attacked (unless a card says Bench).
- **Bench:** up to **3** Mosjes.
- **Deck**, **discard pile**, **hand**, and a **Knock Out row** with 3 slots. Knocked Out Mosjes go into the **attacker's** Knock Out row.
- **Place:** one shared Place in the middle. It affects both players.

## 3. Setup
1. Both players shuffle their 30-card deck (a copy of the same deck, a mirror match) and draw **7**.
2. No Mosje in hand: show it, shuffle it back, draw 7 again. The opponent may draw 1 extra card each time this happens.
3. Each player puts 1 Mosje face-down as Active and up to 3 on the Bench. Both flip at the same time.
4. A coin flip decides who goes first.

## 4. A turn
1. **Draw 1.** An empty deck means no draw (no deck-out loss in this prototype; log it).
2. **Main**, in any order:
   - **Attach 1 Energy** from your hand to one of your Mosjes (Active or Bench). Once per turn.
   - **Bench Mosjes** from your hand (free), as long as there's room.
   - **Play Piecies**: pay the cost (section 6), do the effect, discard the card. Tools stay attached.
   - **Play 1 Place** (free). Only while no Place is in play: not over your opponent's Place and not over your own, unless an effect says you may (Gandalf, 24 Dec 2026): Ming, The Natural while he is your Active, and Gandoe, The Cloude Wizard with a Place from your deck. That is still your 1 Place for the turn, and the old Place is destroyed first. A Place stays until a card destroys it (Slecht Gezet, or such an effect); it then goes to its owner's discard pile. While Shhh, popo komt! works, no effect can do this.
   - **Retreat** once: discard Energy from your Active equal to its Retreat cost, then switch it with one of your Mosjes on de Bank. Damage and tools stay on both.
   - Use **Abilities**.
3. **Attack** with your Active (optional). **Attacking ends your turn.**
4. End of turn: "this turn" effects end. Place effects that say "at the end of each turn" happen now.

The **first player can't attack on their first turn** (they can still attach Energy and play cards).

## 5. Energy
- **Basic Energy:** Physical, Digital, Creative. No limit per deck.
- **Special Energy** (the friends' favourites) **counts as 1 Energy, but only pays the "any" part of a cost.**  Exception: The Final Update counts as 1 Digital Energy. The typed part needs Basic Energy of that type. Some do something extra when attached, and their friends get more. Deck limit is printed on the card (Kannetje Melk max 4, other Specials max 2).
- **Turblow counts as 2 Energy** (24 Dec 2026): for attacks (only the "any" part), Piecie and Snelle costs, and retreat. It is still 1 card: "discard 1 Energy" takes the whole card, and paying a cost of 1 with it wastes the rest.
- **Attack costs** are printed as pips: `P` `D` `C` = 1 Basic Energy of that type; a white pip = any Energy. Example: Deadlift `P * *` needs 1 Physical + any 2. **Nothing is spent when you attack.**
- Energy stays attached until it's paid away (Piecie or Snelle costs, retreat) or the Mosje leaves play.
- Energy doesn't count toward the tool limit.

## 6. Paying costs (new in this prototype)
- A **Piecie or Snelle cost N** is paid by discarding **N attached Energy from any of your Mosjes** (Active or Bench, any kind). Cost 0 is free.
- The player picks which Energy to discard when more than one choice exists. If there's only one way to pay, pay it automatically.
- You can't play a card you can't pay for: don't offer it.

## 7. Damage
- Damage goes on as counters in steps of 10. A Mosje is **Knocked Out** when its damage ≥ its HP.
- **Order of maths for an attack:** printed damage → + attacker boosts (Te Hard Gaan, Gym, Alyssa) → + Weakness → − defender reductions (Michelle, Bowie & Stormey, The Protector) → minimum 0.
- **Weakness:** Physical beats Digital, Digital beats Creative, Creative beats Physical. If the attacker's type beats the defender's type: **+20**.
- **Dubbel of Niks** (Jeffrey, The Silent Gambler, 25 Dec 2026): only the printed 30 doubles (60, then 120); boosts and Weakness are added after. A miss does 0, boosts included. Dubbele Dosis makes the first of its rolls a sure hit.
- **Shady Dice** (the same Jeffrey, Active or on de Bank): a 3 counts as a 4 on every die that player rolls.
- Damage that a card **puts on** a Mosje (Kleine Taks, Binti Brandt, Headshot, Te Hard Gaan's self-damage) is not an attack: no Weakness, no reductions.
- **Knock Out:** the Mosje goes to the attacker's Knock Out row; its Energy and tools go to its owner's discard pile. The owner moves a benched Mosje up to Active right away (their choice). No Mosje to move up = they lose.

## 8. Tools
- Tool Piecies (Bowie & Stormey) attach face-up to a Mosje. Max **2** tools per Mosje (**Jeffrey 3**), of which max **1 Pet** (decided 1 Dec).
- **De Belt (26 Dec 2026):** a tool, cost 1, or 0 on a Gandoe. The wearer takes half damage from attacks: worked out last (after Weakness and every reduction, before The Protector), rounded up to the next 10. Two belts on one Mosje work once.
- Tools stay through retreat and go to the discard pile when the Mosje is Knocked Out.

## 8b. Substances that work over 3 turns (19 Dec 2026)
- **Larry, Stripje Bennies, Grammetje Pieter** go onto one of your Mosjes in their own spot (not a tool: no tool limit, Bong Hit Demolition can't hit them). **Malibu Cola** is a tool. (Dikke Jonko was a Special Energy here until 20 Dec 2026; now a one-off Piecie, see 8c.)
- At the **start of each of your next 3 turns** (after your draw) each one works once, on whatever spot its Mosje is (Active or Bank). Larry and Grammetje roll 1 die each time: DJ 80/20, Draaitafels-style rerolls and Je Weet Niet work on that die like on any dice. The tile shows an hourglass with the turns left.
- After its 3rd turn: Larry, Stripje and Grammetje go to the discard pile; Malibu Cola at the end of that turn.
- The Mosje is Knocked Out: all of them go to the discard pile with its Energy and tools. Retreat: they stay.

## 8c. Doorroken: one joint in three stages (20 Dec 2026)
- **Dikke Jonko** (cost 2): Remove 40 damage from one of your Mosjes. Search your deck for an Affoe and put it in your hand. Shuffle your deck.
- **Affoe** (cost 1): Remove 20 damage from one of your Mosjes. Search your deck for a Straffoe and put it in your hand. Shuffle your deck.
- **Straffoe** (cost 0): Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 10 damage from one of your Mosjes.
- Anyone can play them (no friend rule). Each is a one-off Piecie · Substance, max 2 per deck. The deck search shows only the named card; none left = nothing found, the deck is still shuffled.
- Baffoe (from the 15 Dec "Blunt Set" plan) is dropped; it was never built.

## 8d. Ordering (26 Dec 2026)
- **Thuisbezorgd (TBZ)** (cost 2): pick up to 2 cards from your deck and show them. They are set aside and come into your hand at the start of your next turn, before your draw. Nothing can stop them on the way, also not a Knock Out. The deck is shuffled when you order. Dubbele Temmings gives a second order.

## 9. Snelle (reactions)
- Played from the hand **on the opponent's turn**, at the moment the card says. Pay the cost the same way (section 6).
- In hot-seat: when a Snelle is legal, show the pass cover, then a **"Respond?"** box with the playable Snelle plus **Pass**. Vs the bot: the bot uses The Protector when the attack would Knock Out its Mosje.
- One Snelle per trigger. No chains in this prototype, except a Snelle that answers a Snelle (9 Dec 2026: Those Eyelashes Tho...,
  Frenssen!, Blensen!): the answer is resolved first and cancels the Snelle right below it.
- Some Snelle are played on **your own** turn, at the moment the card says (9 Dec 2026: Lucky Cóin, Dubbele Temmings).
- **Set cards (9 Dec 2026):** a set card works only for its friend ("Attach to a Gandoe", "Play only with a Gandoe in play"):
  any Mosje with that friend tag (DJ 80/20 is a Gandoe, Tuk a Michelle, Martin and FPS West are Wests).

- **Laat me chillen! stacks (15 Dec 2026):** every copy played in the same turn takes off another 20 (2 copies = 40 less damage per
  attack during the opponent's next turn). It doesn't carry over to later turns.
- **Loose cards of 24 Dec 2026:** Nog Niet Klaar: your Active takes no damage from that attack and 60 damage is removed from it. Warm Kannetje Melk: their Active can't attack at all during their next turn (retreating ends it, like ¡Olé!). Dubbele Dosis: every die of the next attack roll counts as a 6, so nobody can roll again.

## 10. Abilities
- **Jeffrey, The Strongman:** can hold 3 tools, and tools his player attaches to him cost 0 (24 Dec 2026).
- **Michelle, Iron Tuk:** she and your Gandoes (DJ 80/20 too) take 10 less damage from attacks while she is in play, Active or on de Bank; two Iron Tuks still give 10, not 20 (19 Dec 2026). Her Ironman is a plain 50 since the kits of 24 Dec 2026.
- **Alyssa:** while she has 50+ damage, Charge! does +40 (always on).
- **Youri:** once during your turn, while he's on your Bench: draw 1 (a button on his tile).
- **Tuk, The Healing Spirit (24 Dec 2026):** Kattenknuffel, once during your turn, Active or on de Bank: pick one of your Mosjes (Tuk too) and roll 1 die. 1–3: remove 10 damage. 4+: remove 30.
- **FPS West + FPS Coert (19 Dec 2026):** FPS West's attacks do +30 while you have a Coert in play (was +10); FPS Coert's Headshot puts 50 instead of 30 while you have a West in play.
- **Abilities from de Bank (Gandalf, 25 Dec 2026):** Mosjes with weak attacks work from de Bank. Each of these is once during your turn, only while that Mosje is on de Bank, and costs 1 Energy of any kind from that Mosje (a Turblow pays it whole):
  - Coert, KasteLuck, Pakje Openen: 2 of the top 5 cards into your hand, the rest on the bottom. Not again during your next turn (that Coert).
  - Flightsim Coert, Checklist: draw 2. FPS Coert, Headshot: 30 damage on their Active, 50 with a West in play. Binti, Binti Brandt: 40 damage on any of their Mosjes.
  - Parkour West, Over Alle Daken: roll 1 die, 4+: your Active takes no damage from attacks during their next turn.
  - Martin, Señor West, ¡Olé!: costs nothing, but once during the game for the player, also with two Martins. Their Active can't attack during their next turn; leaving the Active spot ends it.
- **Tanks (25 Dec 2026):** Coert, The Hawaiian Tech Savant and Ronald, Dr. Phil-osoof have 140 HP and retreat 2. Coert's Aloha Tech Support does 20, +20 for each Energy on him above the 2 it costs, with no maximum; Turblow counts as 2 (Gandalf, 26 Dec 2026). While Ronald is the Active, the opponent can't put damage on his Bank with an attack, ability or Piecie. A Knock Out by Harde Didde is not damage and still works, and your own cards still hurt your own Bank.
- **Coert's kit (25 Dec 2026):** Boosterpekkie shows the top 3: +30 for each Mosje or Special Energy, this turn, for the Mosje that is Active when it is played. Tezloezoe gives up to 2 Basic Energy back, once, when it goes on; the Energy that paid for it counts. Señor West's Sombrero also removes 20 damage at the end of your turn.

- **Aad, The Master Key (24 Dec 2026):** Sleuteltje Bijmaken, once during your turn, Active or on de Bank: search your deck for a tool and attach it to one of your Mosjes.
- **Chris, The Beatmaker (24 Dec 2026):** Dikke Beat Maken, once during your turn, Active or on de Bank: roll 1 die, 4+ draws 1.
- **Chris, Widestance (24 Dec 2026):** Stepchart, once during your turn, Active or on de Bank: look at the top 3 cards of your deck and put them back in any order.
- **Texas Pizza (24 Dec 2026):** the Mosje that eats can't attack this turn, also when it eats on de Bank and moves up later in the turn.
- **Ronald, The Master Chef (24 Dec 2026):** Even Prepjes, once during your turn, Active or on de Bank: search your deck for a Ronald Kip or Kannetje Melk, show it and put it into your hand.

- **Ming's Daggoe (26 Dec 2026):** on a Ming on de Bank it also makes him a good host: your Active Ronald loses 20 damage at the end of your turn, for each such Daggoe. Ming's own ability is only the Place one.

## 11. Places in this deck
- **Gym:** attacks by Physical Mosjes do +30.
- **Arcade:** once during each player's turn, a Digital Mosje's retreat costs 0.
- **Bank Chilling:** at the end of each turn, remove 30 damage from every Benched Mosje (both players).

- **Circuit Zandvoort (24 Dec 2026):** during your turn you may switch your Active with a Mosje on de Bank for free, as often as you like, if one of the two is a West. It is a switch, not your retreat: you can still retreat once, and "can't retreat" doesn't stop it. Youri's Beta draws at most once per turn.
- **Dog Training Class (26 Dec 2026):** attacks by a Ming do +60, and Ming's Daggoe takes 60 off instead of 30 while it is on a Ming. On another Mosje it still takes 20 off.
- **The Final Update (26 Dec 2026):** Special Energy, only on a Youri. Attached to him on de Bank, he may switch with your Active. It is not a retreat: it costs nothing, you can still retreat, and he counts as moved up this turn. It counts as 1 Digital Energy, so it also pays the Digital part of an attack; for cards that look for Basic Energy it is still a Special Energy.
- **Terras Aad (24 Dec 2026):** attacks by an Aad do +20 for each tool attached to him.

## 12. Why these rules (fixes from the first Bench playtest)
| Problem seen | Fix in v2 |
|---|---|
| Free, stackable heals undid every attack | Most heals are now Special Energy, so you get at most **1 heal per turn** (1 attach). Kan het?! is a gamble. |
| A 20-damage attack hit for 70–90 with stacked boosts | Only **Te Hard Gaan** (+40 since 18 Dec, costs 10 self-damage) and **Gym** (+30 since 18 Dec) boost. No other stacking. |
| Draw emptied a 16-card deck by turn 4 | **30 cards**. Youri draws only from the Bench. |
| The Bench was a waiting room (0 retreats) | Bench damage (Kleine Taks, Binti), Bench Energy (Coert), Bench healing (Bank Chilling), free Digital retreat (Arcade) and Youri's +30 after moving up all make the Bench and retreating matter. |
| Players lost track of whose turn it was | Turn banner, a recap of the opponent's last turn, and an attack preview with the maths (see `board-phone.html`). |

## 13. Watch in the playtest
- Michelle + Bowie & Stormey takes 40 less (10 + 30 since 18 Dec): too tanky?
- Is Hocus Pocus (3 dice, 20 per 4+) fun or too swingy?
- Does paying Piecies with Energy feel too slow, or is it a good choice?
- Is 12 Energy in 30 cards right (dead hands vs flooding)?
- Is the Bench used now? Count retreats per game.
