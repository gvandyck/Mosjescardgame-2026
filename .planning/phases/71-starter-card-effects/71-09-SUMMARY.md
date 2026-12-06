# Phase 71 Plan 09: Quest-roll tricks Summary

Dubbele Dosis (+2 dice) and Gekke Dobbel (+1, Jeffrey +2) are step cards giving a die grant to the player's next Quest roll this turn; Zwoele Ming Power eases the next general Quest by 1 success (floor 1, carried on the held roll as `pending.ease`); In De Groove now pays the first Chris on the field.

## Changes
- `rules/cardSteps.js` + `stepPiecies.js`: `piecie_quest_prep` = questDie 2; `piecie_loaded_dice` = questDie 1 with friendAmount Jeffrey 2. Neither has `on: 'picked'` (call 5 in the index). The two old effects are gone from `utilityDicePiecies.js`; Dikke Plaat and TweedeKANs unchanged.
- `starter/zwoeleMingPower.js` (new, in `starter/index.js`): raises `player.questEaseThisTurn`, then `pickFriendOnField` for a Ming and +10 MP via `gainFromPiecie` (pause carries `easeGiven` so the ease is not added twice).
- `isBandWin(band, dice, ease = 0)`: need = max(1, count - ease). `isPendingRollWin` passes `pending.ease` for a general Quest only. `rollCore` in `rollQuestAttempt.js` moves `questEaseThisTurn` onto `pending.ease` and zeroes it (a refused or dry-run roll uses nothing). `rollPersonalQuestAttempt` untouched, so a Personal Quest never uses or loses the ease. `expireThisTurnEffects` clears it.
- `piecieTargets.js`: `piecie_zwoele_ming_power: []`. `pendingStarterEffects.js`: `effect_zwoele_ming_power` removed.
- `turnManager.js` `applyPerfectRhythmDraw`: the Chris is `friendSlotsOnField(..., ['Chris'])[0]` (first one).

## Tests
`npm test`: 229 files, 3086 tests green (was 228 / 3068). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed src file. New `tests/abilities/starter-quest-dice-tricks.test.ts` (17): 12 failed first (Dubbele Dosis, Gekke Dobbel grants, all Zwoele cases); Dikke Plaat, the Gekke "Jeffrey who does not roll" case and In De Groove draws passed at once (marked right).

Old tests rewritten: `piecies-ed-utility` (the reroll-pause tests now use Dikke Plaat with Alyssa, Fissa Fissa!), `piecies-attack-dice-draw-rest` (Gekke Dobbel grant; the 6-dice cap test uses Dikke Plaat), `thematic-piecies` (Gekke Dobbel is a grant, not `questExtraDice`).

## Judgement calls
- In the In De Groove Chris test the Chris is `mosje_chris` (All-Rounder), not `mosje_chris_ddr`: DDR Chris's combo chain does extra free activations that muddle the slot sequence. Both have friend Chris, so the code path is the same.
- The starter board has only 3 Piecie slots, so the "third Piecie draws nothing" case refills slot 0 after the first two.
- The ease is a per-player counter that stacks (two copies = 2), consumed by the next general roll, including a trained Quest roll (which has no dice; ease then wasted). Kept simple.
- `bot/strategy/questNeeds.js` mirrors `isBandWin` but is left alone (Phase 73).
- Registry rows in `tests/ui/cards/` for these cards still pin the old text; 71-21.

## Deviations
None beyond the calls above.

## Questions
None.

## Self-Check: PASSED
