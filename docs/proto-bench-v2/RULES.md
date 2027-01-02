# MOSJES Bench v2: prototype rules (28 Nov 2026)

> **Exploration, not FINAL.** This is the ruleset for one playtest prototype. It does not replace `Rules (current, 15 Nov)`. Every number is a placeholder. The cards are in `deck.json`, and how they look is in the MOSJES Design System (`card-sheet.html`, `board-phone.html`).

Sources merged here: the Bench Variant Proposal (27 Nov, Energy section from 28 Nov evening), the Bench prototype playtest (Design Brainstorm Handover, 28 Nov) and Gandalf's picks on 28 Nov: one mixed 30-card deck, **Piecie costs paid by discarding attached Energy**, Midnight Glass UI.

## 1. Goal
Knock Out **3** of your opponent's Mosjes. You also win if your opponent's Active is Knocked Out and they have no Mosje on their Bench to move up.

## 2. The board (per player)
- **Active:** 1 Mosje. Only the Active attacks and gets attacked (unless a card says Bench).
- **Bench:** up to **3** Mosjes.
- **Deck**, **discard pile**, **hand**, and a **Knock Out row** with 3 slots. Knocked Out Mosjes go into the **attacker's** Knock Out row.
- **Place:** each player has one Place slot on their own side. A Place works only for the player whose side it lies on.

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
   - **Play 1 Place** (free), on your own side. Both players can have one Place in play, and each works only for its owner ("Own side only", Gandalf, 2 Jan 2027). Playing a new one over your own destroys your old one. Your opponent's Place stays, unless an effect destroys it: Slecht Gezet, a Place you play while Ming, The Natural is your Active, or the Place that Gandoe, The Cloude Wizard fetches. A destroyed Place goes to its owner's discard pile. While Shhh, popo komt! works, no Place can be played or destroyed.
   - **Retreat** once: discard Energy from your Active equal to its Retreat cost, then switch it with one of your Mosjes on de Bank. Damage and tools stay on both.
   - Use **Abilities**.
3. **Attack** with your Active (optional). **Attacking ends your turn.**
4. End of turn: "this turn" effects end. Place effects that say "at the end of each turn" happen now.

The **first player can't attack on their first turn** (they can still attach Energy and play cards).

## 5. Energy
- **Basic Energy:** Physical, Digital, Creative. No limit per deck.
- **Special Energy** (the friends' favourites) **counts as 1 Energy, but only pays the "any" part of a cost.** The typed part needs Basic Energy of that type. Some do something extra when attached, and their friends get more. Deck limit is printed on the card (Kannetje Melk max 4, other Specials max 2).
- **Turblow counts as 2 Energy** (24 Dec 2026): for attacks (only the "any" part), Piecie and Snelle costs, and retreat. It is still 1 card: "discard 1 Energy" takes the whole card, and paying a cost of 1 with it wastes the rest.
- **Attack costs** are printed as pips: `P` `D` `C` = 1 Basic Energy of that type; a white pip = any Energy. Example: Deadlift `P * *` needs 1 Physical + any 2. **Nothing is spent when you attack.**
- Energy stays attached until it's paid away (Piecie or Snelle costs, retreat) or the Mosje leaves play.
- Energy doesn't count toward the tool limit.

## 6. Paying costs (new in this prototype)
- A **Piecie or Snelle cost N** is paid by discarding **N attached Energy from any of your Mosjes** (Active or Bench, any kind). Cost 0 is free.
- The player picks which Energy to discard when more than one choice exists. If there's only one way to pay, pay it automatically.
- **Discard cost** (Gandalf, 2 Jan 2027): some cards also, or only, cost a card from your hand: "Discard 1 card from your hand to play this." You choose any other card in your hand. With no other card you can't play it. The cost stays paid when the card is cancelled. Dikke Jonko: 1 Energy and 1 card, removes 60 (was 2 Energy, 40). Bodyguard and Thuiszorg: 1 card, no Energy (were 1 Energy).
- You can't play a card you can't pay for: don't offer it.

## 7. Damage
- Damage goes on as counters in steps of 10. A Mosje is **Knocked Out** when its damage ≥ its HP.
- **Order of maths for an attack:** printed damage → + attacker boosts (Te Hard Gaan, Gym, Alyssa) → + Weakness → − defender reductions (Michelle, Bowie & Stormey, The Protector) → minimum 0.
- **Weakness:** Physical beats Digital, Digital beats Creative, Creative beats Physical. If the attacker's type beats the defender's type: **+20**.
- **Dubbel of Niks** (Jeffrey, The Silent Gambler, 25 Dec 2026): only the printed 30 doubles (60, then 120); boosts and Weakness are added after. A miss does 0, boosts included.
- **Shady Dice** (the same Jeffrey, Active or on de Bank): a 3 counts as a 4 on every die that player rolls.
- Damage that a card **puts on** a Mosje (Kleine Taks, Binti Brandt, Headshot, Te Hard Gaan's self-damage) is not an attack: no Weakness, no reductions.
- **Knock Out:** the Mosje goes to the attacker's Knock Out row; its Energy and tools go to its owner's discard pile. The owner moves a benched Mosje up to Active right away (their choice). No Mosje to move up = they lose.

## 8. Tools
- Tool Piecies (Bowie & Stormey) attach face-up to a Mosje. Max **2** tools per Mosje (**Jeffrey 3**), of which max **1 Pet** (decided 1 Dec).
- Tools stay through retreat and go to the discard pile when the Mosje is Knocked Out.

## 8b. Substances that work over 3 turns (19 Dec 2026)
- **Larry, Stripje Bennies, Grammetje Pieter** go onto one of your Mosjes in their own spot (not a tool: no tool limit, Bong Hit Demolition can't hit them). **Malibu Cola** is a tool. (Dikke Jonko was a Special Energy here until 20 Dec 2026; now a one-off Piecie, see 8c.)
- At the **start of each of your next 3 turns** (after your draw) each one works once, on whatever spot its Mosje is (Active or Bank). Larry and Grammetje roll 1 die each time: DJ 80/20, Draaitafels-style rerolls and Je Weet Niet work on that die like on any dice. The tile shows an hourglass with the turns left.
- After its 3rd turn: Larry, Stripje and Grammetje go to the discard pile; Malibu Cola at the end of that turn.
- The Mosje is Knocked Out: all of them go to the discard pile with its Energy and tools. Retreat: they stay.

## 8c. Doorroken: one joint in three stages (20 Dec 2026)
- **Dikke Jonko** (cost 1): Discard 1 card from your hand to play this. Remove 60 damage from one of your Mosjes. Search your deck for an Affoe and put it in your hand. Shuffle your deck.
- **Affoe** (cost 1): Remove 40 damage from one of your Mosjes. Search your deck for a Baffoe and put it in your hand. Shuffle your deck.
- **Baffoe** (cost 0; was Straffoe until 29 Dec 2026): Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 40 damage from one of your Mosjes.
- Anyone can play them (no friend rule). Each is a one-off Piecie · Substance, max 2 per deck. The deck search shows only the named card; none left = nothing found, the deck is still shuffled.
- Baffoe (from the 15 Dec "Blunt Set" plan) is dropped; it was never built.

## 9. Snelle (reactions)
- Played from the hand **on the opponent's turn**, at the moment the card says. Pay the cost the same way (section 6).
- In hot-seat: when a Snelle is legal, show the pass cover, then a **"Respond?"** box with the playable Snelle plus **Pass**. Vs the bot: the bot uses The Protector when the attack would Knock Out its Mosje.
- One Snelle per trigger. No chains in this prototype, except a Snelle that answers a Snelle (9 Dec 2026: Those Eyelashes Tho...,
  Frenssen!, Blensen!): the answer is resolved first and cancels the Snelle right below it.
- **Ginyu Scam** (2 Jan 2027, not live yet): a Snelle, cost 1, 1 per deck. After an attack damages your Active and it is still in play, all damage on it trades places with all damage on the attacker. It never Knocks Out: a Mosje stays at 10 HP. You only get the question when your Active has more damage than the attacker. Their Afblijven! stops it, and so does everything that stops Snelle.
- **Lichten Aan!** (2 Jan 2027, not live yet): a free Piecie, 1 per deck. You see their hand once, and their Mosjes can't attack during their next 3 turns. The lock is on the player, so a retreat or a new Active doesn't help; they can do everything else, and abilities that put damage still work. The card stays in play and goes to your discard pile at the end of their third turn. You can't play a second one while yours is still on. Jensen! cancels it; Dubbele Temmings doesn't double it.
- Some Snelle are played on **your own** turn, at the moment the card says (9 Dec 2026: Lucky Cóin, Dubbele Temmings).
- **Set cards (9 Dec 2026):** a set card works only for its friend ("Attach to a Gandoe", "Play only with a Gandoe in play"):
  any Mosje with that friend tag (DJ 80/20 is a Gandoe, Tuk a Michelle, Martin and FPS West are Wests).

- **Laat me chillen! stacks (15 Dec 2026):** every copy played in the same turn takes off another 20 (2 copies = 40 less damage per
  attack during the opponent's next turn). It doesn't carry over to later turns.
- **Harde Didde:** Knocks Out 1 of their Mosjes with 20 HP or less left (2 Jan 2027, Gandalf; was 60).
- **Dubbele Dosis (2 Jan 2027, Gandalf; it was about dice before):** your next Substance works twice and you pay its full cost twice: Energy
  and cards from your hand. It waits until you play one, on the opponent's turn too (Ff Haaltje Nemen), one Dosis at a time. Any card tagged
  Substance counts, also Energy (Fles Fireman +120, Coert's Bong 80, Turblow 4 Energy). Redbouleh and Blikje Monsteros: 3 attacks. Cards that
  stay for 3 turns: one die, every number doubled, each turn. "Can't attack next turn" does not get longer. When it can't work a second time
  (Tikker healed everything), it just doesn't. A cancelled Substance uses the Dosis up.
- **Loose cards of 24 Dec 2026:** Nog Niet Klaar: your Active takes no damage from that attack and 60 damage is removed from it. Warm Kannetje Melk: their Active can't attack at all during their next turn (retreating ends it, like ¡Olé!).

## 10. Abilities
- **Jeffrey, The Strongman:** tools his player attaches to him cost 0 (24 Dec 2026). He holds 2 tools like everyone (2 Jan 2027, was 3).
- **Michelle, Iron Tuk:** while she and a Gandoe (DJ 80/20 too) are both in play on your side, Active or on de Bank, she and your Gandoes take 10 less damage from attacks; without a Gandoe she takes full damage, and two Iron Tuks still give 10, not 20 (2 Jan 2027). Grote mond is 20 for 1 Physical and, like Grinden, attaches 1 Basic Energy from your discard pile to her. Her Ironman is a plain 50 since the kits of 24 Dec 2026.
- **Alyssa:** while she has 30+ damage (29 Dec 2026, was 50+), Charge! does +40 (always on).
- **Youri:** once during your turn, while he's on your Bench and you have 4 or fewer cards in hand (2 Jan 2027): draw 1 (a button on his tile).
- **Tuk, The Healing Spirit (24 Dec 2026):** Kattenknuffel, once during your turn, Active or on de Bank: pick one of your Mosjes (Tuk too) and roll 1 die. 1–3: remove 10 damage. 4+: remove 30.
- **FPS West + FPS Coert (19 Dec 2026):** FPS West's attacks do +30 while you have a Coert in play (was +10); FPS Coert's Headshot puts 70 instead of 50 while you have a West in play.
- **Abilities from de Bank (Gandalf, 25 Dec 2026):** Mosjes with weak attacks work from de Bank. Each of these is once during your turn, only while that Mosje is on de Bank, and costs 1 Energy of any kind from that Mosje (a Turblow pays it whole):
  - Coert, KasteLuck, Pakje Openen: 3 of the top 5 cards into your hand, the rest on the bottom. Not again during your next turn (that Coert).
  - Flightsim Coert, Checklist: draw 2. FPS Coert, Headshot: 50 damage on their Active, 70 with a West in play. Binti, Binti Brandt: 40 damage on any of their Mosjes.
  - Parkour West, Over Alle Daken: your Active takes no damage from attacks during their next turn. Not again during your next turn, also not with a second Parkour West (30 Dec 2026).
  - Martin, Señor West, ¡Olé!: costs nothing, but once during the game for the player, also with two Martins. Their Active can't attack during their next turn; leaving the Active spot ends it.
- **Tanks (25 Dec 2026):** Coert, The Hawaiian Tech Savant and Ronald, Dr. Phil-osoof have 140 HP and retreat 2. Coert's Aloha Tech Support does 20, +20 for each Energy on him above the 2 it costs, with no maximum; Turblow counts as 2 (Gandalf, 26 Dec 2026). Ronald's Nog Eén Shotje and Ongevraagd Advies do 30 each (2 Jan 2027, Gandalf; were 20). While Ronald is the Active, the opponent can't put damage on his Bank with an attack, ability or Piecie. A Knock Out by Harde Didde is not damage and still works, and your own cards still hurt your own Bank.
- **Coert's kit (25 Dec 2026):** Boosterpekkie shows the top 3: +30 for each Mosje or Special Energy, this turn, for the Mosje that is Active when it is played. Tezloezoe gives up to 2 Basic Energy back, once, when it goes on; the Energy that paid for it counts. Señor West's Sombrero also removes 20 damage at the end of your turn.

- **Aad, The Master Key (24 Dec 2026):** Sleuteltje Bijmaken, once during your turn, Active or on de Bank: search your deck for a tool and attach it to one of your Mosjes.
- **Chris, The Beatmaker (24 Dec 2026):** Dikke Beat Maken, once during your turn, Active or on de Bank: roll 1 die, 4+ draws 1. Stepchart rolls 4 dice, 20 for each 4+ (2 Jan 2027, Gandalf; was 3 dice, 30 each).
- **Chris, Widestance (24 Dec 2026):** Stepchart, once during your turn, Active or on de Bank: look at the top 3 cards of your deck and put them back in any order.
- **Texas Pizza (24 Dec 2026):** the Mosje that eats can't attack this turn, also when it eats on de Bank and moves up later in the turn.
- **Ronald, The Master Chef (24 Dec 2026):** Even Prepjes, once during your turn, Active or on de Bank: search your deck for a Ronald Kip or Kannetje Melk, show it and put it into your hand.

## 11. Places in this deck
A Place works only for its owner. Two that say the opposite still lower each other: your Gym (+30) against their Obby keuken (30 less) is 0.
- **Gym:** attacks by your Physical Mosjes do +30.
- **Arcade:** once during your turn, a Digital Mosje's retreat costs 0.
- **Bank Chilling:** at the end of each turn, remove 30 damage from each of your Mosjes on de Bank.
- **Dooie Boel:** your opponent can't play Snelle. You still can.
- **Zo is Natuur:** your opponent can't put damage on your Mosjes on de Bank. Your own cards still can.

- **Circuit Zandvoort (24 Dec 2026):** during your turn you may switch your Active with a Mosje on de Bank for free, as often as you like, if one of the two is a West. It is a switch, not your retreat: you can still retreat once, and "can't retreat" doesn't stop it. Youri's Beta draws at most once per turn.
- **Terras Aad (24 Dec 2026):** attacks by your Aad do +20 for each tool attached to him.
- **Eendjes Voeren (2 Jan 2027, Gandalf):** attacks by your Michelle do +60 in the turn it is played, and 10 less after each turn (yours and theirs): 50, 40, 30, and +20 from then on. A new copy over your own starts at +60 again.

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
- Is Hocus Pocus (3 dice, 40 per 4+) fun or too swingy?
- Does paying Piecies with Energy feel too slow, or is it a good choice?
- Is 12 Energy in 30 cards right (dead hands vs flooding)?
- Is the Bench used now? Count retreats per game.
