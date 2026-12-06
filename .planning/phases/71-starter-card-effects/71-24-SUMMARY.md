# Phase 71 Plan 24: Quest rows on Phase 70 numbers, full card-library run Summary

Quest rows (93) all green on the 2.1 rules; whole `tests/ui/cards/` run once: 517 tests, 508 passed, 9 failed (40.5 min, headless 1920x1080, temp config deleted).

## Defects for the orchestrator (kind a)
None certain. One to look at: `snelle_sleutelpuntje` row (71-23) ends at 0 MP instead of 60 (the Quest roll with the extra die fails); cause not investigated here (row/fixture dice vs the Mosje's current Strength is the likely reason, not proven).

## Changes
- `tests/helpers/questCheckKit.js` (added to file list): `replaced`/`tokenOne` now assert the 2.1 rule: after one attempt the stack still has a face-up Quest, the same number of Quests, no token. Names kept.
- `quest-registry-2-0.js`: level-up lands on 10 MP (momentum_master, perfect_timing x2); sustained_assault attack is 30 (Power 20 + 10 triangle) so jab leaves opp at 20; fixture swaps for Phase 69 trait changes (Gandoe Destroyer is Str 2/Res 1, Binti Social 1, Chef Str 2): Cloude Wizard (Str 1) for sprint_race gate and sustained_assault, Martin Historian (Res 2) for never_give_up, Tuk Healer (Social 2) for team_building and form_alliance, single die [4]/[5] for tough_it_out/inspire_crowd; artistic_expression needs two Ff Haaltje Nemen (now Draw 1) for "drew 2+".
- `gandoe-michelle-synergy.spec.js` removed with `git rm` (Michelle's old Tough Gamble is gone; 71-22 covers her).
- `tests/ui/cinema/bulldozer-comeback.spec.js` (added): reads the timed effect in `state.timedEffects`; the attack is 30 - 5 (Resilient 1 star) = 25, so expected MP is before-25+25. Note: it failed once in a batch with MP 10 (quest won with dice forced to 1), passed on 2 reruns; possible dice-forcing flake.

## Red tests (9)
(b) face/layout, red before or Phase 72:
- hand-animation-perf: p95 66.7ms (known gap, Phase 62).
- cardv1-mosje live game: no `[data-action="ability"]` button (the Mosje used has an automatic ability now).
- cardv1-mosje hover popup expects "Unstoppable" name text; the face now shows the ability text only.
- card-faces-2-0-a10 level-up row: power attribute 25, spec expects 30 (stale number for the Mosje used).
- card-text-fits at 440px and 230px: `piecie_bowie_stormey` is no longer clamped, the spec's CLAMPED list is stale.
(c) other:
- place_zo_is_natuur x2 (D-33, card not changed): Bulldozer is Resilient 1 now so the Place does not apply (loses 15, got 35); the Ming row loses 15 not 20 (35). Not edited: changing the expected number would just copy game output; needs a fixture with Resilient 2 and a ruling on the triangle/floor number.
- snelle_sleutelpuntje (see above).

## The 66 red rows of Phase 70
quest 34 -> 0 red; snelle 11 -> 0 of the old rows (1 red among the new rows: Sleutelpuntje); place 9 -> 2 red (Zo is Natuur); piecie 5 -> 0; mosje 4 -> 0; chains 3 -> 0. So 64 of 66 green; the 2 left are explained above.

## Verification
node --check clean on the 3 changed files; npm test 239 files / 3332 tests green; ronald-kip-stacking 13/13.

## Self-Check: PASSED
