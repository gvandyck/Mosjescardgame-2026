# Card wear v4: hand-off (19 Dec 2026)

Gandalf signed off a new look for card condition (the wear on a copy). This folder is the reference for building it into Bench v2.
The grading system does NOT change: same four part scores (centering, corners, surface, print), same 20 steps (half flaws),
same seeded marks per copy. Only how the marks are drawn changes, plus two small rule changes.

## Files here
- `card-wear-v4-prototype.html`: the full prototype page. Open it in a browser: sliders per part, presets 10..1, "Show another
  copy", Normal/Holo, Now (v3) vs New (v4), and a ladder of every grade. Self-contained (art, fonts and code inline).
- `wear-v4.js`: `MosjesWearV4.apply(articleHtml, card, scores, opts)`, the v4 layers (prototype code).
- `creases-v4.js`: our `js/mosjes-creases.js` with the crease-character change (about 6 lines differ).
- `v4.css`: the blend modes per layer.

It is prototype code: port it into our files cleanly (`js/mosjes-cards.js`, `css/condition.css`, `js/mosjes-creases.js`),
don't paste it in as a second system. Drop the prototype-only parts: the edge-style switch (keep Chips only), the "edges"
print mode (keep ink flaws only), `opts.copy`, and the `MosjesCreasesV4` name (change `MosjesCreases` itself).

## What v4 draws (n = flaws = 10 - score, in half steps)
- **Centering:** the print shifts off-centre at ANY angle 0-360 deg from the copy's seed (today: 4 fixed directions, `DIRS`).
  Distance from the score, as today (max 6 flaws' worth).
- **Corners:** each dinged corner rounds off (bigger radius on that corner) with a thin dull grey fibre arc along the curve.
  Past 4 flaws one corner gets a fold line across it (shade + faint light + dull grey crack). No page-curl triangle, no white dashes.
- **Edges = Chips** (Gandalf picked this from 4 styles): small light nicks right on the cut edge, bunched near the corners,
  count grows with flaws; from n >= 3 a faint broken line on stretches of the edge. Nothing smeared onto the black frame:
  no white fray, no chalky line, no grey smudges or static (all tried and rejected). Edge wear comes from the corners score;
  at 4 and lower the card is worn all round.
- **Surface:** 9.5-8.5 scratches first (short hairlines that run roughly one way per copy). From 8.5 down the creases.
  Creases = our live engine (`js/mosjes-creases.js`, tuned 7 Dec; Gandalf: it blends in best) with ONE change, each crease
  gets a random character in `pick()`: 30% long+thin (length x1.25-1.75, width x0.4-0.8, half the bow), 30% short+thick
  (length x0.5-0.85, width x1.35-2.1), 40% in between (length x0.8-1.25, width x0.7-1.35); the pocket bend width x0.55-1.55.
  Count per score unchanged.
- **Print = ink flaws:** roller lines as a soft colour-dodge band in the art's own colour (patchy along its length, blurred,
  invisible on the black frame, never white ruler lines), ink specks, a washed-out patch (saturation blend) from 6,
  a colour ghost (misregistration drop-shadows) from 3.
- **4 and lower = wrecked:** ink rubbed off in streaks over the art that LIFT the art's own colour (colour-dodge) while the
  colour drains a little (saturation) and only a touch of grey (screen) shows on dark parts; many scratches that work the
  same way (colour-dodge + a little screen, brighter on hover); a soft grey smudge; on holo/confetti/wavey/dubbel finishes
  small foil glints show through the rub. Print at 4 and lower: colour washes out a little plus neutral grey grime.
  **No sepia:** no yellow tint, no beige wash, no brown grime.
- **Hover light:** a soft light follows the pointer over a worn card; scratches catch more light on hover.
- **Gem Mint 10** stays as today (shine only on graded slabs).

## Rule changes
1. **Centering never gets worse after printing.** In `js/app/wear.js` the 1-in-10 wear after a match picks only from
   corners, surface and print. Update `tests/proto-bench-v2/wear.spec.js` (it now expects a centering point lost).
2. **Centering at any angle, and the crease characters**, change how EXISTING copies look once (same distance, same
   number of creases, new direction and shapes). Add a line about that to the update note / changelog.

## Keep / check
- Seed: keep our `wearKey` (card id + four flaw values), so a copy looks the same everywhere (slab, Market, profile).
  Every per-card SVG id must be unique (the prototype had a shared rub-mask id bug, fixed with a counter).
- Performance: foils are the risk (every blended layer costs a phone frames, see `foil-cost.spec`). Run the foil-cost
  and foil-shimmer specs; if v4 is slower on a moving foil, merge layers or drop blends on foils first, and tell Gandalf.
- Light theme (`css/theme-light.css`) and the slab cases must still read well.

## Done means
- Condition cards everywhere use v4; the v3 condition code is removed (no dead layers).
- Tests green; new tests: centering never drops from play; same card + scores = same marks; crease character ranges;
  unique ids with many condition cards on one page.
- Screenshots in the PR: one card at 10, 8, 6, 4, 2, 1 (normal) and 4 and 1 on a holo, plus the same card as 3 copies
  at 5 to show the random centering and creases. Don't merge or deploy until Gandalf says so.
