# Phase 71 Plan 23: Snelle and Place registry rows Summary

Card-test-library rows for the 8 starter Snelle and 9 starter Places on the 2.1 text, Jensen! chains moved to targeting cards, registry-pending list empty.

## Results (real game, headless 1920x1080, temp config deleted)
- snelle-cards-2-0.spec.js: 36 rows, all pass
- snelle-chains-2-0.spec.js: 5 tests, all pass
- place-cards-2-0.spec.js: 68 rows, 66 pass, 2 red (Zo is Natuur, D-33, not changed)
- Combined final run: 109 passed, 2 failed. npm test 239 files / 3332 tests green. ronald-kip-stacking 13/13 green.

## Rows
- Snelle: Aansteker (was Momentum Rush row), Chris's Handdoek (new, with and without a Chris), Ff Haaltje Nemen (draw 1), Je Weet Niet, Jensen! (Varkenspootjes, Kleine Taks, non-targeting Kannetje Melk not answered), Lucky Coin (Creative Mosje needed), Oh nee toch niet (was Emergency Healings; 1 die less, 1-die roll stays), Sleutelpuntje (+ not played case), The Protector (previewAttack-based).
- Removed: Perfect Dodge, Drain Reversal rows. Places removed: Quest Haven, Momentum Factory (no row existed), Synergy Chamber, Drain Zone, Boxing Ring.
- Places: Gym (Str die, no turn-start loss), De Box (DJ 80/20, Str die, others get none), Coert's Caravan (second Piecie full price), Ronnie's Kitchen, Woonkamer (Discord), Youri's Woonkamer, Nieuwe Gimma (first roll only), Punto Banco (win, tie, No); Digital fixtures use Ming Predictor (Ming Natural is Creative now); The Void row uses Bijna Welloe instead of Emergency Healings (that id is Oh nee toch niet now).
- Chains: Jensen!/Frenssen!/Blensen! on Varkenspootjes; "Harde Didde + Jensen!" and "Klaar Met Jou + Jensen!" replaced by one chain on Varkenspootjes and one on Kleine Taks (those cards do not target).
- Helper: new `setQuestFaceUp` trigger kind in `tests/helpers/mosjeCardTrigger.js` (pins the face-up Quest between two rolls). `REGISTRY_PENDING` is now empty. `src/main.js` was not changed.

## Deviations
- Fixture swaps (rule/data changes, not game output): Jisca -> Cless Teacher for Mental 2 (Counter Strikka, Jammertje), Counter Strikka needs a pick of the new target (/Michelle/) since 2+ legal targets exist.

## Red / disagreements
- Zo is Natuur, 2 rows red (Resilient 2 Bulldozer, non-Resilient Ming): not changed per D-33.
- Card text vs data: Jammertje Gepakt! and Counter Strikka text in card-list.md say Tech, but the code requires Mental (booster cards, out of scope); the rows follow the code.

## Self-Check: PASSED
