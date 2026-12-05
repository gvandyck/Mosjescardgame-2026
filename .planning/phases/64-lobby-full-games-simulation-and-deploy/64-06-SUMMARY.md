---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 06
requirements-completed: [TEST-05]
completed: 2026-10-27
---
# Phase 64 Plan 06: 2.0 simulation (npm run test:sim) Summary
One-liner: `npm run test:sim` is now the 2.0 deck matrix (3 Example Decks, 9 ordered matchups x 10 games, seeded, with a D-26 crash/timeout gate) and its full run passed: 90/90 games, 0 crashes, 0% timeouts.
- Files: `tests/ui/simulation/{game-collector,aggregate-deck-stats,build-deck-matrix-markdown,sim-deck-matrix.spec}.js`, new `build-sanity-checks.js`, `evaluate-sim-gate.js`, `build-sim-record.js`, `tests/sim/deck-matrix-report.test.ts` (23 cases), `playwright.config.js` (sim `testMatch` = one spec), `DECK-MATRIX-TESTPLAN.md`. Deleted: `sim-30-games`, `sim-botvsbot`, `auto-player` (plus the ignored V4 report JSONs on disk).
- Commits: 9cf8f83 (report pipeline, vitest first: failed to load before the modules existed), 7a32d5b (spec, config, V4 removal), e4a3a59 (run report). Nothing pushed.
- Run (log `C:/tmp/obby-64-06-sim.log`): smoke 9/9 in 1.3 min, full run 91 tests passed in 13.9 min. 90/90 recorded, 0 crashes, 0 timeouts (max 66 rounds, longest stall 0.5 s), 0 engine-refused. TEST-05 ticked.
- Shape (report only): median 22 rounds, p90 40; attack share 75.4%; seat 1 wins 45/90 = 50%; LEVEL_3 x55, KNOCKOUT x35. Decks (non-mirror, 40 games each): Taksen 67.5%, Creatievelingen 42.5% (seat 1 55% / seat 2 30%), Regelaars 40%.
- Sanity vs desk sim: only median rounds is flagged (22 vs band 10-20); it equals the planner's engine-only 22, so the shape comes from the rules, not the harness. Attack share and seat 1 are in line. Taksen at 67.5% is the one balance signal; balancing stays parked.
- `npm test` 191 files / 2471 tests green; `node --check` ok per file.
- Deviations: (1) 3 commits (per task), as in 64-04/05. (2) Two pure files beyond the plan's list, `evaluate-sim-gate.js` and `build-sim-record.js`, so vitest can pin the gate math and the crash definition (T-64-27). (3) `sim-deck-matrix-report.json` is gitignored (.gitignore line 44), so only the tracked `sim-deck-matrix-results.md` is committed; the JSON stays local. (4) The plan's `sim-30-games`/`sim-botvsbot` JSON reports were untracked; deleted from disk only.
- Notes: `playwright test --project=visual --list` with no path fails on the 23 vitest `.test.ts` files under `tests/ui` (default testMatch; from earlier phases, not this plan); running specs by path works. Known stubs: none. Threat flags: none new. Self-Check: PASSED.
