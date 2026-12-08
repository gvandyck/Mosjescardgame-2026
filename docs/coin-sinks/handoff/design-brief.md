# Design brief: coin sinks screens (design chat, 8 Dec 2026)

Canvas: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).
Status: **picked: slab header, signature, display case** (`design-slab-label.md`, `design-signature.md`,
`design-display-case.md`). Don't build
anything else until a `design-<item>.md` says what Gandalf picked.

| Section on the canvas | Options | Design's pick (not signed off) |
|---|---|---|
| 1 Slab header, round 2 | **picked: A** (name + Cert, grade right, No. under a 10) | done |
| 2 Signature | **picked:** "Obby House", quick, silver, just under the header (`design-signature.md`) | done |
| 3 Case colour | A tinted plastic, B coloured rim, C solid shell | A |
| 3 Label foil | A foil frame, B foil letters, C foil end with the Obby mark | A |
| 3 Engraving | A etched, B metal plate, C full sentence per owner | A |
| 3 Studio screen | A tabs under a big slab, B one list | A |
| 4 Display case (was Vitrine) | **picked:** black frame, 6 / 9 / 12, 4 across at 12 on a phone (`design-display-case.md`) | done |

## Already decided by Gandalf (8 Dec)
- The design chat draws the signature; it says "Obby House".
- A Wavey 10 keeps its black case: **no case colour for it** (label foil, engraving and signature still work).
  `feature/slab-extras`: please check `MosjesStudio.plan` refuses a case colour on a Wavey 10.

## What design assumes (say so in your `code-*.md` if it is wrong)
- Cert is shown with **8 digits** ("Cert 00012345"), from Gandalf's design prompt. `certText` pads to 5 today
  (`js/app/slabs.js`, also on `fix/slab-numbers`).
- Coins are written with Dutch dots (`1.000.000`), as the game does now. Never "100k".
- `slab.sign` ranges: see `design-signature.md`.
- Case, foil and engraving are one purchase (`MosjesStudio.buy`); signing is its own button (`signSlab`).
- Slots 10 to 12 (the right column of the case) are rented as **one thing** at 40.000 a week, only after 9 are owned.
- When rent lapses, the 3 slabs stay in the Vault; they only leave the Vitrine.
- A friend sees filled Vitrine slots only: no locks, no prices, no rent tags.

## What design needs from code
**`fix/slab-numbers`**
- Is there a visible "waiting for its No." state? (Drawn as a faded "No. …".)

**`feature/slab-extras`**
- The `blocked` texts `signInfo` can return, and the day the weekly signature counter resets.
- Priority 2: the new Slab Searcher rules (one request a weekend, random card shown, always a 10) are noted.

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

## CSS notes for the picks (only once signed off)
Sizes are in the label's `em` (label font size = slab width / 24), so they scale like today's label.
- **Header and No.:** see `design-slab-label.md`.
- **Tinted case:** 160deg gradient over `#1b1826` (same in dark and light look). Red rgba(190,30,44,.9) body,
  Midnight rgba(36,49,122,.92), Smoke rgba(98,98,112,.82). The grade glow stays.
- **Foil frame:** `.36em` ring over the label (mask: content-box exclude), silver or red metal gradient.
- **Engraving:** below the card inside the case. First line DM Sans 600 `.92em`, later names `.74em`, letter-spacing
  `.1em`. Under 200px slab width: one line "Collectie <last name> +2".
- The exact CSS of every option is in the canvas boards' `<style>` block.
