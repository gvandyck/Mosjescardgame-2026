# Phase 72 Plan 08: Card faces and detail views in words - Summary

Commit `58686d7`. Faces, tiles and detail views use words instead of glyphs, and the dead hold-Level-3 chip is gone.

## Changes
- `getTraitWord.js` (new): Str / Tech / Art / Soc / Men / Res; `formatQuestRollsLine` uses it.
- Level 3 Mosje: face chip `LVL 3`, tile chip `L3` (no HOLD).
- `formatAbilityLine(line, { boldName })`: `buildFaceTextBox` turns bolding off for MOSJE lines (CC-11b); Piecie / Snelle / Place unchanged.
- Words instead of glyphs: detail view ("Pet synergy: x", "Good for:" / "Bad for:", hand-viewer heading), hand title "Free activation: Coert's Caravan", place banner (name only), pack overlay (INSTANT, Good for / Bad for, "Win +n MP", "Lose n MP").
- CSS glyphs on card surfaces: `styles/cards.css` snelle type-label lightning removed, "FREE" without star; `styles/board.css` Welloe-bound ghost emoji replaced by the word WELLOE (10px). (Judgement call: the plan said grep styles and remove glyphs on card surfaces.)
- Guard `tests/ui/no-glyphs-on-faces-2-1.test.ts` (5 tests): every card (all types) face, tile and panel is free of emoji / pictographs / arrows, die glyph only inside a Roll block, no HOLD, short trait words, no false bold.
- Updated pinned expectations in `card-v1-mosje`, `card-field-tile-2-0`, `card-v1-quest` vitest (HOLD chip, "Rolls: Strength"; the Card List comparison maps full trait to short word).
- New Playwright tests: `cardv1-quest` (short trait words on all 38), `cardv1-mosje` (LVL 3 / L3, no HOLD, no bold), `cardv1-place` (Place detail "Good for:", no triangles).

## Tests
- Seen red first: guard failed to load (getTraitWord missing), then the 6 pinned vitest expectations failed on the new code until updated.
- `npm test`: 252 files / 3456 tests green. ronald-kip-stacking 13/13. `node --check` clean on all changed src files and the CLAUDE.md UI list.
- Playwright (headless 1920x1080, temp config deleted): the requested batch of 12 spec files = 51 passed, 2 failed (before my 3 new tests); my 3 new tests pass.
  - `hover-dock.spec.js:65` hand-card test: known red, outside this plan.
  - `cinema/modal-preview.spec.js`: times out clicking the hand card (`body intercepts pointer events`, the hand strip is not clickable that way). It fails before any of this plan's wording is reached, so it is not caused by it; left unedited. The Place-detail check lives in `cardv1-place.spec.js` instead (opens the preview through `initModalManager(document.body).showCardPreview`).
  - Card-face specs did not pin any old text (no `HOLD`, long trait or emoji assertions), so `card-faces-2-0-a10`, `card-faces-2-0-sweep`, `cardv1-piecie/snelle/hand/board`, `card-text-fits` needed no edit and are green.

## Screenshot
`C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-08-all-text-faces.png`: board with an `L3` Alyssa tile and a Quest face in the hand. The Place detail is NOT in the shot: the detail modal backdrop is opaque, so one composed shot is not possible; the Place detail is asserted in the spec.

## Judgement calls
- CC-9: Quest "Rolls:" uses short names; trait stars stay. Snelle "Needs: ... Mental" lines were left (not the Rolls line; not named by the plan).
- CC-11b: no bold on Mosje ability lines.
- Pack overlay "Lose n MP" uses `Math.abs(failMP)` since failMP is negative.

## Seen in the screenshot, not mine (for 72-15)
- Status strip still says "Alyssa is at Level 3: TestPlayer wins at the start of their next turn" (hold rule).
- Quest tiles on the table still show the two fail pips.
- `board-paint-clip.spec.js` still pins `mosje-card--hold`.

## Deviations
None beyond the CSS glyph removal above.
