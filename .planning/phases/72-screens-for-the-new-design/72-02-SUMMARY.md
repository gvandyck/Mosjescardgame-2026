# Phase 72 Plan 02: Personal Quest card face - Summary

A Personal Quest now draws on the card-frame-v1 face: type colour from `mosjeType`, star tier, name, and labelled Needs / Pay / Roll blocks holding the printed text unchanged. Commit bc508cc.

## Changes
- New: `src/ui/cardV1/getPersonalQuestBlocks.js`, `buildPersonalQuestSpecV1.js`.
- Edited: `buildCardV1.js` (registers PERSONAL_QUEST), `buildFaceTextBox.js` (draws `spec.blocks`, other types untouched), `getTextBoxLayout.js` + `buildPopupFace.js` (`blockCount` adds a label line per block to the fit estimate), `getCardPanelLines.js` (Personal Quest reminder after rarity), `cardRenderer.js` (`card--personal-quest`), `styles/card-face-2-0.css` (`.cv2-block*`).
- Tests: `tests/ui/card-v1-personal-quest.test.ts` (8, seen red first, includes the `<b>` escape check), `tests/ui/cards/cardv1-personal-quest.spec.js` (3, seen red with the builder disabled), 12 Personal Quests added to `card-text-fits.spec.js`.

## Results
- `npm test`: 246 files / 3385 tests green. Ronald Kip stacking: 13 green. `node --check` clean on every changed src file and the CLAUDE.md UI list.
- Playwright headless 1920x1080: 28/28 (personal-quest 3, cardv1-quest 2, cardv1-hand 3, card-text-fits 2 (all 12 PQs unclamped at 440 and 230), win-personal-quest 3, plus the rest of those files).
- Screenshot: C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-02-personal-quest-faces.png

## Judgement calls
- Blocks sit inside the existing `.cv2-text` wrapper so the clamp fade and the text-fit spec checks apply as they are.
- Screenshot: the hand is sunk by design (only card tops show), so the shot hovers one Physical card to show its full face in the dock and on the lifted card, with the four Physical cards in the hand behind.
- Unknown `mosjeType` falls back to Physical colours and label. The tier comes from `getFrameTier` (stars), so 2-3 star cards are boxed.
- Test selector: the v1 hand card is one element with classes `card-v1 hand-card`.
- Roll die glyph renders in the fallback font as a boxed glyph (unchanged text, D-10).

## Deviations
None. No stubs. Nothing red. Other face specs not in the plan's list were not run (no shared code path changed for them; blocks branch only fires with `spec.blocks`).
