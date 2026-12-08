# Design brief: coin sinks screens (design chat, 8 Dec 2026)

Canvas: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).
Status: **priority 1, the Weekend Trader with the autograph, and trophies, level and pictures are picked** (`design-slab-label.md`, `design-signature.md`,
`design-slab-studio.md`, `design-display-case.md`). Don't build
anything else until a `design-<item>.md` says what Gandalf picked.

| Section on the canvas | Options | Design's pick (not signed off) |
|---|---|---|
| 1 Slab header, round 2 | **picked: A** (name + Cert, grade right, No. under a 10) | done |
| 2 Signature | **picked:** "Obby House", quick, silver, just under the header (`design-signature.md`) | done |
| 3 Case colour | **picked:** tinted plastic: Current, Frost White, Midnight Black, Obby Red (`design-slab-studio.md`) | done |
| 3 Label foil | **dropped:** labels are never altered | gone |
| 3 Engraving | **dropped** | gone |
| 3 Studio screen | swatches, Pay, then "Sure?" with the 5% damage risk (`design-slab-studio.md`) | done |
| 4 Display case (was Vitrine) | **picked:** black frame, 6 / 9 / 12, 4 across at 12 on a phone (`design-display-case.md`) | done |
| 5 Your autograph | **picked:** the player chooses: silver 100.000, gold 150.000 (`design-autograph.md`) | done |
| 6 and 7 Weekend Trader | **picked:** one page (`design-weekend-trader.md`) | done |
| 8 Trophy cabinet | **picked:** black cabinet (`design-trophies.md`) | done |
| 9 Player level | **picked:** ring badge, thin XP line, titles stay (`design-level.md`) | done |
| 10 Profile pictures | **picked:** rounded square, first letter, foil is a frame (`design-pictures.md`) | done |
| 11 Rented things | drawn, no options (`design-pictures.md`) | done |

## Already decided by Gandalf (8 Dec)
- The design chat draws the signature; it says "Obby House".
- A Wavey 10 **can** get a case colour (changed later on 8 Dec).

## What design assumes (say so in your `code-*.md` if it is wrong)
- Cert is shown with **8 digits** ("Cert 00012345"), from Gandalf's design prompt. `certText` pads to 5 today
  (`js/app/slabs.js`, also on `fix/slab-numbers`).
- Coins are written with Dutch dots (`1.000.000`), as the game does now. Never "100k".
- A case colour is one purchase (`MosjesStudio.buy`); signing (`signSlab`) belongs to the Weekend Trader's screen.
- `slab.sign` ranges: see `design-signature.md`.
- Slots 10 to 12 (the right column of the case) are rented as **one thing** at 40.000 a week, only after 9 are owned.
- When rent lapses, the 3 slabs stay in the Vault; they only leave the Vitrine.
- A friend sees filled Vitrine slots only: no locks, no prices, no rent tags.

## What design needs from code
**`fix/slab-numbers`**
- Is there a visible "waiting for its No." state? (Drawn as a faded "No. …".)

**`feature/slab-extras`**
- The `blocked` texts `signInfo` can return, and the day the weekly signature counter resets.
- Picked: the Weekend Trader screen (design-weekend-trader.md) and a player's own-name autograph (design-autograph.md).

**`feature/profile-flex`** (Vitrine, trophies, rent)
- Vitrine save fields, how slot order is chosen, and what happens when a shown slab is sold or listed.
- Is the 6th slot locked by level 20 (plan example)? If so the screen needs a locked-by-level shelf.
- Rent states and fields: due date, auto-renew, low-coins warning, "gone" message, several missed weeks at once.
- Which trophies really exist (stats list), for priority 2.

**`feature/player-level`** (priority 2)
- `MosjesLevel`: level, XP in this level, XP to next, the split per road, and what a level-up hands out.
- Which XP gains can happen at once (so "+15 XP" pops can be stacked).

**`feature/coin-ledger`**: nothing; it has no player screens.

## Read so far
`code-slab-extras.md` (on `feature/slab-extras`). No other `code-*.md` existed on 8 Dec, afternoon.

## CSS notes
In `design-slab-label.md`, `design-signature.md`, `design-slab-studio.md` and `design-display-case.md`. The exact CSS is
in the canvas boards' `<style>` block.
