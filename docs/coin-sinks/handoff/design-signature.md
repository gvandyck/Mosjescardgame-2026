# Design: the signature (design chat, 8 Dec 2026, round 3)

Canvas, board 2: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: the idea is decided, place / handwriting / ink are not. Don't build it yet.**

## Decided by Gandalf (8 Dec)
- A **hand-drawn pen signature, angled, across the slab**, like someone signing it with a marker.
- It says **"Obby House"** (not "TheObbyHouse", no "The"), stylish and fast, like a real autograph.
- It **replaces the "SIGNED · OBBY" words** on the header (design's reading of the request; the header stays two lines).

This replaces round 1 (an "Obby" doodle on the card art plus a silver "SIGNED · OBBY" strip).

## Open
| | Options | Design's pick |
|---|---|---|
| Where | A over header and card, B across the card with the end flicking into the header's corner, C on the art only | B |
| Handwriting | A flowing, B quick, C roofed | A |
| Ink | A silver, B gold, C black | A |

## Drawings
`signature/obbyhouse-{flow,fast,roof}.svg` (A, B, C). `viewBox="10 -6 740 296"`. One centre line, drawn 9 times
along a slanted nib (that gives the thick and thin strokes). Rename the `pen` id per slab if inlined.

## CSS notes (for the picks)
- It lies **on top of the slab** (outside the case): absolute, above label and card, `pointer-events: none`. The card
  face itself is not changed.
- Place B, in slab widths (`sw`): centre x `.55`, y `.448`, width `1.12`, rotate `-26deg`. A: `.52`, `.39`, `1.26`,
  `-33deg`. C: `.50`, `.80`, `.92`, `-17deg`. Height = width × 296/740. It sticks out a little past the case, so the
  slab and its grid cell need `overflow: visible`.
- Per slab wobble from `slab.sign`: `x` 0..1 → ±1.2% of `sw`, `y` 0..1 → ±1% of `sw`, `r` -1..1 → ±3°. (Replaces the
  ranges in `design-brief.md`.)
- Stroke width in viewBox units: slab under 140px `8`, under 200px `6.6`, under 300px `5.4`, else `4.6`.
- Silver: gradient `#fff → #c6d0e0 → #fdfeff → #a3afc5 → #f1f4fc`, filter
  `drop-shadow(0 0 .8px rgba(0,0,0,.85)) drop-shadow(0 1px 2.5px rgba(0,0,0,.6))`.
- Holo light: a rainbow band (`#ff5fc4 #ffd36e #fff #6dffc9 #62a0ff`) in the ink's gradient, moved by the same tilt
  values as the card. Animations Off: plain silver.
- Signing moment: draw the strokes in order (about 1.5s). The mock-up only wipes left to right. The drop shadow on many
  signed slabs may be heavy on a phone: measure it.

## Tested (design mock-up, not game code)
Place B with handwriting A, all 89 card names, with the wobble: the pen reaches the header and never touches the name,
grade or No. Place A always crosses the No. Handwritings B and C were not measured this way.
