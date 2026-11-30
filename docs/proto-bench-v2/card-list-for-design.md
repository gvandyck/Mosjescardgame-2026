# MOSJES Bench v2: every card in the game today

*For Claude Design: brainstorm new cards. Written 30 Nov 2026 from the live prototype data (`prototypes/bench-v2/data/deck.json`, rarities from `data/packs.json`). Everything is a playtest placeholder, not FINAL.*

## The game in short
- Pokémon-style. Each player has 1 **Active** Mosje (the only one that attacks and gets attacked) and up to **3 on the Bench**. **Knock Out 3** of your opponent's Mosjes to win (or KO their Active when they have nobody left to move up).
- A turn: draw 1, then in any order: attach **1 Energy** per turn, bench Mosjes (free), play Piecies, play 1 Place, retreat once; then attack with your Active. **Attacking ends your turn.** The first player can't attack on turn 1.
- **Energy:** Basic Physical (P), Digital (D), Creative (C). **Special Energy** (the friends' favourites) counts as 1 Energy but only pays the *any* part of a cost; most heal when attached. Attack costs are pips: `P` = 1 Basic Physical, `any` = any Energy. **Nothing is spent when you attack.**
- **Piecie and Snelle costs** are paid by discarding that many Energy attached to any of your Mosjes. Cost 0 is free.
- **Weakness:** Physical beats Digital, Digital beats Creative, Creative beats Physical: +20 damage.
- Damage maths: printed damage → + boosts (Te Hard Gaan, Gym, Alyssa) → + Weakness → − reductions (Michelle, Bowie & Stormey, The Protector), minimum 0. Damage a card *puts on* a Mosje is not an attack (no Weakness, no reductions).
- **Tools** attach to a Mosje: max 2 (Jeffrey 3). **Snelle** are reactions played on the opponent's turn, one per trigger, no chains. **Place:** one shared Place in the middle that affects both players; a new one replaces it.
- **Rarity** (decided 30 Nov): ● Common, ◆ Uncommon, ★ Rare (all Mosjes). **Holo** is a shiny finish any card can come out as, not a rarity.
- Full rules: `docs/proto-bench-v2/RULES.md`.

## The deck: 25 different cards, 30 cards in the deck

| Kind | Different cards | Cards in the deck |
| --- | --- | --- |
| Mosjes | 8 | 8 |
| Energy | 7 | 12 |
| Piecies | 5 | 5 |
| Snelle | 2 | 2 |
| Places | 3 | 3 |

## Mosjes

By type: Physical 3, Digital 3, Creative 2.

### Jeffrey, The Strongman
Physical · 120 HP · weak to Creative (+20) · retreat 2 · ★ Rare · 1× in deck

- **Ability:** Jeffrey can hold 3 tools.
- **Opdrukken** (P): 20
- **Deadlift** (P any any): 60

### Michelle, Iron Tuk
Physical · 110 HP · weak to Creative (+20) · retreat 2 · ★ Rare · 1× in deck

- **Ability:** Michelle takes 10 less damage from attacks.
- **Ironman** (P any): 40

### Alyssa, The Bulldozer
Physical · 100 HP · weak to Creative (+20) · retreat 1 · ★ Rare · 1× in deck

- **Ability:** While Alyssa has 50 or more damage on her, Charge! does +20.
- **Charge!** (P any): 50. Put 10 damage on Alyssa.

### Gandoe, The Cloude Wizard
Digital · 90 HP · weak to Physical (+20) · retreat 1 · ★ Rare · 1× in deck

- **Vibe Coded** (D any): 40
- **Hocus Pocus** (D any any): 20×. Roll 3 dice. 20 damage for each 4+.

### Youri, The Speedrunner
Digital · 70 HP · weak to Physical (+20) · retreat free · ★ Rare · 1× in deck

- **Ability:** Once during your turn, while Youri is on your Bench: draw 1.
- **World Record Run** (D): 20. If Youri moved from your Bench to Active this turn: +30.

### Coert, The Hawaiian Tech Savant
Digital · 90 HP · weak to Physical (+20) · retreat 1 · ★ Rare · 1× in deck

- **Aloha Tech Support** (D any): 30. Attach 1 Basic Energy from your discard pile to one of your Benched Mosjes.

### Ronald, Dr. Phill-osoof
Creative · 100 HP · weak to Digital (+20) · retreat 1 · ★ Rare · 1× in deck

- **Nog Eén Shotje** (C): 20
- **Ongevraagd Advies** (C any any): 50. The Defending Mosje can't retreat during your opponent's next turn.

### Binti, The Sharp Tongue
Creative · 80 HP · weak to Digital (+20) · retreat 1 · ★ Rare · 1× in deck

- **Binti Brandt** (C any): 20. Also put 20 damage on one of your opponent's Benched Mosjes.

## Energy

### Physical Energy
Basic Energy · ● Common · 3× in deck

Pays the Physical part or the any part of a cost.

### Digital Energy
Basic Energy · ● Common · 3× in deck

Pays the Digital part or the any part of a cost.

### Creative Energy
Basic Energy · ● Common · 2× in deck

Pays the Creative part or the any part of a cost.

### Kannetje Melk
Special Energy · deck max 4 · ● Common · 1× in deck

Favourite of: Everyone.
When you attach this: remove 10 damage from that Mosje.

### Ronald Kip
Special Energy · deck max 2 · ◆ Uncommon · 1× in deck

Favourite of: Everyone (Ronald cooks).
When you attach this: remove 20 damage from that Mosje.

### Dikke Jonko
Special Energy · deck max 2 · ◆ Uncommon · 1× in deck

Favourite of: Gandoe, West, Michelle, Chris, Cless.
When you attach this to a Gandoe, West, Michelle, Chris or Cless: remove 20 damage from it.

### Varkenspootjes
Special Energy · deck max 2 · ◆ Uncommon · 1× in deck

Favourite of: Binti.
When you attach this to a Binti: remove 30 damage from her.

## Piecies (play from hand, then discard; Tools stay attached)

### Te Hard Gaan
Attack · cost 0 · ◆ Uncommon · 1× in deck

Your Active's attacks do +20 this turn. Put 10 damage on it.

### Kleine Taks
Attack · cost 1 · ● Common · 1× in deck

Put 20 damage on one of your opponent's Benched Mosjes.

### Rebouleh
Substance · cost 0 · ● Common · 1× in deck

Attach 1 Basic Energy from your hand to one of your Benched Mosjes. Put 10 damage on that Mosje.

### Kan het?!
Substance · cost 0 · ● Common · 1× in deck

Roll 1 die for one of your Mosjes. 1–4: it takes 10 damage. 5–6: remove 40 damage from it.
*...KAN HET?!*

### Bowie & Stormey
Tool · Pet · cost 1 · ◆ Uncommon · 1× in deck

Attach to one of your Mosjes. It takes 10 less damage from attacks. A Gandoe or Michelle takes 20 less instead.

## Snelle (reactions on the opponent's turn)

### The Protector
cost 1 · deck max 1 · ◆ Uncommon · 1× in deck

Your opponent's turn, when one of your Mosjes would take damage from an attack: it takes 30 less.

### Ff Haaltje Nemen
cost 0 · ◆ Uncommon · 1× in deck

Your opponent's turn, when your Active is Knocked Out: draw 2.

## Places (shared, affect both players)

### Gym
◆ Uncommon · 1× in deck

Attacks by Physical Mosjes do +10.
*Alleen de sterksten overleven.*

### Arcade
◆ Uncommon · 1× in deck

Once during each player's turn, they may retreat a Digital Mosje for free.

### Bank Chilling
◆ Uncommon · 1× in deck

At the end of each turn, remove 10 damage from every Benched Mosje.
*Gewoon lekker chillen met z'n allen.*

## What the current cards already use (so new ones can add something different)
- **Healing:** almost every Special Energy (10–30), Kan het?!, Bank Chilling.
- **Extra damage:** Te Hard Gaan (+20, costs 10 self-damage), Gym (+10 Physical), Alyssa (+20 at 50+ damage), Weakness.
- **Less damage:** Michelle (−10), Bowie & Stormey (−10 / −20), The Protector (−30).
- **Bench damage:** Kleine Taks (20 to a benched Mosje), Binti Brandt's attack.
- **Cards and Energy:** Youri draws 1 from the Bench, Ff Haaltje Nemen draws 2 on a KO, Rebouleh attaches extra Energy to the Bench, Coert attaches Energy back from the discard pile.
- **Moving:** retreat (paid in Energy), Arcade (free retreat for Digital), Youri's bonus for moving up this turn, Ronald's "can't retreat" lock.
- **Luck:** Kan het?! and Hocus Pocus roll a die.
- **Friend links:** Special Energies that favour named friends (Dikke Jonko, Varkenspootjes), Bowie & Stormey extra for Gandoe or Michelle.
- Not in the game yet: status effects like sleep or poison (the only lock is Ronald's can't-retreat), discard or hand disruption, searching the deck, switching the opponent's Active, evolutions or levels, more than one Place effect at a time.

## Limits for new cards
- Same card kinds and frame (MOSJES Design System). Numbers in steps of 10.
- Every effect has to work on a printed card (it becomes a physical card game).
- Names and flavour come from the friend group (Dutch in-jokes welcome).
- New cards are proposals: Gandalf decides; the rules and these cards don't change without his go.
