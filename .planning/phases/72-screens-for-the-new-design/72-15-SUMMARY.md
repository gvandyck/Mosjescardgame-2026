---
phase: 72-screens-for-the-new-design
plan: 15
requirements: [NUI-04]
commit: 315a782
---

# Phase 72 Plan 15: Old-rule leftovers removed

Removed the hold-Level-3 status text and gold glow, the Quest fail pips, the "Graveyard" wording and the Phase 69 Personal Quest text stopgap; a source/CSS wording guard keeps them out.

## Changes
- `pickStatusMessage.js`: `findHold` and the `hold` kind gone. `boardRenderer.js`: no `mosje-card--hold`; pile label "Pile".
- `buildFieldTileStats.js`, `buildQuestSpecV1.js`, `buildQuestStacksHtml.js`: no `buildPips`, no `failTokens`.
- CSS: hold ring, pulse keyframes, gold chip, `data-status-kind="hold"`, `.cv2-pip`, `.cv2-tile-pips` and the pip name offset removed.
- `modalManager.js`: heading "<name>'s pile", empty text "The pile is empty." (Welloe viewer unchanged). `actionAnimations.js`: "from the pile".
- `personalQuestText.js` deleted (`git rm`); `main.js` import and the description fallback term removed.
- New `tests/ui/old-rule-wording-2-1.test.ts` (string literals whole-word, CSS selectors, stopgap deleted). Seen red before the change.
- Updated: action-flows, board-2-0-middle, board-2-0-tiles, card-field-tile-2-0, card-v1-quest vitest; quest-stacks, quest-card-tiers, board-paint-clip, card-faces-2-0-a10, graveyard-card-preview specs.

## Results
- `npm test`: 260 files / 3520 tests green. ronald-kip-stacking: 13/13.
- Playwright headless 1920x1080: quest-stacks 3/3, quest-card-tiers 13/13, board-paint-clip 8/8, card-faces-2-0-a10 5/5, graveyard-card-preview 2/2, board-layout-2.0 4 of 6 (D-21 c/d red, 72-17), slot-tiles 4 of 6 (64.1-03 red, 72-17).
- Screenshot: `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-15-old-rules-gone.png` (Level 3 Mosje with a plain L3 chip, no ring; Quest stacks without pips). The "Pile" label shows only as text in the DOM there (asserted in board-paint-clip), not visibly in the shot.

## Judgement calls
- CC-15 as planned: both buttons stay, ids and `data-pile` hooks unchanged, function names (`showGraveyardModal`) kept.
- Guard matches whole words, so a debug log mentioning `showGraveyardModal` in `main.js` is not flagged.
- MP Adjuster: `effect_mp_adjuster` is reachable only from `piecie_mp_adjuster` in `src/data/piecies.js`, which is not in `handover/cards.json` (not a starter card). Left as is (95 MP option stays); it is an old-card path.
- `graveyard-card-preview.spec.js` was not in the plan's file list but pinned the "Graveyard" heading, so it was updated to `'s pile`.
- The 2.0 modal `Welloe Graveyard` Place name in data is a card name, untouched.

## Deviations
None beyond the extra spec above.
