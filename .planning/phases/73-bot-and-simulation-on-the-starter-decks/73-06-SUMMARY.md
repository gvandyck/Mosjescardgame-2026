# Phase 73 Plan 06: Starter-deck sim and report Summary

Sim matrix and U11 now play the three starter decks; the report shows Personal Quest counters and game length in turns and pairs.

- Commit: see `git log` (feat(73-06): starter-deck 3x3 simulation and report)
- npm test: 278 files / 3765 tests green; ronald-kip-stacking 13 green.
- Changed: game-collector.js (pqRolls/pqWins), aggregate-deck-stats.js (pqWinRate, medianPairs, p90Pairs), build-deck-matrix-markdown.js (title, columns, guide), sim-deck-matrix.spec.js (PH/DG/CR), full-game-2.0.spec.js (getPlayerFacingDecks), DECK-MATRIX-TESTPLAN.md, deck-matrix-report.test.ts.
- Calls: `Median rounds` column renamed `Median turns` in the Decks table too; sanity section untouched (its desk-sim "15 rounds" comparison is now in pairs vs our turns; the orchestrator should read medianPairs against it).
- Not run: browser, sim, U11.
