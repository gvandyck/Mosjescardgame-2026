# Phase 73 Plan 01 Summary

getPersonalQuestPlan (keeper, phase, holds), personalQuestWinChance, choosePersonalQuest picks best chance, pqValues tuning file.

Tests: npm test 274 files / 3683 tests green; ronald-kip-stacking green.

## Judgement calls
- Plan said "any 2 the same with 7+ dice capped at 6 = 1". With 6 dice and 6 faces the exact chance is 1 - 6!/6^6 = 0.9846 (pigeonhole needs 7 dice). Kept the exact math; test asserts 0.9846.
- Extra file src/bot/strategy/pqHoldLists.js (the plan allowed a helper split) keeps the plan function under 80 lines.
- Plan shape also has keeperIndex (needed by later plans).
- Gear/pet skip works for both `tag` entries and `name` entries (name looked up in PIECIES).
- Test for best chance uses technical stars as dice: 2 dice -> Headshot, 3 dice -> Vibe Coded.
