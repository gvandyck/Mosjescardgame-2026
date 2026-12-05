# Phase 72 Plan 06: Timed effect tag lines on Mosje tiles - Summary

Timed effects, die marks and the Blensen! shield show as tag lines (max 2, then "+N more") on Mosje tiles, own and opponent, read from state.

## Changes
- New: `src/ui/board/describeTimedEffect.js`, `getTimedEffectTags.js`, `tests/ui/timed-effect-tags.test.ts` (13 tests, seen red first), `tests/ui/timed-effect-tags.spec.js` (3 tests, seen red first).
- Edited: `toMosjeTileCards.js` (`tags`), `boardRenderer.js` (`appendTimedTags`), `styles/board-2-0.css`, `src/main.js` (hooks `addTimedEffect`, `addQuestDiceGrant`), `src/engine/durations/getTimedTotal.js` (the `counts` rule exported as `countsForSlot`; the only engine touch, behaviour unchanged).

## Wording table as built
- power: untilEndOfYourNextTurn "+N Power until end of next turn"; thisTurn "+N Power this turn"; duringOpponentsNextTurn "+N Power during opponent's next turn"; whileAttached "+N Power while attached"; whilePlaceStays "+N Power while the Place stays"; negative uses U+2212.
- noLevelDrop + untilEndOfYourNextTurn: "Can't drop a level until end of next turn" (other durations: no tag).
- die grant bound to the slot and card: "Rolls n die/dice less on its next Quest" / "Rolls n more die/dice on its next Quest"; grants without slotIndex are not shown.
- Blensen! shield for the owner this turn: "Shielded from cards this turn" (kind shield). Other tags kind effect.

## Results
- `npm test`: 250 files / 3442 tests green. Ronald Kip stacking 13 green. `node --check` clean on all changed files and the CLAUDE.md UI list.
- Playwright headless 1920x1080: timed-effect-tags 3/3, attachment-tiles 5/5, board-layout-2.0 + slot-tiles 7 pass / 4 fail (the known reds: D-21 c/d x2, 64.1-03 x2).
- Screenshot: `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-06-timed-tags.png` (Alyssa with 2 tag lines, "+1 more" and a Dumbbells chip).

## Judgement calls
- Tags sit at 48 board units from the bottom (above the Power/MP numbers); with a chip row they move up by one chip height plus 8px. `--chip-size` for tags is `max(8px, 9 * --bu)`, one unit smaller than the chips. Tag background is a dark translucent strip for legibility over art.
- Sideways tiles hide tags (like chips); the effects stay in state.
- The Alyssa test uses the real `unstoppableTrigger`; Ctrl+S and Ronald's mark use their real writers.
- The "Fresh" pill is not duplicated as a tag.

## Deviations
None. No stubs. Left red: only the known items outside this plan (verified above: 4 failures in board-layout-2.0 / slot-tiles).
