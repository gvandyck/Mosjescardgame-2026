---
phase: 71-starter-card-effects
plan: 19
requirements: [SEFX-03, SEFX-04]
key-files:
  created:
    - tests/helpers/personalQuestKit.js
    - tests/engine/starter-personal-quests-physical.test.ts
    - tests/engine/starter-personal-quests-digital.test.ts
    - tests/engine/starter-personal-quests-creative.test.ts
---

# Phase 71 Plan 19: Personal Quest tests Summary

Each of the 12 starter Personal Quests now has its own test of Needs, Pay and Roll against the real attempt (rollPersonalQuestAttempt + resolvePersonalQuestAttempt), plus the Knocked Down, Not Out ruling.

## Results
- 62 new tests (22 Physical, 19 Digital, 21 Creative). `npm test`: 239 files / 3332 tests green (was 236 / 3270). Ronald Kip stacking test green.
- No src change. All 12 cards were right, as the audit said, so the tests passed at once.
- Red proof: for every card one expected value in its test was changed, the file went red, and the value was put back (17 mutations, all red).

## Judgement calls
- Charge! "31+ MP": MP is always a multiple of 5, so 31 cannot exist in play and a normal resolve rounds 1 MP to 0. The test uses 30 (refused) and 35 (pays 30, left on 5).
- Knocked Down, Not Out is tested with a real attack loss (applyMpLossToSlot), a real failed Quest (finish on tough_it_out), and payMpCost for the Te Hard Gaan price (not a full Te Hard Gaan activation; 71-05 tests that). startTurn is used twice to show the window stays open for the owner's next turn and closes one turn later.
- Sterke Jongen with Dumbbells paid: the Dumbbells' die is not counted since Pay happens before the dice are counted (3 dice with 2 Str stars + Gym).
- Lucky Crescendo's reroll and DJ 80/20 / Je Weet Niet use the real reaction windows (piecieReroll:1, djReroll:0, snelle_jeweetniet).

## Deviations
None.

## Known stubs
None.

## Self-Check: PASSED
