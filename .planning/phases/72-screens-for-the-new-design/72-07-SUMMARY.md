# Phase 72 Plan 07: Attack breakdown before Confirm - Summary

The status strip now shows Power, Triangle, Resilient and the total (from `previewAttack`) before Confirm, with a muted "Card effects can change this" note. Power 0 and fresh targets have their exact sentences. Commit a81a521.

## Changes
- New `src/ui/board/buildAttackBreakdown.js` (pure, reads `previewAttack`, 0 lines left out, blocked 'power' / 'fresh') and `getTypeWord.js`.
- `buildStripMode` preview message: `{ kind, text, lines, blocked }`; `text` unchanged for normal attacks. `renderStatusStrip` draws `div.status-strip__lines` with `div.strip-line.strip-line--<kind>` (escaped; lines are in the signature).
- Power 0 attacker: strip text "Can't attack (Power 0)" (replaces "has 0 Power: no effect"). Fresh target: toast and modal `metaLabel` read "Protected until its owner's next turn" (`getAttackTargets` reason, `runAttackFlow`).
- CSS: lines sit in the same 44 px strip row (no height change, board does not move); total bold, note muted, blocked amber.
- Pinned old text updated in `board-2-0-actions.test.ts` and `attack-action.spec.js`.

## Tests
- `npm test`: 251 files / 3451 tests green. ronald-kip-stacking: 13/13 green.
- Vitest `attack-breakdown.test.ts` seen red (module missing), then green.
- Playwright (headless 1920x1080): `attack-preview-breakdown.spec.js` 4/4, `attack-action.spec.js` 10/10 (with the batch below: 19 passed, 3 failed). Not seen red on the old strip in the browser (the vitest red covers it).
- Batch attack-action, attack-and-quest-2-0, tap-only-turn, board-layout-2.0, entry-protection: 3 red, all pre-existing: `board-layout-2.0` D-21 c/d (2 tests, known), `tap-only-turn` step 4 "one Mosje gained 35" (checked on a clean `git archive HEAD` copy of the base: fails the same way there; not caused by this plan, not in the known list).

## Screenshot
`C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-07-attack-preview.png`

## Judgement calls
- Lines are laid out in one row inside the strip (between text and buttons) rather than stacked, so the strip keeps 44 px and nothing moves; no extra height reserved.
- For blocked cases the sentence is the strip text and `lines` is empty (no duplicate).
- Rule 1 fix outside the file list: the target tile chip (`createBoardController.js`) showed bare Power (-20) while the strip said -25; it now shows the previewAttack total. Spec asserts it.
- The plan's "Res 1" Digital example is Coert (Level 1, Res 1); the spec uses Coert and Ming (Creative, no triangle).

## Leftovers
- `C:/tmp/base-72-07` (clean base copy used for the tap-only-turn check, with a node_modules symlink) could not be deleted (rm -rf was denied); delete it by hand.
- Temp config `pw-72-07.tmp.config.js` deleted.

## Self-Check: PASSED
