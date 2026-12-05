# Phase 71 Plan 24b: the last red card-library rows

All 8 targeted red tests green; no src change (every cause was in a spec/row). npm test 239 files / 3332 tests, ronald-kip 13/13.

1. place_zo_is_natuur (rows): Bulldozer is Res 1 now, so the old numbers were wrong. Rows now use FPS West (Digital, Res 1/2/2): Level 2 attacked by Physical Power 20 = 30 (triangle) - 10 (Place) - 10 (Resilient) = loses 10 (50 -> 40); Level 1 (Res 1) = 30 - 5 = loses 25 (50 -> 25). Card unchanged.
2. snelle_sleutelpuntje: ROW was wrong, game is right. The `dice` setup feeds main.js's UI rng (`nextDice`), which is only handed to the first rollQuestAttempt; when a before-roll window pauses the roll, the replay drops rng and uses the engine queue (queuedRng), so scripted dice were lost (random dice; the row passed by luck once, and "not played" was also luck-dependent). Real play has no scripted dice, so no defect. Fixed by `abilityDice` (engine queue), as the Oh nee toch niet rows do. 3 repeats green.
3. cardv1-mosje / card-faces-a10: Bulldozer Power is 20/25/30 (card-list.md), Level 2 = 25 (was 30; also the hover test line). Unstoppable is automatic with no name in the text: hover now expects "gets +10 Power"; the live test uses Cloude Wizard (manual ability) instead of Ronald (automatic). card-text-fits: Bowie & Stormey text is shorter now; the spec's own `bad` check (no text leaves its box, no cut text unflagged) is empty at 440 and 230, so CLAMPED = [].
4. bulldozer-comeback: 5/5 green before and after; likely cause is the same replay dice loss when a random opening Snelle opens a before-roll window. Both hands are now emptied before the Quest. 5/5 green after.

hand-animation-perf left alone (Phase 62 gap).
