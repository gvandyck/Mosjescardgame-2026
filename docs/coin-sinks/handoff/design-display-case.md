# Design: the display case (design chat, 8 Dec 2026)

Canvas, board 4: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided, 4 across on a phone. It can be built.** This replaces the three Vitrine options
(shelves, glass cabinet, one big).

## Said by Gandalf (8 Dec)
- The free row of 3 slabs on Profile is what exists today.
- The **paid** display shows more slabs, about **12 at most**, in a **case / frame** like a real one: a black shadow box
  with the slabs seated in cut-outs, in a tidy grid (Gandalf sent a photo of a 4 × 3 frame).

- **On a phone: 4 across**, all 12 on one screen (picked over 3 across).

## As drawn (explained to Gandalf with the phone question; no changes asked)
- Once bought, the frame takes the place of the 3-slab row. No coin values under the slabs; tap a slab to open it.
- It grows with the prices already in `PLAN.md`: **6** = 3 × 2 (25.000), **9** = 3 × 3 (100.000), **12** = 4 × 3 by
  adding a **rented column** on the right (40.000 a week).
- Phone: the 12-slab case has slabs about 74px wide, so only the grade really reads. 6 and 9 are 3 across and bigger
  (about 100px). Computer: about 172px.
- Own view: an empty hole shows "+". A friend sees the frame only: no locks, prices or rent tags.
- Rented holes are lit gold from below; the days left and the auto-renew switch sit under the case.
- Rent lapses: the case is 3 × 3 again and the 3 slabs are safe in the Vault.

## CSS notes
`w` = slab width.
- Frame: radius `6px`, padding `.1w`, gradient 145deg `#33313b → #121117 → #0a090d → #24232b`, drop shadow. No border.
- Mat: `#131218`, inset shadow `0 6px 16px rgba(0,0,0,.85)`; gap and padding `.085w`.
- Hole: `#060509`, inset shadow, padding `.035w`, radius `.09w`, min height `1.64w`, equal rows.
- Rented hole: gradient `#2a1d06 → #a8761c`, `inset 0 -3px 0 #ffd36e`, gold glow.
- Glass: one static diagonal highlight (gradient only, no blur) over the whole mat, `pointer-events: none`.
- Slabs in the case have a short shadow and only a small glow on a 10, and do not tilt or drift.
- Under 140px slab width the header keeps name, grade and No. (see `design-slab-label.md`).
- Exact CSS: board 4's `<style>` block (`.vf`, `.vf-mat`, `.vf-hole`, `.vf-glass`).

## Not tested
Only a design mock-up. Twelve slabs with signatures and shadows have not been timed on a phone.
