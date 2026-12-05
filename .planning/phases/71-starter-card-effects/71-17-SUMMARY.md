---
phase: 71-starter-card-effects
plan: 17
requirements: [SEFX-02]
commit: 5ee2542
---

# Phase 71 Plan 17: Places A Summary

De Box, the Gym and Coert's Caravan now follow the 2.1 text; Woonkamer (Discord) and Nieuwe Gimma are built; Skiffa was right and is pinned.

## Changes
- De Box (`placePower.js`, `questDiceSources.js`): `isFriend(slot, ['Gandoe','Michelle','Tuk'])`, so DJ 80/20 counts (D-05).
- Gym: branch removed from `placeTurnStart` (no MP loss); Power and Str die were right.
- Coert's Caravan (`getEffectiveCost.js`): 2 Energy less (floor 0) on the first Piecie costing 1+; Coert check is `friendSlotsOnField(..., ['Coert'])` (FPS Coert counts).
- Woonkamer (Discord): +1 die when the rolled trait is Tech and the roller's player has 2 live Digital Mosjes (`questDiceSources.js`).
- Nieuwe Gimma: +1 die when `state.questRollsThisTurn` is 0. Counter raised on the copy in both `rollCore` functions after the dice count; reset in `startTurn`. Dry runs and held rolls keep nothing (tested with a before-roll window open, T-71-25).
- `placeEffects.js`: both ids added to the "resolved elsewhere" cases; both removed from `pendingStarterEffects.js` (2 left: Youri's Woonkamer, Punto Banco).

## Tests
New `tests/engine/starter-places-a.test.ts`, 36 tests. 18 failed on the old code (DJ, Gym MP loss, Caravan 2-less, both new Places, pending list); the rest were "marked right" (Skiffa, Gym Power/die, Chris gets nothing, etc.). `npm test`: 235 files, 3244 tests green. `ronald-kip-stacking` 13 green. `node --check` clean on every changed src file.

## Old tests rewritten
- `place-coerts-caravan.test.ts`: real Coert id (`mosje_coert_tech`, needed for the friend check), text now "2 less" (Te Hard Gaan 2 -> 0).
- `places-turn-quest.test.ts`: Gym test now expects no MP loss.
- `fresh-ignores-places.test.ts`: 23 Places counted; Nieuwe Gimma is a Mosje Place (moves the dice probe), Woonkamer (Discord) is in PLAYER_LEVEL (the one-Mosje probe sees no change; its fresh case is in the new test file).

## Judgement calls
- Caravan (call 6): applies by itself to the first Piecie costing 1+, no player choice; adds to Hawaiishirt (3-cost Piecie with both: 0).
- Woonkamer (Discord) counts live Digital Mosjes by `subtype`, on the roller's own field, for both Quest and Personal Quest rolls.
- Nieuwe Gimma counter is state-level (only the active player rolls); a Personal Quest roll counts, refused attempts do not, a fresh roller's roll still counts as the first.
- Old `fieldHasMosjeNamed` no longer used by `getEffectiveCost` (file left in place, other users exist).

## Notes for 71-23 (Playwright rows)
`tests/ui/cards/place-registry-2-0.js` rows for Gym (turn-start MP loss), Coert's Caravan (free Piecie) and De Box need the new numbers; the UI tooltip in `handRenderer.js` ("Free activation") still tests `getEffectiveCost === 0`, which stays true only for cheap Piecies. Not run here.

## Questions
None.

## Self-Check: PASSED
