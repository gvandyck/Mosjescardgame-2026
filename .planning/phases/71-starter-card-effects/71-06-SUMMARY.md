# Phase 71 Plan 06: Gear Piecies on the 2.1 text - Summary

Controller, Dancepad, Keyboard, Mouse, MagicPrompt, Schetsboek and Headset do what the card list says. Controller and Dancepad run on the step handler (10 MP plus a die bound to the picked Mosje); Mouse and MagicPrompt share one deck search that shuffles once; Schetsboek and Headset are new effect files.

## Changes
- `cardSteps.js` / `stepPiecies.js`: `piecie_controller` (gain 10, die 1 on picked), `piecie_dancepad` (gain 10, die 1 on picked only for a Chris). Old `effect_controller`, `effect_mouse` removed from `gearPiecies.js`.
- `searchDeckForTag.js` (new): options are the distinct Piecies of the tag in the deck; the answer is matched against those options; first copy to hand; `shuffleDeck` once; no match still shuffles once.
- `starter/mouse.js`, `magicPrompt.js`, `schetsboek.js`, `headset.js` (new), re-exported from `starter/index.js`.
- `piecies.js`: `needs` fieldMosjeType CREATIVE (Schetsboek) and DIGITAL (Headset). `piecieTargets.js`: Mouse, MagicPrompt, Schetsboek, Headset ask nothing; Dancepad own Mosje. `givesMpPiecies.js`: Mouse out. `ownTargetEffects.js`: Mouse out, Dancepad in. `pendingStarterEffects.js`: Dancepad, MagicPrompt, Schetsboek, Headset out.
- `pickFriendOnField.js`: also accepts the pause answer as the option object (`{ slotIndex }`), as the runner stores it (it only accepted a bare number before).

## Tests
`npm test`: 225 files, 3021 tests green (was 224 / 2995). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed src file. New `starter-gear-piecies` (21 tests): 18 failed on the old code (3 passed at once: Keyboard and two cases already right).

Old tests rewritten: `piecies-ed-mp-substance-gear` (Controller die is a grant), `equipment-scaling` (Controller grant, Mouse gives no MP), `piecies-sections-rest` (Mouse now searches the deck).

## Judgement calls
- Mouse and MagicPrompt: with one kind of gear the runner's auto-pick takes it without a pause; the shuffle log line counts the single shuffle in tests.
- Headset reveal is recorded before the friend pause and not repeated on resume (`ctx.headsetSeen`).
- Schetsboek with two identical cards in the top 2 offers one option (distinct), the other copy goes to the bottom.
- `questExtraDice` stays for Skipping Rope and other cards; Controller no longer uses it.

## Not done / for later
- Registry rows in `tests/ui/cards/` and card-face texts for these cards: 71-20/21.

## Questions
None.

## Self-Check: PASSED
