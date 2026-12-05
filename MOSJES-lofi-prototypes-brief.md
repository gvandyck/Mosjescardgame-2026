# MOSJES — Lo-fi Prototypes Brief (28 Nov 2026)

This one file holds everything needed: the task, what the game is, the full plan with all rules and cards, the Bench background, and the current Obby rules. **Ignore any other MOSJES docs or old Google Docs.** Where anything disagrees, Part 2 (the plan) wins.

---

# Part 1 — The task

Hi! I want to build **three tiny, playable, low-fidelity prototypes** of my card game MOSJES (Obby Card Game 2.0). I'll play each one for a few turns and decide which game style I like, before I spend more time on the full card library, effects and game states.

## What MOSJES is
MOSJES is a **physical trading card game about my real friend group**. Everything on the cards comes from our life together:
- **Mosjes** are the heroes, and every Mosje is one of my real friends in a certain role: Jeffrey, The Strongman · Ronald, The Master Chef · Ronald, Dr. Phill-osoof · Gandoe, The Cloude Wizard · Youri, The Speedrunner and so on. A friend can have several Mosje cards.
- Each Mosje has a **type**: Physical, Digital or Creative. The types form a triangle: Physical beats Digital, Digital beats Creative, Creative beats Physical.
- **Piecies** are the stuff from our lives: food (Kannetje Melk, Late Night Döner, Ronald Kip), substances (Blikje Monsteros, Ronald's Fles Fireman), gear (Jeffrey's Plates, Koksmes) and our pets.
- **Places** are where we hung out (Gym, Ronnie's Kitchen, Coert's Caravan). A Place affects both players.
- **Snelle** are quick reactions named after our in-jokes (Jensen!, Frenssen!, Blensen!).
- **The tone:** affectionate roasting. Cards should feel like the friend they're about.

**What's still undecided is the core of the game:**
- Mosjes taking each other on (player vs player)?
- Or maybe, later, playing together against the board (a shared night or a Boss)?
- And which basic system it should run on.

That's what these prototypes are for. All three are player vs player. When something in a prototype would or wouldn't work against the board, tell me.

## Keep it small
- **One deck per prototype, about 15 cards**, and both players play their own copy of it.
- **A game doesn't have to finish.** I just want to feel how it plays, even if it's only 3 turns. There's an always-visible **Stop and rate** button and an optional turn limit.
- Lo-fi: grey table, type-coloured card borders, names and numbers, basic text. Only the effects listed in Part 2; no art, no animations.
- **Click a card → its legal actions appear as buttons → click a target → the result is written to the log with the numbers.** Illegal actions are never offered.
- Hot-seat for two players on one screen, with a cover between turns that hides the hands. A bot is optional and comes last.
- Each prototype is one self-contained HTML page (vanilla JS, no build step). **Don't touch the game's real code or commit anything to main:** my design isn't FINAL. If you work in my repo, put the prototypes in a separate folder (for example `prototypes/`) on a branch.

## How to work with me
- Use the **exact card names** from Part 2: they're all real cards from my game. Don't invent new card names; ask me if something's missing.
- Core terms in English, Dutch for card names and flavour, no real brand names.
- **Be critical:** tell me when a rule feels weak or breaks in play. For choices, give me a picker with your recommendation marked.

**Start with step 0 (the shared shell) and step 1 (the Bench prototype)** from Part 2, section 9. Then stop, so I can play it before you build Duel.

---

# Part 2 — Plan and Handoff

## 1. Goal
Three small, playable, low-fidelity versions of the game, so I can **feel how each one plays**, even if it's only for 3 turns:

| # | Prototype | Inspired by | Rules source |
|---|---|---|---|
| A | **Bench** | Pokémon TCG | Part 3 + section 5 |
| B | **Obby** | the current game, unchanged | Part 4 + section 6 |
| C | **Duel** | Yu-Gi-Oh! | Section 7 |

The point is to compare the core loop, not the card library.

## 2. Scope: small on purpose
- **One deck per prototype, 15–16 cards.** Both players play their own shuffled copy of that same deck (a mirror match).
- **A game doesn't need to finish.** A **Stop and rate** button is always visible and opens the end screen. There's an optional turn limit (Off / 3 / 5 / 10 turns each, default 5).
- The win condition is still built, so a game *can* end normally, but it doesn't have to be reached.
- **Not needed:** a bot (optional extra, last), more decks, deck building, balance. If something is expensive to build and won't show up in a 3-turn game, skip it and say so.

## 3. Ground rules
- One prototype at a time, in the order of section 9. Stop after each one so I can play it.
- **Use the card lists in sections 5–7 as written.** All numbers are placeholders, consistent within a prototype. Put each prototype's card list at the top of its file as a plain data array (name, type, numbers, effect line), so I can tweak numbers myself.
- **Only the effects in the lists exist.**
- Don't spend effort on: art, animation, balance tuning, boosters, online multiplayer, saving games between visits.

## 4. Shared shell (build once, reuse in all three)
### Layout
- Opponent zones on top, your zones below, the Place in a shared middle row (Duel: each player's own Place zone).
- Your hand along the bottom.
- A sidebar on the right with: turn number and whose turn, a phase bar, an inspect box (click any card to see it full size), the log (newest first), and buttons for End turn, Stop and rate, Restart and Seed.

### Cards
- Border colours: Physical `#C2410C`, Digital `#1D4ED8`, Creative `#7E22CE`, Piecie `#15803D`, Snelle `#BE123C`, Place `#0F766E`, fuel / Energy `#B45309`.
- **Face:** name, a type badge, the numbers, and the effect line in a small box.
- **Attached cards** show as a card edge sticking out under the Mosje:
  - Gear and equips: face-up, green edge, with the card's name on it.
  - Bench fuel: face-down, amber edge, labelled "Fuel" with a count.
- **Markers:** damage is a red counter, a temporary boost is a yellow token, face-down cards show a card back, and a Defence-position Mosje is turned sideways.

### Interaction
- Click a card in your hand or on your field: its **legal** actions appear as buttons (Summon, Set, Attach, Fuel, Activate, Attack, Retreat…). Illegal actions are never offered.
- Pick an action and its legal targets light up. Click a target and the result is written to the log with the numbers, for example "Jeffrey 1800 + 700 = 2500 vs Youri DEF 1600: Youri destroyed".
- Costs are paid automatically when there's only one way to pay. Otherwise the player clicks what to pay with (Bench: which Mosje's fuel to discard).

### Two players
- **Hot-seat** on one screen. Between turns, a full "Pass to Player 2" cover hides both hands until clicked.
- **Optional, last:** a bot for Player 2 that plays a fixed priority list:
  1. Use a KO or win attack.
  2. Fuel or attach what enables its best attack.
  3. Play other cards.
  4. Attack if it doesn't lose the exchange.
  5. End the turn.

### Reactions
When the other player can respond (Snelle / traps), show a small "Respond?" box with their playable cards plus Pass. In hot-seat, show the pass cover first.

### Game tools
- Seeded shuffle (show the seed, allow typing one), Restart, and a full action log.
- State lives in memory only: one plain object, changed by one small function per action (summon, attach, attack…).

### End screen (on a win, the turn limit, or Stop and rate)
Shows the reason, turns played and minutes, plus a few one-tap ratings:
- Fun (1–5)
- Meaningful choices (1–5)
- Waiting time on the opponent's turn (1–5)
- Best moment and Biggest annoyance (one line each)

A **Copy summary** button copies all of it as plain text for me to paste into the chat.

## 5. Prototype A — Bench (Pokémon-style)
### Rules
- **Board:** 1 Active Mosje + up to 3 on the Bench per player. One shared Place in the middle, affecting both players. Deck, discard pile, and a Knock Out row (3 slots).
- **Setup:** shuffle and draw 7. Put 1 Mosje in front as Active, others on the Bench if you want.
  - No Mosje in hand: reveal, shuffle back, draw 7 again.
  - The coin flip decides who starts.
- **Turn:**
  1. Draw 1 (an empty deck just means no draw in this test).
  2. **Fuel once:** tuck 1 food or substance Piecie from your hand face-down under any of your Mosjes (Active or Bench). It now counts as 1 Energy.
  3. In any order: put Mosjes on the Bench (free), play Piecies (pay their cost), play 1 Place (free in this test), retreat once.
  4. Attack once with your Active. **Attacking ends your turn.**
- **The first player can't attack on turn 1.**
- **Fuel: food and substance Piecies are play or fuel.** Every food or substance Piecie has two uses, and the player picks one when they use it:
  - **Play** it for its effect, then discard it.
  - Or **fuel**: tuck it face-down under a Mosje as 1 Energy, max once per turn. Its effect is ignored.

  There are no separate Energy cards. Gear, tricks and Snelle are never fuel.
- **What Energy (fuel) is used for:**
  - **Attacks** need that many fuel cards under the attacking Mosje. Nothing is spent.
  - **Piecies with a cost** are paid by discarding that many fuel cards from any of your Mosjes. Cost 0 is free.
  - **Retreat:** discard fuel equal to the retreat cost from the Active, then swap it with a benched Mosje.
  - **Knocked Out:** the Mosje's fuel and attachments go to the discard pile with it.
- **Damage:** in steps of 10. **Weakness** follows the type triangle (Physical > Digital > Creative > Physical): +20 damage.
- **Tools** (gear Piecies) attach face-up to a Mosje, max 2 per Mosje (fuel doesn't count toward that limit), and go to the discard with it.
- **Knock Out:** the KO'd Mosje goes to the attacker's Knock Out row. The owner must move a benched Mosje up to Active.
- **Win:** 3 Knock Outs, or your opponent has no Mosje to move up.
- **Ability:** Youri, The Speedrunner's Ability works from the Bench.
- **Snelle:** Jensen! is played from the hand on the opponent's turn, when their attack is declared. Cost 1, discarded from any of your Mosjes' fuel.

### Mosjes in the deck
| Mosje | Type | HP | Attacks (fuel needed: name damage) | Weak | Retreat |
|---|---|---|---|---|---|
| Jeffrey, The Strongman | Physical | 120 | 1: Opdrukken 20 · 2: Deadlift 50 | Creative | 2 |
| Gandoe, The Cloude Wizard | Digital | 90 | 2: Vibe Coded 50 | Physical | 1 |
| Youri, The Speedrunner | Digital | 70 | Ability Speedrun: once per turn, also from the Bench, draw 1 · 1: World Record Run 20 | Physical | 1 |
| Ronald, Dr. Phill-osoof | Creative | 100 | 1: Nog Eén Shotje 20 · 2: Ongevraagd Advies 40, the Defending Mosje can't retreat next turn | Digital | 1 |

### Fuel cards in the deck (food and substance: play or fuel)
| Card | Kind | Play effect (cost 0) |
|---|---|---|
| Kannetje Melk ×2 | food | Remove 20 damage from one of your Mosjes. |
| Late Night Döner | food | Remove 30 damage from one of your Mosjes. |
| Ronald Kip | food | Remove 20 damage from one of your Mosjes. A Ronald: 40. |
| Hawaii Pizza | food | Draw 1. |
| Protein Shake | food | Your Active's attack does +10 this turn. |
| Blikje Monsteros | substance | Your Active's attack does +20 this turn. It takes 10 damage. A Youri also draws 1. |
| Ronald's Fles Fireman | substance | Your Active's attack does +20 this turn. At the end of your turn, put 20 damage on it. A Ronald takes none. |

### Other cards in the deck (never fuel)
| Card | Kind | Cost | Effect |
|---|---|---|---|
| Boosterpackkie | trick | 0 | Draw 2. |
| Jeffrey's Plates | gear (tool) | 1 | Attach: this Mosje's attacks do +20. |
| Jensen! | Snelle | 1 | Opponent's turn, when an attack is declared: prevent all damage from that attack. |
| Gym | Place | 0 | Attacks by Physical Mosjes do +10. |

### The deck (16 cards; both players use a copy)
4 Mosjes (Jeffrey, Gandoe, Youri, Ronald Dr. Phill-osoof) · 8 fuel cards (Kannetje Melk ×2, Late Night Döner, Ronald Kip, Hawaii Pizza, Protein Shake, Blikje Monsteros, Ronald's Fles Fireman) · Boosterpackkie, Jeffrey's Plates, Jensen! · Gym

### Watch for
- How often do you burn a good Piecie as fuel, and does that choice feel good or painful?
- Does paying Piecie costs with fuel feel too slow?
- Is the Bench interesting, or just a waiting room?

## 6. Prototype B — Obby (current rules, 15 Nov)
### Rules
Follow Part 4 (the current rules). Summary, plus the only simplifications allowed:
- **Energy (player pool):** start with 2; +1 at the start of every turn; max 6; unspent Energy carries over. Show it as a counter for each player.
- **Setup:** each player starts with 1 Mosje on the field (their choice from hand, free), 3 cards in hand and 2 Energy. Flip 1 Quest per type face-up.
- **Turn:** +1 Energy → draw 1 → actions → each Mosje does **one** thing → End.
  - Actions: summon a Mosje by paying its cost (max 2 on the field), place Piecies face-down (free), activate ready Piecies (pay their cost), play a Place.
  - A Mosje's one thing: attack, **or** try a Quest, **or** (if it started the turn at Level 3) try a Personal Quest. Doing nothing is allowed.
- **Piecies:** 3 slots per player. Placed face-down for free, they're **ready** on your next turn; then pay their cost to activate.
  - Gear attaches to a Mosje (max 2, Jeffrey 3) and frees its slot. Food and substance are used up.
- **Snelle:** played from the hand at any time, also on the opponent's turn. Needs a free Piecie slot. Pay the cost.
- **Place:** 1 in the middle, applies to both players, can't be replaced.
- **Fresh Mosje:** the turn it's summoned it can't attack and can't be attacked, until its owner's next turn.
- **Attack (taksen):** the target loses MP equal to the attacker's Power. Attacks don't target.
  - **+10 Power** when attacking the type you beat.
  - **Resilient:** each Res ★ of the target takes 5 off; an attack always does at least 5.
- **Levels:**
  - At 100 MP: up one level, MP back to the start MP. Power and traits come from that level's row. At Level 3, MP stops at 100.
  - **Getemt** (0 MP or less) at Level 2 or 3: down one level, MP back to 10.
  - Getemt at Level 1: the card turns sideways and skips its owner's next turn. Hit again while sideways: it goes to the Welloe pile (= the discard pile).
- **Quests:**
  - 3 face-up in the middle, one per type, from 3 shared stacks.
  - Roll 1 die per ★ of the trait on the card (max 6 dice) and **show the dice**. Win: gain the MP on the card. Fail: lose the MP on the card.
  - After one try, the Quest is shuffled back in and a new one is flipped.
- **Win:** a Level 3 Mosje that **started your turn at Level 3** completes a Personal Quest of its type.
  - Fail: the Personal Quest goes back into the deck and the deck is reshuffled.
- **Quick-start toggle (test only, default on):** every Mosje enters at **Level 2 with 70 MP**, so level ups and a Personal Quest can happen within a few turns. Turn it off to play from Level 1.
- **Leave out:** Ultimates, Upkeep, Mosje Reborn, every card-specific ruling in §13 of Part 4, Mosje abilities.

### Mosjes in the deck (cost · start MP · Power Lv1/2/3 · traits Lv1 → Lv2 → Lv3)
| Mosje | Type | Cost | Start MP | Power | Traits |
|---|---|---|---|---|---|
| Jeffrey, The Strongman | Physical | 3 | 10 | 20/25/30 | Str 2·Soc 1·Men 1 → Str 3·Soc 1·Men 1 → Str 3·Soc 2·Men 1 |
| Youri, The Speedrunner | Digital | 2 | 10 | 5/10/15 | Tech 2·Res 1·Men 1 → Tech 2·Res 2·Men 1 → Tech 3·Res 2·Men 1 |
| Ronald, Dr. Phill-osoof | Creative | 3 | 10 | 5/10/15 | Art 2·Men 1·Res 1 → Art 3·Men 1·Res 1 → Art 3·Men 2·Res 1 |

### Quests (shared stacks, 4 per type; generic placeholders, no names needed)
- **Physical** (roll Str): easy need 1× 4+ (win +20, fail −10) · medium 2× 4+ (+30/−10) · medium 2× 4+ (+30/−10) · hard 2× 5+ (+40/−20)
- **Digital** (roll Tech) and **Creative** (roll Art): the same 4 shapes.

### Personal Quests in the deck (real names)
- **Sterke Jongen** (Physical, Roll Str, need 3× 4+)
- **Ongevraagd Advies** (Creative, Roll Art, need 3× 4+)

### Piecies, Snelle and Place in the deck (Energy cost · effect)
| Card | Kind | Cost | Effect |
|---|---|---|---|
| Kannetje Melk | food | 0 | One of your Mosjes gains 25 MP. |
| Protein Shake | food | 1 | One of your Mosjes gets +10 Power this turn. |
| Te Hard Gaan | attack | 1 | One of your Mosjes gets +10 Power this turn and loses 10 MP. |
| Boosterpackkie | trick | 1 | Draw 2. |
| Dumbbells | gear | 1 | Attach: +10 Power. |
| Ronald's Fles Fireman | substance | 2 | One of your Mosjes gets +20 Power this turn and loses 20 MP at the end of the turn. A Ronald loses nothing. |
| Jensen! | Snelle | 1 | Cancel one attack. |
| Frenssen! | Snelle | 2 | When a Jensen! is played: cancel it. One Mosje of the player who played it loses 10 MP. |
| Ronnie's Kitchen | Place | 2 | Food Piecies give +10 MP. A Ronald: draw 1 the first time each turn. |

### The deck (15 cards; both players use a copy)
3 Mosjes (Jeffrey, Youri, Ronald Dr. Phill-osoof) · 2 Personal Quests (Sterke Jongen, Ongevraagd Advies) · Ronnie's Kitchen · Kannetje Melk ×2, Protein Shake, Te Hard Gaan, Boosterpackkie, Dumbbells, Ronald's Fles Fireman · Jensen!, Frenssen!

### Watch for
- How often are Quests chosen over attacks?
- Does the waiting turn for Piecies feel good or slow?
- Do the dice feel exciting or random?

## 7. Prototype C — Duel (Yu-Gi-Oh-style)
### Rules
- **HP:** 4000 per player, shown big. Draw 5 at the start. Draw 1 at the start of each turn (the first player skips the draw on turn 1; an empty deck just means no draw in this test).
- **Zones per player:** 3 Mosje zones, 3 Support zones (Piecies and Snelle), 1 Place zone, Deck, Discard, Extra (face-down, for special Mosjes).
- **Phases:** Draw → Main → Battle → End. The phase bar shows where you are; a "Go to Battle" button.
- **Main phase:**
  - **1 Normal Summon per turn,** in **Attack position** (upright, face-up, uses ATK) or **Defence position** (sideways, uses DEF).
  - **Tributes:** Level 1–4 needs none. Level 5–6 needs 1 tribute (send 1 of your Mosjes to the discard).
  - **Change position:** once per turn per Mosje, not the turn it was summoned.
  - Activate Piecies from your hand or set them; set Snelle face-down; play 1 Place to your Place zone (it replaces your old one).
  - **Special Summon:** Ronald, The Master Chef starts in the Extra zone and can't be Normal Summoned. Discard Koksmes from your hand to Special Summon him. He doesn't use your Normal Summon.
- **Battle phase:** each of your Mosjes in Attack position may attack once.
  - **The first player can't attack on turn 1.**
  - **Attack position target:** compare ATK. The lower one is destroyed and its owner loses the difference in HP. A tie destroys both, with no HP loss.
  - **Defence position target:** compare the attacker's ATK with the target's DEF.
    - ATK higher: the defender is destroyed, no HP loss.
    - ATK lower: nothing is destroyed; the attacker's owner loses the difference.
    - Equal: nothing happens.
  - **Direct attack:** only when the opponent has no Mosjes; they lose HP equal to the ATK.
  - **Type triangle (test switch, default on):** +300 ATK when attacking the type you beat (Physical > Digital > Creative > Physical).
  - Show the sum in the log, for example "Jeffrey 1800 + 400 Plates + 300 Gym = 2500 vs Youri DEF 1600".
- **Equips** (gear Piecies) attach to a Mosje, max 2 per Mosje, and go to the discard when it leaves.
- **Snelle = traps:**
  - Set face-down first; they can be flipped from the opponent's next turn on. **Exception:** Blensen! may be flipped the turn it's set.
  - **Chain:** when a Snelle is flipped, the other player may respond with one of their own, and so on. Numbered coins go on each (1, 2, 3); max chain 3. Resolve from the highest number down.
- **End:** "until end of turn" boosts end. Max hand size 7: discard down to 7.
- **Win:** the opponent reaches 0 HP.

### Mosjes in the deck (Level · ATK / DEF · effect)
| Mosje | Type | Lv | ATK / DEF | Effect |
|---|---|---|---|---|
| Jeffrey, The Strongman | Physical | 4 | 1800 / 1400 | — |
| Alyssa, The Bulldozer | Physical | 4 | 1600 / 1000 | Charge!: +400 ATK while she attacks. |
| Gandoe, The Cloude Wizard | Digital | 4 | 1900 / 1200 | Once per turn, instead of attacking: the opponent loses 300 HP. |
| Youri, The Speedrunner | Digital | 4 | 1500 / 1600 | — |
| Ronald, Dr. Phill-osoof | Creative | 4 | 1700 / 1300 | — |
| Ming, The Natural | Creative | 5 | 2100 / 1700 | Needs 1 tribute. |
| **Extra zone:** Ronald, The Master Chef | Physical | 6 | 2600 / 1500 | Can't be Normal Summoned; discard Koksmes from your hand to Special Summon him. |

### Piecies, Snelle and Place in the deck
| Card | Kind | Effect |
|---|---|---|
| Protein Shake | Piecie, quick | One of your Mosjes gets +700 ATK until end of turn. |
| Kannetje Melk | Piecie, quick | Gain 500 HP. |
| Jeffrey's Plates | Piecie, equip | +400 ATK. It can't attack the turn you equip it. A Jeffrey can. |
| Koksmes | Piecie, equip | +300 ATK. Or: discard it from your hand to Special Summon Ronald, The Master Chef. |
| Jensen! | Snelle | When an opponent's Mosje attacks: negate that attack. |
| Frenssen! | Snelle | When a Snelle is flipped: negate it. |
| Blensen! | Snelle | When a Snelle is flipped: negate it. Can be flipped the turn it's set. |
| Gym | Place | All Physical Mosjes get +300 ATK (both sides). |

### The deck (16 cards + 1 Extra; both players use a copy)
8 Mosjes (Jeffrey ×2, Alyssa, Gandoe ×2, Youri, Ronald Dr. Phill-osoof, Ming) · Protein Shake, Kannetje Melk, Jeffrey's Plates, Koksmes · Jensen!, Frenssen!, Blensen! · Gym · **Extra zone:** Ronald, The Master Chef

### Watch for
- Does the chain feel exciting or fiddly?
- Do games swing too hard?
- Do Mosjes without effects still feel like your friends?

## 8. Card names used (all real cards from the game)
- **Mosjes:** Jeffrey, The Strongman · Alyssa, The Bulldozer · Ronald, The Master Chef · Gandoe, The Cloude Wizard · Youri, The Speedrunner · Ronald, Dr. Phill-osoof · Ming, The Natural
- **Piecies:** Kannetje Melk · Late Night Döner · Hawaii Pizza · Ronald Kip · Protein Shake · Te Hard Gaan · Boosterpackkie · Dumbbells · Jeffrey's Plates · Ronald's Fles Fireman · Koksmes · Blikje Monsteros
- **Snelle:** Jensen! · Frenssen! · Blensen!
- **Places:** Gym · Ronnie's Kitchen
- **Personal Quests:** Sterke Jongen · Ongevraagd Advies
- **Attack names** (Bench) reuse Personal Quest and kit names: Vibe Coded, World Record Run, Ongevraagd Advies.

## 9. Build order and done-when
| Step | What | Done when |
|---|---|---|
| 0 | Shared shell (section 4) with 4 dummy cards | Hot-seat turns, the pass cover, inspect, the log, seed, Stop and rate, and Restart work |
| 1 | **Prototype A, Bench** | 3+ turns each are playable and every rule in section 5 works when it comes up: the play-or-fuel choice, fuel once per turn, attack costs, paying Piecies and Jensen! with fuel, retreat, weakness, KO + move up |
| 2 | I play A | My bugs and rule questions are answered, fixes done |
| 3 | **Prototype C, Duel** | Same bar: summon positions, tributes, the Master Chef special summon, ATK/DEF battle maths, equips, Gym, a 3-link chain |
| 4 | I play C | Fixes done |
| 5 | **Prototype B, Obby** | Same bar: Energy pool, Piecie ready timing, fresh-Mosje protection, attacks with triangle and Resilient, dice Quests, level up, getemt (both kinds), the Personal Quest win (quick start on) |
| 6 | Optional | Bot for Player 2 in each prototype |
| 7 | Comparison | A short results doc: my ratings per prototype, what I liked, and a recommendation |

B comes last because it's the biggest. Don't simplify its rules beyond section 6.

## 10. Playtest plan
- I'll play each prototype **2–3 times for 3–5 turns**, ideally once with someone else in hot-seat, and paste each summary back to you.
- Things to watch:
  - How often you had a real choice.
  - Whether the other player's turn was boring.
  - Whether the friend characters still feel like my friends.
- Things that will skew the comparison:
  - Obby is heavier because it has more systems, not necessarily because of its style.
  - Tiny mirror decks make every game samey.
  - Judge the loop, not the balance.

---

# Part 3 — Background: why Bench (Pokémon-style)

Exploration, not FINAL. I compared Yu-Gi-Oh-style and Pokémon-style boards on a lo-fi canvas and liked the Bench version most:
- **Board:** 1 Active + up to 3 on the Bench. One shared Place.
- **Win:** Knock Out 3.
- **HP per Mosje,** damage in 10s, weakness +20 on the type triangle.
- **Bench Mosjes** are backups, can hold fuel, can retreat in, and some have Abilities that work from the Bench.
- **Personal Quest names become signature attacks.**
- **Food and substance Piecies are "play or fuel"** (no separate Energy cards):
  - No dead Energy cards, and a real choice every turn.
  - It also fixes the problem that the game had too many cards that only give MP.
  - Risk to watch: strong Piecies get burned as fuel.
- **No Mosje + Mosje fusions.** Instead, special Mosjes that can't be Normal Summoned and are summoned by discarding their key Piecie (Ronald, The Master Chef via Koksmes).
- **Open:**
  - Place costs.
  - The Piecie cost curve when paid with fuel.
  - Which Snelle survive (this style has little play on the opponent's turn).

---

# Part 4 — Current Obby rules (15 Nov 2026), the source for prototype B

## 1. The three numbers
| Number | Belongs to | What it does | How it changes |
|---|---|---|---|
| Energy | The player | Pays for activating cards and summoning Mosjes | +1 at the start of every turn, unspent Energy carries over, max 6 |
| Power | A Mosje | MP the target loses when this Mosje attacks | Printed per level; cards can change it for a stated time |
| MP | A Mosje | Health and progress bar in one | Quests and cards add; attacks, costs and failed Quests take away |

## 2. Card types
| Card | How it's played | Limit |
|---|---|---|
| **Mosje** | Summoned onto your field for its printed Energy cost | 2 on your field |
| **Piecie** | Placed face-down for free; it waits 1 turn ("ready"); then pay its cost to activate. Subtypes: food, gear, pet, substance, attack, trick | 3 slots per player (attached cards don't use a slot) |
| **Snelle** | Activated straight from the hand at any time, also on the opponent's turn. Needs a free Piecie slot | — |
| **Place** | Activated into the middle. Its text applies to both players | 1 in play; it can't be replaced, only destroyed |
| **Personal Quest** | Played from the hand by a Level 3 Mosje of the right type, as that Mosje's action | In the deck |
| **Quest** | 3 face-up in the middle, one per Mosje type; shared stacks, not in decks | 3 open |

## 3. Setup and turn
1. Coin flip for who starts; no compensation for the second player.
2. Each player starts with 1 Mosje on the field (free), 3 cards in hand and 2 Energy. Flip one Quest per type face-up.
3. Start of turn: +1 Energy (max 6), draw 1 card.
4. Placing a card is free; activating costs Energy; summoning a Mosje costs its printed cost.
5. **Each Mosje does one thing per turn:** attack, or attempt a Quest, or (at Level 3) attempt a Personal Quest. Doing nothing is allowed.
6. **Fresh Mosje:** the turn it is summoned it can't attack and can't be attacked or destroyed, until the start of its owner's next turn. A Mosje that just levelled up gets no such protection.
7. Cards that give MP: you choose which of your Mosjes gets it. There is no "active Mosje".

## 4. Attacking (taksen)
- The target loses MP equal to the attacker's Power.
- **Type triangle, attacks only:** Physical beats Digital, Digital beats Creative, Creative beats Physical. +10 Power when attacking the type you beat; no penalty the other way.
- **Resilient is defence:** each Res ★ of the target takes 5 MP off an attack. An attack always does at least 5. Card effects that make a Mosje lose MP ignore Resilient unless the card says otherwise.
- Attacks don't target (see §9).

## 5. Levels
- **Level up:** at 100 MP a Mosje goes up one level and its MP resets to 10 (or its printed start MP). Power and traits come from that level's row. At Level 3, MP stops at 100.
- **Getemt at Level 2 or 3:** a Mosje that ends at 0 MP or less drops one level; MP goes back to 10.
- **Getemt at Level 1:** MP stays 0, the card turns sideways and skips its owner's next turn (upright at the end of that turn). Hit again while sideways → it goes to the Welloe pile.
- Start MP is never 0.
- Level upgrades printed on a Mosje's ability start at Level 2 ("From Level 2: …").

## 6. Quests
- Any Mosje may try any of the 3 open Quests. Success gives MP, failure costs MP. Quests never give trait stars. The type triangle does not apply.
- Rolls: 1 die per ★ in the rolled trait, then the card says what is needed ("Need 2× 4+").
- After one attempt, win or fail, the Quest is shuffled back into its stack and the new top card is turned face-up. Stacks never run out.
- **A Quest roll never uses more than 6 dice** (Personal Quest rolls included).

## 7. Personal Quests (the only way to win)
- **Win:** a Level 3 Mosje completes a Personal Quest.
- **Type-locked:** a Physical Personal Quest can be attempted by any Level 3 Physical Mosje, and so on.
- **Pacing:** a Mosje can attempt a Personal Quest only if it started your turn at Level 3.
- A Personal Quest roll counts as a Quest roll.
- Card lines, in this order, each optional: **Needs:** (must be true) · **Pay:** (what you give up) · **Roll:**.
- **Fail:** the Piecies named under Needs and the cards under Pay are discarded. Places and Mosjes stay. The Personal Quest goes back into your deck and the deck is reshuffled.
- **A Personal Quest can't be discarded by an opponent's effect.**

## 8. Attachments
- Gear, pets and The Protector attach: when activated they move onto one of your Mosjes and free their slot.
- Max 2 per Mosje (Jeffrey, The Strongman: 3). A third replaces one of the two; the replaced card is discarded.
- When the Mosje leaves the field, its attachments go to the pile.
- Gear attached to a Mosje counts as a "ready gear Piecie", for Needs lines and for Pay lines.

## 9. Card text rules
- All text, no glyphs. **Colon = condition. Semicolon = cost.** "You can" = optional.
- **Cost first:** a price before a semicolon is paid when the card is played.
- **MP costs:** you can't pay an MP cost that would take a Mosje to 0 MP or less.
- **Target** is a defined word. Piecies, Snelle and Mosje abilities target; attacks don't.
- **Durations:** no words = instant · "this turn" · "until the end of your next turn" · "during your opponent's next turn" · Attach (stays while the Mosje does) · Place (stays until destroyed).
- **Keywords:** **Needs:** the card can only be activated if this is true · **Attach:** see §8 · **Combo:** if this is the 2nd Piecie you activate this turn.
- **Friend bonus:** "A <Friend> …" (the Mosje the card picked) · "With a <Friend> on your field: …" (a check).

## 10. Piles
- **One pile per player.** The Welloe pile and the discard pile are the same pile.

## 13. Card-specific rulings
Leave these out of the prototype.
