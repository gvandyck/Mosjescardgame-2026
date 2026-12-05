---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 08
requirements-completed: [SHELL-01, SHELL-02]
completed: 2026-10-27
---
# Phase 64 Plan 08: First live deploy Summary
One-liner: Gandalf said "go" (2026-10-27); the orchestrator pushed obby-2.0 (38eb728..f5ae1b5, 18 Phase 64 commits), the 2.0 workflow went green and every live check passed.
- Pre-push report: only .planning/ paths dirty (never committed); `git ls-files firebase-config.js` = 0 and not in the diff; src/version.js = `2.0-A.1`; `tests/shell` 18/18; `npm test` 2471 green at 64-07 (src unchanged since); `gh auth` ok. V4 before: `phase52-five-tiers-quest-cards` (saved to scratchpad v4-version-before.txt), last V4 run 37502036198 (2026-10-06); 2.0 version.js was 404.
- Push: `git push origin obby-2.0` by the orchestrator only. Run 40548267106 "Deploy Obby 2.0 to eightytwenty.nl/obbycardgame2" = success (7 min 43 s; first upload of ~37 MB assets, V4 runs are about 1.5 min incremental). V4 `deploy.yml` run list unchanged (no new run). Never merged into main.
- Live: `/src/version.js` = `2.0-A.1`; `cardgame2026/src/version.js` byte-identical to the pre-push value.
- 404 (all 16 checked): account, store, deck-builder, leaderboard, demo, card-editor, test-game, .planning/STATE.md, .claude/settings.json, tests/ui/helpers.js, playwright.config.js, docs/developer-handoff.md, _archive/tests/cards/test-mosjeAbilities.js, database.rules.json, firebase.json, design/card-frame-v1/card-system.png.
- 200: `/`, `/game.html`, `/src/main.js`. `noindex,nofollow` on `/` and `/game.html`. `/firebase-config.js` = `{ projectId: 'YOUR_PROJECT_ID' }`, 0 apiKey.
- Live smoke (`node scripts/live-smoke-obby2.mjs https://eightytwenty.nl/obbycardgame2/`, report only): verdict PASS, version 2.0-A.1, robots noindex,nofollow, 2 modes, 3 tiles, game started, 0 console errors, 0 page errors.
- Gaps: none. Deviations: the executor was not used for this plan; the orchestrator ran tasks 1 to 3 directly (read-only checks plus the push after the go).
