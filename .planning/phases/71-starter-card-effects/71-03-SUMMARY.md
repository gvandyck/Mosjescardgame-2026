# Phase 71 Plan 03: Starter food Piecies - Summary

Late Night Doner, Protein Shake, Ronald Kip and Hawaii Pizza now run on the step handler with the 2.1 numbers; Varkenspootjes uses the Binti friend check. The Ronald Kip stacking test runs on the new numbers. Commit 2d10a53.

## Changes
- `cardSteps.js`: four new entries (Doner: Power +10 until end of your next turn; Protein Shake gain 30; Ronald Kip gain 40 + draw 1 with a Ronald on the field; Hawaii Pizza gain 30 + draw 1 with a Coert).
- `stepPiecies.js`: four bound exports; old Doner / Protein Shake / Ronald Kip removed from `mpPiecies.js`.
- `piecies.js`: `needs: [{ kind: 'fieldMosjeType', type: 'PHYSICAL' }]` on Protein Shake. `piecieTargets.js`: Protein Shake loses `strength1`, Hawaii Pizza added. `givesMpPiecies.js`: Doner removed. `pendingStarterEffects.js`: Hawaii Pizza removed.
- Varkenspootjes: both Binti checks (`mpPiecies.js`, `resolveAnyTarget.js`) use `isFriend(slot, ['Binti'])`.
- `ownTargetEffects.js` (not in the plan file list): added `effect_hawaii_pizza`, required by `no-active-mosje`.

## Tests
`npm test`: 223 files, 2962 tests green (was 222 / 2956). `ronald-kip-stacking`: 7 green. New `starter-food-piecies` (13): the 10 Doner / Protein Shake / Ronald Kip / Hawaii Pizza cases failed first; the 3 Varkenspootjes cases passed at once, as the audit said.
Old tests rewritten: `piecies-ed-mp-substance-gear`, `piecies-sections-rest` (Ronald Kip +40, Amplifier case 80), `mosje-rest-b` (Ming activates Ronald Kip: 70), `physical-equipment-scaling` (flat 30), `free-activation-chain` (Jeffrey gate now uses Kannetje Melk, since the Doner gives no MP).

## Judgement calls
- Ronald Kip stacking: MP Amplifier cases removed (archived card); the Amplifier still lives in `piecies-sections-rest` where it was used with the old +50 (now 80 = 40 doubled).
- Added a level 2 -> 3 crossing case and kept the Void case in the stacking file; marked a spot for 71-04.
- In tests the Physical Need is satisfied by setting `subtype: 'PHYSICAL'` on the first slot or a Physical second Mosje; Jeffrey, The Strongman avoided (his block goes in 71-07).
- Protein Shake is refused by the existing data-needs gate, no Energy paid.

## Questions
None.

## Self-Check: PASSED
