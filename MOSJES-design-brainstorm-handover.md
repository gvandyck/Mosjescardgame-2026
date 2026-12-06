# MOSJES: handover for a design brainstorm (28 Nov 2026)

You're picking up from a Claude Code session that built playable lo-fi prototypes of **MOSJES (Obby Card Game 2.0)** with Gandalf, the designer. That session can't be linked: it ran in Claude Code on Gandalf's computer, not in a claude.ai chat. Everything you need is in this file and the two prototype links below.

**Your job:** brainstorm with Gandalf on how to make MOSJES feel unique, so it's not "Pokémon with our friends". Focus on **energy** and **per-Mosje kits**: see section 5 for the question in his own words. Don't build anything yet; this is a thinking and choosing round.

---

## 1. What MOSJES is

- A **physical trading card game about Gandalf's real friend group**, playtested digitally before printing. The tone is affectionate roasting: each card should feel like the friend it's about.
- **Mosjes** are the heroes: real friends in a role, for example Jeffrey, The Strongman · Ronald, The Master Chef · Ronald, Dr. Phill-osoof · Gandoe, The Cloude Wizard · Youri, The Speedrunner · Alyssa, The Bulldozer · Ming, The Natural. A friend can have several Mosje cards.
- **Types:** Physical, Digital, Creative. Physical beats Digital, Digital beats Creative, Creative beats Physical.
- **Piecies** are the stuff from their lives. Subtypes: food (Kannetje Melk, Late Night Döner, Ronald Kip, Hawaii Pizza, Protein Shake), substance (Blikje Monsteros, Ronald's Fles Fireman), gear (Jeffrey's Plates, Koksmes, Dumbbells), trick (Boosterpackkie), plus pets and attack cards.
- **Places** are where they hung out: Gym, Ronnie's Kitchen, Coert's Caravan. A Place affects both players.
- **Snelle** are quick reactions named after in-jokes: Jensen!, Frenssen!, Blensen!.
- **Kits:** Gandalf likes the idea that every Mosje has a **kit**: a signature Place, a signature Piecie and a signature Snelle. There's an earlier "Mosje Kits" exploration artifact in his account.
- **The current design ("Obby", 15 Nov rules):** a player Energy pool (+1 per turn, max 6). Each Mosje has MP (health and progress bar in one), Power, and trait stars (Str, Tech, Art, Res, Soc, Men). Mosjes level up to Level 3 by gaining MP through dice Quests. You win by completing a **Personal Quest** with a Level 3 Mosje. It also has attacks ("taksen"), Piecies that are placed face-down and become ready a turn later, and Snelle played from the hand.
- **Language:** core terms in English, Dutch for card names and flavour, no real brand names.
- **Still open:** the core system itself, player vs player or (later) playing together against a Boss, and how energy works.

## 2. What happened this session

The plan was three tiny playable prototypes, each one self-contained HTML page with a mirror deck of about 16 cards and a bot, to compare game styles:

| Prototype | Style | Status | Gandalf's verdict |
|---|---|---|---|
| A. **Bench** | Pokémon TCG | Built and played about 5 games | **Liked it.** Named attacks per card feel like his friends. |
| C. **Duel** | Yu-Gi-Oh (4000 HP, ATK/DEF, traps with a chain) | Built | **Disliked it on sight:** "ATK/DEF isn't Mosjes-like." |
| B. **Obby** | the current 15 Nov rules | Not built | — |

Prototype links (private to Gandalf's account):
- Bench: https://claude.ai/artifact/83LnBp1MLgK1JLJ4rj9cJU
- Duel: https://claude.ai/artifact/JvXDD9G6MGaxwvvgkb78FR

### Bench rules as built (the baseline to improve on)
- 1 Active Mosje + up to 3 on the Bench. One shared Place. Win by **Knocking Out 3** Mosjes, or when your opponent has no Mosje left to move up.
- Each Mosje has HP (100 or so), a weakness on the type triangle (+20 damage) and a retreat cost.
- **Named attacks** with a fuel requirement:
  - Jeffrey: Opdrukken 20 (1 fuel) · Deadlift 50 (2 fuel).
  - Gandoe: Vibe Coded 50 (2 fuel).
  - Youri: World Record Run 20 (1 fuel). Ability Speedrun: draw 1 per turn, also from the Bench.
  - Ronald, Dr. Phill-osoof: Nog Eén Shotje 20 (1 fuel) · Ongevraagd Advies 40 (2 fuel; the target can't retreat).
- **Energy is "play or fuel":** every food or substance Piecie is either played for its effect, or tucked face-down under a Mosje as 1 fuel (max once per turn). Attacks need X fuel under the attacker, and **nothing is spent**. Piecie costs, retreat and Jensen! are paid by discarding fuel.
- Gear such as Jeffrey's Plates attaches as a tool (+20 damage). Jensen! (cost 1 fuel) prevents all damage from one attack. Gym: Physical attacks +10.

### What playtesting showed
- **The Bench is a waiting room:** 0 retreats across all of Gandalf's games. Benched Mosjes only store fuel.
- **Heals undo attacks:** free, stackable heals (Kannetje Melk +20, Late Night Döner +30) wiped a 50-damage hit in one turn. Games crawled: 8 or 9 attacks for 1 or 2 Knock Outs in 5 turns each.
- **Boosts stack too hard the other way:** a 20-damage attack hit for 70 to 90 with Plates + Protein Shake + Fles Fireman + Monsteros.
- **Draw is too strong:** Youri's Speedrun plus draw cards emptied a 16-card deck by turn 4.
- **"Play or fuel" works as a choice:** healing cards were mostly burned as fuel, and boosts were mostly played.
- **Readability matters a lot:** Gandalf kept losing track of whose turn it was and what the bot just did. Turn banners, step-by-step bot moves, recaps and "if you attack / their next turn" previews helped. Any future design should be easy to read at a glance.
- Duel's bot games swung hard: about 4 turns each, with 40% direct attacks at 4000 HP.

### Ideas already floated (not chosen yet)
- **Tilt / roast meter** (from the Anger track in the Dragon Ball Z card game): each hit adds Tilt. At 3 Tilt a friend unlocks a big signature roast attack.
- **Bench assist** (tag-ins in Dragon Ball and Marvel vs. Capcom games): a benched friend adds a small bonus to the Active's attack once per turn.
- **Take the hit** (Magic's blocking, One Piece's Counter): discard fuel to swap a benched friend in front to take the hit.
- **Personal Quest as a second win:** 3 Knock Outs **or** your Personal Quest. This keeps Obby's identity, and would also work against a Boss.
- Also mentioned: Life cards as a comeback (One Piece), Places as lanes (Marvel Snap), stacking a friend's cards to level up (Digimon; too close to Pokémon evolution).

### Four energy directions the last session sketched (Gandalf hasn't chosen)
1. **Recipes:** the *kind* of fuel matters. Food fuels Physical, substance fuels Creative, gear/tech fuels Digital. Attacks ask for recipes (Deadlift = food + food), with "any 1" basic attacks as a safety net.
2. **Kits upgrade signature attacks:** a friend's kit Place, Piecie or Snelle **powers up** their attack instead of being required. For example, Deadlift 50 becomes 80 with Jeffrey's Plates attached, and Ronald gets a bonus while Ronnie's Kitchen is the Place. This avoids dead hands in a 15-card deck.
3. **Momentum meter:** no energy cards. Mosjes earn Momentum by attacking, getting hit or winning Quests, and spend it on signature attacks. This ties into Obby's MP.
4. **Dice energy** (Dice Throne): roll type-symbol dice with rerolls, and attacks need combos. Kit Piecies change one die. This reuses Gandalf's Obby dice and dice-icon designs.

The previous session recommended **1 + 2**, with 4 as the wildcard if he wants it to feel least like Pokémon.

## 3. Gandalf's preferences (follow these)
- **Named signature attacks per Mosje, not stat duels.** ATK/DEF is out.
- He likes **per-Mosje kits** (Place + Piecie + Snelle signature).
- He wants **energy to be "a bit different"** from Pokémon energy, possibly attacks or special attacks that need **specific Piecies**.
- **Be critical:** say when an idea is weak or would break in play.
- **For choices, give him a picker with your recommendation marked.** Ask 2–4 questions per round on card-changing calls.
- **Use the exact card names** above; don't invent new card names (attack names may reuse kit and Personal Quest names, such as Sterke Jongen or Ongevraagd Advies). Ask if something is missing.
- Keep it small: the next step after this brainstorm is probably a **Bench v2** lo-fi prototype with the chosen ideas as toggles.

## 4. Constraints to keep in mind
- It's meant to become a **physical** card game: anything must work on a table without a computer tracking it (few counters, simple maths, damage in steps of 10).
- **Small decks** (15–20 cards): hard requirements on one specific card cause dead hands.
- **Waiting on the opponent's turn** came up as a worry; mechanics that give the defender a choice help.
- **Later, maybe co-op against a Boss:** say whether an idea would still work there.

## 5. The open question, in Gandalf's words

> "I think I'd like the 'energy' concept to be maybe a bit different, or maybe have attacks/special attacks that require certain Piecies (I still like the idea of each Mosje having a kit, like a Place, a Piecie, a Snelle signature to that Mosje). Can you brainstorm a bit around this? … Can we maybe think of a few things from other games (Magic? DBZ? One Piece, just naming some randomly) to make our game a bit more unique from Pokémon?"

**Good output for this round:**
- 3–5 distinct directions for energy plus kits. Show each one on 2 real Mosjes: Jeffrey, The Strongman and Ronald, The Master Chef (whose kit includes Koksmes and Ronnie's Kitchen).
- For each direction: where it's borrowed from, what makes it MOSJES-specific, how it fixes the playtest problems above (waiting-room Bench, heal and boost swings, readability), and the risks.
- A recommendation, and a picker for Gandalf to choose which direction or directions go into the Bench v2 prototype.
