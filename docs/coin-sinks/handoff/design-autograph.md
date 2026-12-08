# Design: a player's own autograph (design chat, 8 Dec 2026)

Canvas, board 5: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: drawn, waiting for Gandalf's pick (pen colour). Don't build it yet.**

## Said by Gandalf
- The paid autograph at the Weekend Trader (100.000) writes **your own name** on a slab.
- Draw how any player's name looks as a handwritten autograph (8 Dec).

## As drawn
- Written like "Obby House": same slanted nib, same angle (-28°), same middle of the slab, same line thickness on screen.
- **No third font.** `signature/hand-name.js` writes any name from its own stroke letters (a to z, A to Z, digits,
  `- . ' _ &`, é è ë ê ñ), with a run-out and a dot at the end.
- A long name is written smaller, never cut. A short name does not grow past a set size.
- Pen: **A silver** (design's pick, same as Obby House) or B gold.

## CSS / code notes
- `MosjesHand.svg(name, slabWidth, slab.sign, uniqueId, 'silver' | 'gold')` returns the `<svg>`; put it inside `.mslab`
  (which is `position: relative`). `uniqueId` must differ per slab on the page.
- Width: `min(.84 / box.w, .0015) × slabWidth` per letter unit; it moves down if a tall letter would reach the label.
- `slab.sign` ranges: as in `design-signature.md` (x ±1.2%, y ±1% of the slab width, r ±3°).
- Returns an empty string when the name has no letter it knows (for example only emoji). The screen then has to say
  "You need a name to sign." The name is only used as drawn paths and an escaped `aria-label`.

## Check with code (`feature/slab-extras`)
`signing.js` trims a name with `.slice(0, 20)`, which can cut it mid-word. Gandalf does not want names cut. Better:
refuse a name over the limit, or trim at the last whole word.

## Not tested
Letters outside the list above are skipped. Not timed on a phone.
