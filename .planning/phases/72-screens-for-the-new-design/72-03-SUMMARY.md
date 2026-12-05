# Phase 72 Plan 03: Shared chip and tag-line components - Summary

Pure builders for chips, chip rows (+N more) and tag lines (max 2, +N more), with a stylesheet linked in game.html. No screen uses them yet (72-05 and 72-06 do).

## Changes
- New: `src/ui/chips/chipKinds.js`, `buildChipHtml.js`, `buildChipRowHtml.js`, `buildTagLinesHtml.js`, `styles/chips.css`, `tests/ui/chips.test.ts` (16 tests, seen red first).
- Edited: `game.html` (link after selection-modal-cards.css).

## Results
- `npm test`: 247 files / 3401 tests green. Ronald Kip stacking: 13 green. `node --check` clean on the new files and the CLAUDE.md UI list.
- No browser run and no screenshot (shared piece, no screen).

## Judgement calls
- Kind colours: gear = Piecie green, pet = Place violet, protector = Snelle gold, effect = Digital teal, shield = Creative purple, neutral = slate.
- Tag lines carry the same kind colour as a 2px left border (via the same `CHIP_KINDS` table).
- Label cut: 13 characters plus an ellipsis (14 total); the full label stays in `title`.
- One test initially used a 15-character label that the cut shortened; the test was fixed, not the builder.

## Deviations
None. No stubs. Nothing red.
