# Phase 72 Plan 05: Attachment chips on tiles and attachment list in detail views - Summary

Attachments are now chips on the Mosje tile (own and opponent, max 3), a chip tap opens the attached card's detail, and the Mosje detail and the hover dock list them with "Attachments n / max". Commit 79c1295.

## Changes
- New: `src/ui/board/getAttachmentRows.js`, `getAttachmentChips.js`, `bindChipTap.js`, `src/ui/modals/buildAttachmentSection.js`, `tests/ui/attachment-chips.test.ts` (10 tests), `tests/ui/attachment-tiles.spec.js` (5 tests).
- Edited: `toMosjeTileCards.js` (attachments, maxAttachments), `boardRenderer.js` (`appendAttachmentChips`, runs before the badge early return), `hoverZoom.js` (reads `data-attachments` / `data-max-attachments`), `getCardPanelLines.js` (attachments line), `modalManager.js` (MOSJE section + import), `styles/board-2-0.css`, `src/main.js` (test hook `attachToMosje`).

## Results
- vitest new file seen red first (missing modules). The Playwright spec was written after the implementation, so it was not seen red against old code (the hook did not exist on the old code, so it could not pass there).
- `npm test`: 249 files / 3425 tests green. Ronald Kip stacking 13 green. `node --check` clean on every changed file and the CLAUDE.md UI list.
- Playwright (headless 1920x1080): attachment-tiles 5/5, cardv1-board green, field-tile-no-overlap green, board-layout-2.0 and slot-tiles/hover-dock partly green: 5 failures, see below.
- Screenshot: `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-05-attachments.png`

## Judgement calls
- Chip placement: bottom edge of the tile at 48 board units from the bottom, above the Power / MP numbers and the level chip (26 units covered the L1 chip and POWER label in the first screenshot). `--chip-size` is `max(9px, 10 * --bu)`; the row is clipped to the tile width.
- Sideways (getemt) tiles hide their chips; the detail view still lists them.
- The detail view's panel is built without the `attachments` line (the section already shows the list); the hover dock shows the line.
- Test hook `attachToMosje` replaces index 0 when the Mosje is already full (so specs can overfill).
- The tile detail is reached through the tap tray ("Details"); the spec uses `openOwnDetails`.

## Deviations
None to the plan.

## Left red (not caused by this plan, not verified against base)
No attachments are seeded in these; I could not run the base commit (a base checkout was refused), so "pre-existing" is an inference:
- `board-layout-2.0.spec.js` D-21 c/d (1920 and 1280): expects 2 tile badges, sees 1.
- `slot-tiles.spec.js` 64.1-03 (two tests): no "Place here" hint when a Snelle is raised.
- `hover-dock.spec.js` hand-card test: paragraph count of Bowie & Stormey text 2 vs expected >= 4 (card text changed in Phase 71).
