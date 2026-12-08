# Design: the signature (design chat, 8 Dec 2026)

Canvas, board 2: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided. It can be built.**

## Picked by Gandalf (8 Dec)
- A **hand-drawn pen signature, angled, on the outside of the slab**, saying **"Obby House"**.
- The **quick** handwriting (big capitals, long run-out, a dot).
- **Silver** pen.
- **Just under the header**, the smaller of the two sizes, **clear of the edges of the case**.
- It replaces the "SIGNED · OBBY" words: the header stays at name and Cert.

Dropped: the flowing and roofed handwritings, gold and black ink, signing across the header, and round 1's "Obby"
doodle with its silver strip.

## Where it appears (8 Dec, later; relayed by the slab-extras chat)
- **Obby House** is on the Traded Slab, the weekend trader's prize (`signedBy: 'obby'`). It is not sold in Slab Studio.
- A paid autograph writes the **player's own name** (`signedBy: 'player'`, `sign.name`). **Decided in design-autograph.md: silver 100.000 or gold 150.000.**

## Drawing
`signature/obbyhouse.svg`, `viewBox="10 -6 740 296"`. One centre line, drawn 9 times along a slanted nib (that gives the
thick and thin strokes). Rename the `pen` id per slab if inlined.

## CSS notes
- Lies **on top of the slab**: absolute, above the card, `pointer-events: none`. The card face itself is not changed.
- In slab widths (`sw`): centre x `.495`, y `.48`, width `.84`, rotate `-28deg`. Height = width × 296/740. It stays
  inside the case, so no overflow handling is needed.
- Per slab wobble from `slab.sign`: `x` 0..1 → ±1.2% of `sw`, `y` 0..1 → ±1% of `sw`, `r` -1..1 → ±3°.
- Stroke width in viewBox units: slab under 140px `8.5`, under 200px `6.6`, under 300px `5.8`, else `5.2`.
- Silver: gradient `#fff → #c6d0e0 → #fdfeff → #a3afc5 → #f1f4fc` (diagonal), filter
  `drop-shadow(0 0 .8px rgba(0,0,0,.85)) drop-shadow(0 1px 2.5px rgba(0,0,0,.6))`.
- Holo light: a rainbow band (`#ff5fc4 #ffd36e #fff #6dffc9 #62a0ff`) in the ink's gradient, moved by the same tilt
  values as the card. Animations Off: plain silver.
- Signing moment (about 2.4s, tap to skip): room darkens, pen flies in, strokes are drawn in order, pen leaves, one pop.
  The mock-up only wipes left to right. The drop shadow on many signed slabs may be heavy on a phone: measure it.

## Tested (design mock-up, not game code)
All 89 card names with header A, with the wobble: the pen never touches the label and stays well inside the case. It
does run over the name printed on the card itself, which Gandalf has seen.
