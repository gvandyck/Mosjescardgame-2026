# Design brief: coin sinks screens (design chat, 8 Dec 2026)

Canvas: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).
Status: **priority 1 drawn, nothing picked yet.** Don't build screens until a `design-<item>.md` in this folder says
what Gandalf picked.

| Section on the canvas | Options | Design's pick (not signed off) |
|---|---|---|
| 1 Slab label numbers | A stamp on the top line, B strip along the bottom, C under the grade | A |
| 2 Signature drawing | A the head is the O, B only the head, C written Obby | A |
| 2 Ink | A silver, B black, C Obby red | A |
| 2 "SIGNED · OBBY" line | A silver strip under the label, B instead of MOSJES GRADING, C behind the Cert | A |
| 3 Case colour | A tinted plastic, B coloured rim, C solid shell | A |
| 3 Label foil | A foil frame, B foil letters, C foil end with the Obby mark | A |
| 3 Engraving | A etched, B metal plate, C full sentence per owner | A |
| 3 Studio screen | A tabs under a big slab, B one list | A |
| 4 Vitrine | A shelves, B glass cabinet, C one big | A |

## Already decided by Gandalf (8 Dec)
- The design chat draws the Obby signature.
- A Wavey 10 keeps its black case: **no case colour for it** (label foil, engraving and signature still work).
  `feature/slab-extras`: please check `MosjesStudio.plan` refuses a case colour on a Wavey 10.

## What design assumes (say so in your `code-*.md` if it is wrong)
- Cert is shown with **8 digits** ("Cert 00012345"), from Gandalf's design prompt. `certText` pads to 5 today
  (`js/app/slabs.js`, also on `fix/slab-numbers`).
- Coins are written with Dutch dots (`1.000.000`), as the game does now. Never "100k".
- `slab.sign`: `x` 0..1 → -6%..+6% of card width, `y` 0..1 → -4%..+4% of card height, `r` -1..1 → -12°..+8°.
  Base box: left 17%, top 36%, width 66% of the card. It then stays clear of name, HP and attacks.
- Case, foil and engraving are one purchase (`MosjesStudio.buy`); signing is its own button (`signSlab`).
- The rent shelf (slots 10 to 12) is rented as **one thing** at 40.000 a week, and only after 9 slots are owned.
- When rent lapses, the 3 slabs stay in the Vault; they only leave the Vitrine.
- A friend sees filled Vitrine slots only: no locks, no prices, no rent tags.

## What design needs from code
**`fix/slab-numbers`**
- Is there a visible "waiting for its No." state? (Drawn as a faded "No. …".)

**`feature/slab-extras`**
- The `blocked` texts `signInfo` can return, and the day the weekly signature counter resets.
- Priority 2: the new Ruilmeester rules (one request a weekend, random card shown, always a 10) are noted.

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
- **No. stamp:** top line is a flex row, kicker left, stamp right. Sora 800 `.92em`, padding `.22em .42em`, radius
  `.36em`, solid. Ink/paper per label: white `#0d0b14`/`#f1f0f7`, Common 10 `#1d1403`/`#ffe9a8`, Holo 10
  `#0d0b14`/`#fff`, Confetti 10 `#fff`/`#14102a`, Wavey 10 `#07101c`/`#dcefff`, Dubbel zien 10 `#fff`/`#07060d`.
  No text-shadow inside the stamp.
- **Silver signature:** gradient `#fff → #c3cddd → #fdfeff → #9eaac0 → #eef2fb`, edge
  `drop-shadow(0 0 1.2px rgba(0,0,0,.95)) drop-shadow(0 1px 3px rgba(0,0,0,.65))`. Holo catch: a rainbow band masked
  to the ink, moved by the same tilt variables as the card; still silver with Animations Off.
- **Signed strip:** fused under the label (label loses its bottom corners), silver gradient, DM Sans 800, `.22em`
  letter-spacing.
- **Tinted case:** 160deg gradient over `#1b1826` (same in dark and light look). Red rgba(190,30,44,.9) body,
  Midnight rgba(36,49,122,.92), Smoke rgba(98,98,112,.82). The grade glow stays.
- **Foil frame:** `.36em` ring over the label (mask: content-box exclude), silver or red metal gradient.
- **Engraving:** below the card inside the case. First line DM Sans 600 `.92em`, later names `.74em`, letter-spacing
  `.1em`. Under 200px slab width: one line "Collectie <last name> +2".
- The exact CSS of every option is in the canvas boards' `<style>` block.
