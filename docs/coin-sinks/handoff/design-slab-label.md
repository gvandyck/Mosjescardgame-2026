# Design: slab header (design chat, 8 Dec 2026)

Canvas, board 1: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF
Phone builder (switch and reorder the header lines): https://claude.ai/artifact/6y3XSeK8XFyJfCayRCmgMn
Both are private to Gandalf.

**Status: two things are decided, the header layout is not. Don't build the header yet.**

## Decided by Gandalf (8 Dec)
- **"No. 3" sits under the 10** (below the grade number, where "GEM MINT" sat).
- **Never cut a card's name.** No "…", no ellipsis, no hidden overflow. The slab shows the full name; long names wrap
  between words.
- **Less text.** "Obby grade" / MOSJES GRADING is not important ("we know it's obby").

## Open: which header
Four options on board 1. None says MOSJES GRADING. Gandalf may also send back one line from the builder
(`Header: name / cert / signed | grade right | …`); that line then wins.

| Option | Label shows |
|---|---|
| **A (design's pick)** | name, Cert under it, grade right |
| B | name and grade only; Cert etched on the case under the card |
| C | name and Cert centred, grade under them (taller) |
| D | tiny Obby mark, name, version · Cert, "MINT" under a 9 |

## Holds for every option (CSS notes)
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

## Not yet redrawn
Canvas boards 2 to 4 (signature, Studio, Vitrine) still show the old header. Their own options are still unpicked.
