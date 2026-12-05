---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 04
requirements-completed: []
completed: 2026-10-27
---
# Phase 64 Plan 04: U11, Watch Bots stall fix, stale specs Summary
One-liner: U11 plays all 9 ordered matchups bot vs bot to LEVEL_3/KNOCKOUT with zero errors; the Watch Bots halt (humanIds [player_1] while player_1 is a bot) is reproduced live, fixed in `src/main.js`, guarded, and 2 stale V4 specs are gone.
- Files: `tests/helpers/{simCaps,seedMathRandom,playBotGame}.js`, `game-collector.js` (console errors count, `getMetrics()`), `tests/ui/full-game-2.0.spec.js`, `watch-bots-reaction-stall.spec.js`, `src/main.js` (runBotVsBotLoop `humanIds: []`, `settleLocalMosjePauses` no-op in Watch Bots, `isFastBots` skips the 60 ms + 1500 ms spotlight hold). Deleted: `quest-threshold-label`, `simulation/binti-creator` (Card List line 315).
- Commits: 970a20f (harness, collector, 2 deletions), 1f24187 (fix, regression spec, U11). Nothing pushed.
- Red first: U11 on the unfixed code: 8 of 9 stalled to the 120 s cap, all `stuckWhat reaction:player_1`, no errors, stuck 74-119 s (only Creatievelingen vs Regelaars finished). Stall spec on the unfixed `main.js`: 3/3 failed (stuckMs 59 s, 59 s, 34 s, limit 5 s); with the fix 3/3 pass (2, 6, 10 s).
- Causality: main.js reverted with `git checkout -- src/main.js` (fix saved as a patch, then `git apply`), not `git stash` (the stash list is shared; same effect).
- Green: U11 9/9 (seeds 6411-6419 unchanged), 2 to 52 rounds, 1.9 to 27.2 s, stuck 0 ms everywhere. Human-side `snelle-reaction`, `full-game`, `turn-flow-2-0`, `tap-only-turn` 19/19. `npm test` 189 files / 2431 tests; `node --check` ok per file; `grep "Math.random\s*=" src` empty.
- Deviations: (1) 2 commits (per task); U11 spec is in commit 2 so no commit is red. (2) Stall spec uses 3 pairs, 60 s cap (6412 took 23 s, too close to 40 s); `isFastBots` is `isBotVsBot && fast=true` so vs Bot never speeds up. (3) `test-results/` (gitignored) not deleted: `rm -rf` was denied by the permission system.
- Notes: the old sim specs (`sim-30-games`, `sim-botvsbot`, `sim-deck-matrix`) abort `firebase-config.js`, so the collector's console-error rule would trip them; 64-06 replaces them with the placeholder helper. `turn-flow-2-0.spec.js` has an older test labelled "U11" (End Turn confirm), a name clash only.
- TEST-03 left unchecked (needs U1-U12 in the 64-07 sweep). Known stubs: none. Threat flags: none new. Self-Check: PASSED.
