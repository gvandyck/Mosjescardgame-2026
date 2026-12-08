# Design: slab header (design chat, 8 Dec 2026)

Canvas, board 1: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF
Phone builder (switch and reorder the header lines): https://claude.ai/artifact/6y3XSeK8XFyJfCayRCmgMn
Both are private to Gandalf.

**Status: decided, header A. It can be built.** The signature on a signed slab is in `design-signature.md`.

## Decided by Gandalf (8 Dec)
- **"No. 3" sits under the 10** (below the grade number, where "GEM MINT" sat).
- **Never cut a card's name.** No "…", no ellipsis, no hidden overflow. The slab shows the full name; long names wrap
  between words.
- **Less text.** "Obby grade" / MOSJES GRADING is not important ("we know it's obby").

## Picked: header A
Name (big), Cert under it, grade on the right with "No." under a 10. No MOSJES GRADING, no version, no "SIGNED · OBBY"
line, no word under a 9. The other options (B, C, D) are dropped.

- A Traded Slab is a 10 without a "No.": nothing under its 10.

## CSS notes
Sizes are in the label's `em` (label font size = slab width / 24).
- Name: DM Sans 800, `1.34em`, line-height `1.1`, `text-wrap: balance`. Never `text-overflow: ellipsis`,
  `white-space: nowrap` or `-webkit-line-clamp` on it.
- Grade: Sora 800 `2.6em`. No. pill under it: Sora 800 `.92em`, padding `.22em .4em`, radius `.36em`, solid.
  Ink/paper per label: white `#0d0b14`/`#f1f0f7`, Common 10 `#1d1403`/`#ffe9a8`, Holo 10 `#0d0b14`/`#fff`,
  Confetti 10 `#fff`/`#14102a`, Wavey 10 `#07101c`/`#dcefff`, Dubbel zien 10 `#fff`/`#07060d`. No text-shadow in it.
- Cert: DM Sans 600 `.8em`, 75% opacity, tabular numbers, 8 digits.
- One header height in a row of slabs: `min-height: 5.5em`.
- Under **140px** slab width only the name, grade and No. stay (font size = slab width / 20).
- The Wavey 10 keeps its own Obby mark on the label.

## Tested (design mock-up, not game code)
All 89 card names, options A to D, all label designs, slab widths 108 to 360px, plus 6.000 random builder setups:
no text cut off, outside the label or broken inside a word.

## Other boards
Boards 3 (Studio) and 4 (display case) use this header and the picked signature. Their own options are still unpicked.
