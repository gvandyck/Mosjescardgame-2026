# MOSJES Bench v2: new effects (6 Dec 2026)

> **Exploration, not FINAL.** Every number is a placeholder for playtesting. Source: the claude.ai Project doc "New Effects Handoff (6 Dec)". Based on `MOSJES-all-cards-6-dec-2026.md` (73 cards). Every name below was checked against those 73 cards and isn't taken.

## Summary of changes

| Card | Change |
|---|---|
| #65 Je Weet Niet | Renamed to **Opnieuw rollen toch?!** (effect unchanged) |
| #14 Chris, The Beatmaker | **Sample** replaces Stepchart |
| #15 Gandoe, The Cloude Wizard | **Te Veel Tokens** replaces Vibe Coded |
| #8 Binti, The Sharp Tongue | Gets **Nu even niet!** as a 2nd attack |
| New Piecies | Doorschuiven, Roddelen, Naar Huis, Opnieuw delen toch?!, Schetsboek, Lucky Cóin, Tweede Adem, Touwtjespringen, Jeffrey's Plates, Boxing Gloves |
| New tool (part 3) | Malibu Cola |

## Rename

- **#65 Je Weet Niet → Opnieuw rollen toch?!** · Snelle · cost 0. When your opponent rolls dice: they roll all of them again.

## Changed Mosjes

### Sample (Chris, The Beatmaker #14, replaces Stepchart)
- Attack · `[C ★ ★]`. Choose 1 of the Defending Mosje's attacks. This attack becomes that attack (same damage and effect).
- Rules: Weakness and boosts use Chris's type and Chris's own boosts. Effects that say "this Mosje" apply to Chris. Restrictions such as "can't use Lichten Uit during your next turn" apply to Chris's Sample.
- Engine: high effort (copying another attack's damage and effect).
- Test: copy a damage-only attack; copy an attack with an effect; Defending Mosje with 2 attacks (the player picks).

### Te Veel Tokens (Gandoe, The Cloude Wizard #15, replaces Vibe Coded)
- Attack · `[D ★]`. 10+. +20 for each Energy attached to the Defending Mosje (max +60).
- Test: 0, 2 and 5 Energy on the defender → 10, 50, 70.

### Nu even niet! (Binti, The Sharp Tongue #8, 2nd attack after Binti Brandt)
- Attack · `[C ★]`. 30. Choose 1 of the Defending Mosje's attacks that costs 2 or more Energy. It can't use that attack during your opponent's next turn.
- If the Defending Mosje has no attack costing 2+, it's just 30 damage.
- Engine: same pattern as "can't use Lichten Uit during your next turn".
- Test: block an attack costing 2+; a defender with only 1-cost attacks (no block); the block ends after one turn.

## New Piecies

### Doorschuiven
- Piecie · Gear · cost 0. Move 1 Energy from one of your Mosjes to another of your Mosjes.
- Rule: a Special Energy's "when you attach this" effect does **not** trigger on a move.
- Test: move Basic and Special Energy; no heal from moving a Special.

### Roddelen
- Piecie · Trick · cost 1. Move up to 20 damage from one of your opponent's Mosjes to another of their Mosjes.
- Rules: not an attack (no Weakness, no reductions). Reaching HP = Knocked Out, and it counts as your Knock Out.
- **Zo is Natuur** in play: damage can't be moved **onto** a Bench Mosje. Moving **from** a Bench Mosje onto the Active is allowed.
- Test: move 10 and 20; Knock Out from moved damage; with Zo is Natuur, Bench → Active works and Active → Bench is not offered.

### Naar Huis
- Piecie · Trick · cost 1. Put your Active Mosje into your hand. Discard all cards attached to it. Move a Mosje from de Bank up to Active.
- Rules: can't be played with an empty Bench. Damage on the Mosje is removed.
- Test: Energy and tools go to the discard pile; the Mosje goes to the hand without damage; not offered with an empty Bench.

### Opnieuw delen toch?!
- Piecie · Trick · cost 0. Each player shuffles their hand into their deck and draws 4.
- Rule: this card goes to the discard pile first and isn't shuffled in.
- Test: hand sizes 0, 4 and 9 → both players end with 4.

### Schetsboek
- Piecie · Gear · cost 0. Search your deck for a Creative Mosje, show it and put it into your hand. Shuffle your deck.
- Engine: reuse Mouse with a type parameter.
- Test: only Creative Mosjes are found; none in the deck → shuffle, nothing else.

### Lucky Cóin
- Piecie · Trick · cost 0. This turn, the first time your Active rolls dice for an attack, roll 1 extra die.
- Rules: no extra die on "roll until you roll 3 or lower" (Full Combo). Opnieuw rollen toch?! rerolls all dice, the extra die included.
- Test: Hocus Pocus rolls 4 dice; used up after the first roll; no effect on Full Combo.

### Tweede Adem
- Piecie · Food · cost 0. Attach 1 Basic Physical Energy from your discard pile to one of your Physical Mosjes.
- Test: only Basic Physical Energy; only onto Physical Mosjes; not offered with no Physical Energy in the discard pile.

### Touwtjespringen
- Piecie · Trick · cost 0. This turn, your Active Physical Mosje can retreat for free.
- Rule: it still counts as your 1 retreat this turn.
- Test: Gandoe Destroyer (retreat 3) retreats without discarding; not offered with a non-Physical Active.

### Jeffrey's Plates
- Piecie · Tool · Gear · cost 2. Attach: this Mosje's attacks do +30. It can't attack during the turn you attach this. A Jeffrey can.
- Test: no attack in the attach turn (except a Jeffrey); +30 from the next turn on.

### Boxing Gloves (built 9 Dec as #005, in the Gandoe, The Destroyer set; placeholder art: De box, shared with the De Box Place #006)
- Piecie · Tool · Gear · cost 1. Attach to a Physical Mosje: its attacks do +10. A Gandoe or Michelle does +20 instead.
- Test: can't attach to a non-Physical Mosje; +10 vs +20 on a Gandoe or Michelle.

## Card data defaults for new Piecies
- Numbers #77 and up, in the order listed above (#74 is Keyboard: the same effect as Mouse; #75 Yoke & Pedals; #76 Malibu Cola, all built 6 Dec).
- Mark them `draft` like Aad (#72) and Chris Widestance (#73), and "no art yet".
- Rarity: cost 0 = Common, cost 1 = Uncommon, cost 2 (Jeffrey's Plates) = Rare.
- Not in the starter decks. They go into the booster pool only.

## Watch in playtests and the bot run
- Jeffrey's win rate with Jeffrey's Plates (+50 with Koksmes and Gym).
- Naar Huis: is discarding all Energy enough of a price?
- Te Veel Tokens: how often does it hit the max of 70?
- Binti: if Binti Brandt is always picked over Nu even niet!, lower Nu even niet! to `[C]` 20.

## Art: which image goes on which card (Gandalf, 6 Dec)

Already used in the live deck (keep): `Place The Gym.jpeg` (Gym), `Place-Arcade.jpeg` (Arcade), `place-bank.jpeg` (Bank Chilling), `place-Woonkamer.png` (#Woonkamer), `place-Zo is Natuur.jpeg` (Zo is Natuur), `Jensen.png`, `Aansteker.png`, `Bodyguard.png`.

Add:

| Image | Card |
|---|---|
| `snelle-art/Lucky Coin.jpeg` | **Lucky Cóin** (new Piecie, above). The file has no accent; the card name keeps it. |
| `snelle-art/affoe.jpeg` | **Ff Haaltje Nemen** (#35, existing Snelle, had no art) |
| `snelle-art/Sleutelpuntje.jpeg` | **Sleutelpuntje** (new Piecie, below) |
| `place-art/Place- Welloe Graveyard.jpeg` | **Call of the Welloes** (new Piecie, below) |
| `place-art/Place Tesla.jpeg` | **Tesla** (new tool for Coert, below; name still open because it's a real brand) |
| `place-art/Place-Skiffa.jpeg` | **Skiffa** (new Place, below) |
| `place-art/Place- Dierenasiel.jpeg` | **Dierenasiel** (new Place, below) |
| `place-art/place-bank-ALT.jpeg` | **Bank Chilling**, alt art (print or holo variant, same system as the slabs and print variants) |

**Don't use** (Gandalf's call): `Place The Boxing Ring.jpg`, `place-Quest Haven.jpeg`, `place-Quest Haven ALT.jpeg`. Leave these files alone. (`De box.jpeg` became the Boxing Gloves placeholder art: Gandalf, 9 Dec.)

Everything new without an image in this table is "no art yet" (also Boxing Gloves, Nog Niet Klaar, Dooie Boel).

## More new cards (from the art round)

Same card data defaults as above: next free numbers, draft, booster pool only. Rarity: Sleutelpuntje Common, Tesla Uncommon, Call of the Welloes Rare, the Places Uncommon.

### Sleutelpuntje
- Piecie · Substance · cost 0. Your Active's attacks do +30 this turn. At the end of your turn, put 20 damage on it.
- Rules: the 20 is damage put on, not an attack (no reductions). If it Knocks Out your own Mosje, it goes to your opponent's Knock Out row like any Knock Out.
- Watch: with Te Hard Gaan (+20) that's +50 in one turn. The first Bench playtest cut stacking boosts, so check this in the bot run.
- Test: +30 this turn only; 20 damage at the end of the turn; self Knock Out counts for the opponent.

### Call of the Welloes
- Piecie · Trick · cost 2 · max 1 per deck. Take 1 of your Knocked Out Mosjes back from your opponent's Knock Out row and put it on your Bench, without damage or attached cards. Your opponent has 1 Knock Out less.
- Rules: can't be played with no Knocked Out Mosje of yours or with a full Bench.
- Test: the Knock Out count drops by 1; the Mosje is on the Bench with 0 damage and nothing attached; not offered with a full Bench or no Knock Outs; max 1 in deck building.

### Tesla (name open)
- Piecie · Tool · Gear · cost 1. Attach to a Coert. Once during your turn: attach 1 Basic Energy from your discard pile to this Mosje.
- Note: all Coerts are Digital, and Digital already has the most support. Watch the Coert win rates.
- Test: only attaches to a Coert; once per turn; only Basic Energy; nothing to attach → button not offered.

### Skiffa
- Place. The retreat cost of Creative Mosjes is 1 less.
- Test: Binti retreat 1 → 0; minimum 0; non-Creative unchanged.

### Dierenasiel
- Place. Once during each player's turn, they may search their deck for a Pet, show it and put it into their hand. Then shuffle their deck.
- Test: once per turn per player; finds only Pet tools.

## Part 3 (6 Dec): Malibu Cola

**Built 6 Dec as #76** (Uncommon, booster pool only, no art yet). Gandalf, 6 Dec: "just add the card".

### Malibu Cola
- Piecie · Tool · Food · cost 1 · any type. Attach: if this Mosje has damage on it, its attacks do +20.
- Test: no bonus at 0 damage; +20 with damage; healed to 0 → no bonus again.
