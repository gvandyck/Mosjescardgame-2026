---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 05
requirements-completed: [SHELL-03]
completed: 2026-10-27
---
# Phase 64 Plan 05: 2.0 game-over screen Summary
One-liner: a finished game ends in the 2.0 screen (Victory/Defeat vs Bot, "<Deck> wins (Bot N)" in Watch Bots, rounds + Quests won/attempted + Mosjes lost from engine data, no V4 tiles, no Munten) with Play again / Back to Lobby; `?player=` / `?deck1|2=` are validated and game.html is noindex.
- Files: `src/engine/quests/countQuestAttempt.js` (display-only `questStats`, one call in `resolveQuestAttempt`), `src/ui/gameOver/` (buildGameSummary, getGameOverHeadline, getReplayChoices, buildRewardOverlayHtml), `src/ui/game/sanitizeGameParams.js`, `src/ui/rewardOverlay.js` rebuilt, `src/main.js` (V4 gameStats / trackPeakMP / defeat counting deleted, `playAgain` via `launchGame`, Munten claim behind `FEATURES.muntenRewards`, seats `Bot 1` / `Bot 2`), `styles/game-over-2-0.css`, `game.html`, `tests/helpers/forceHumanHeldLevel3Win.js`, `tests/ui/game-over-2-0.{test.ts,spec.js}`.
- Commits: 5f79ce5 (counter + pure builders + 17 vitest cases), 6c50fab (overlay, main.js, css, game.html), 601bb40 (helper + spec). Nothing pushed.
- Red first: `game-over-2-0.test.ts` failed to load (modules missing) before the builders existed.
- Tests: game-over spec 3/3 (zero page/console errors, 1920x1080, all 3 buttons >= 44 px, card needs no scroll); `full-game.spec` 6, `win-hold-level3` 4, U11 `full-game-2.0` 9/9: 19/19 headless. `npm test` 190 files / 2448 tests green; `node --check` ok per file (7 new/touched + the CLAUDE.md UI list).
- MP / Quest caution: counter sits after `advanceQuestStack`, before `checkVictory`, reads nothing; `quest-attempt.test.ts` 17/17, Ronald Kip stacking test 2/2, plus a unit case that Steady win is still +25 / fail -15. Sim not run (64-06).
- Live URL check (one-off, not in the suite): `?botvsbot=true&player=player_9&deck1=NOT_A_DECK&deck2=<script>` loads a normal Watch Bots game, 0 errors.
- Deviations: (1) 3 commits (per task) instead of the plan's single commit, as in 64-04. (2) `tests/ui/screenshots/game-over-2-0-vs-bot.png` is git-ignored and copied to `C:/tmp/obby-64-05-gameover.png`. (3) Back to Lobby is the primary button only when Play again is absent (online); otherwise Play again is gold. (4) Dead V4 `.stat-tile` rules stay in `styles/main.css` (not in the plan's file list).
- Notes: Play again drops `testMode` (it goes through `./game.html?...` like the lobby Start); SHELL-03 was already ticked by 64-03. Known stubs: none. Threat flags: none new. Self-Check: PASSED.
