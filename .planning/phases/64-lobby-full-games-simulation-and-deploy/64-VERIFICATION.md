---
phase: 64-lobby-full-games-simulation-and-deploy
verified: 2026-10-27T18:30:00Z
status: human_needed
score: 14/14 must-haves verified
overrides_applied: 0
re_verification: false
gaps: []
deferred: []
human_verification:
  - test: "Visual sign-off of the 2.0 lobby (Play vs Bot and Watch Bots screens) and the game-over screen (Victory/Defeat card, Watch Bots headline, stats, Play again / Back to Lobby) at 1920x1080"
    expected: "Gandalf agrees the look is acceptable: deck tiles readable with stack colours, one screen with no scroll, Start button obvious, game-over card clean with no V4 wording. Screenshots were already sent to him (C:/tmp/obby-64-03-lobby.png, obby-64-03-watch.png, obby-64-05-gameover.png)."
    why_human: "Visual appearance and taste cannot be verified by grep or a DOM assertion; the specs only prove structure, 44 px targets and zero console errors."
  - test: "One real mouse play-through of a full game vs the bot on the LIVE URL https://eightytwenty.nl/obbycardgame2/ (pick a deck, Start, play turns with attack / Quest / Place, reach the game-over screen, press Play again, then Back to Lobby)"
    expected: "The game is playable end to end by a human, the bot answers, the game ends with a 2.0 Victory/Defeat screen, Play again starts a new game (new die roll, Random bot deck re-rolled), Back to Lobby returns to the two-mode lobby."
    why_human: "Real human pacing, mouse feel and the end-to-end loop on the production server cannot be automated. Specs drive the game with test hooks and bot-vs-bot; the live smoke only proves the lobby loads and a game starts."
  - test: "Open https://eightytwenty.nl/obbycardgame2/ on a real phone (Phase 65 territory)"
    expected: "The page loads and Play vs Bot starts. Known and expected: the layout is NOT phone-ready (Draw step prompt covers the board, hand over the player row, right-hand slots and Quest card cut off, truncated header buttons). This is the baseline Phase 65 will fix, not a Phase 64 failure."
    why_human: "Real device behaviour. The report-only canary (390x844 touch emulation, 0 overflow, 0 errors) cannot replace a real phone. Not blocking Phase 64 (ROADMAP: canary failures do not block)."
---

# Phase 64: Lobby, Full Games, Simulation and Deploy - Verification Report

**Phase Goal:** Anyone can open eightytwenty.nl/obbycardgame2 and play a full 2.0 game against the bot with one of the 3 Example Decks. (64-CONTEXT D-02 amends this: the lobby offers TWO modes, Play vs Bot and Watch Bots, each with a picker of the 3 Example Decks.)
**Verified:** 2026-10-27
**Status:** human_needed (all automated checks pass, no gaps; 3 human sign-off items remain)
**Re-verification:** No - initial verification

## Goal Achievement

Verification stance: SUMMARY claims were treated as untrusted. Every row below was checked against code, git, the live server, or an on-disk test artifact. The expensive suites (sim 14 min, card library 37 min, full Playwright sweep) were NOT re-run (Gandalf's cost rule); their JSON/log artifacts were cross-checked on disk and `git diff 601bb40..HEAD -- src index.html game.html styles` is empty, so no product code changed after those runs.

### Observable Truths (ROADMAP success criteria first)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: Lobby offers Play vs Bot and Watch Bots, each with a picker of the 3 Example Decks; online play, login, collection, store, deck builder hidden (code kept) | VERIFIED | `index.html` boots `<section id="lobby2">`; `src/main.js:124` `initLobbyPage` calls `initLobby2` unless `shouldShowAccountLobby`. `renderLobby2.js` builds mode switch + `buildDeckTiles` (3 decks from `getPlayerFacingDecks()`, bot rows with Random). I ran `tests/ui/lobby-2-0.spec.js` headless via a temp config (deleted): **6/6 passed**, incl. 2 modes, 3 tiles in exact order, bot row 4 radios, no `#lobby-form`/`#user-badge`/`#room-code`/store/deck-builder/leaderboard/account link visible, no link outside `#account-lobby`, no `account.html` redirect, 0 console errors. |
| 2 | SC2: Bot-vs-bot for every pairing of the 3 decks plays to an end with no console errors (U11) and Playwright specs U1-U12 all pass | VERIFIED | `tests/ui/full-game-2.0.spec.js` loops `EXAMPLE_DECKS x EXAMPLE_DECKS` = 9 ordered matchups, asserts `timedOut false`, win reason in `[LEVEL_3, KNOCKOUT]`, `errors == []`, `engineRefused == 0`. `game-collector.js:19` counts console errors + pageerror. All 12 U-spec files exist (energy-pool, attack-action, getemt-sideways, level-up-protection, quest-stacks, snelle-reaction, place-play, cooldown-turn, empty-field-summon, win-hold-level3, full-game-2.0, board-layout-2.0). On-disk `C:/tmp/obby-64-07-sweep.json`: expected 88, unexpected 0, flaky 0, skipped 0; per-file all passed (U11 9, place-play 2, etc.). Source unchanged since the sweep. |
| 3 | SC3: `npm run test:sim` runs the 2.0 rules with the 3 Example Decks: 0 crashes, timeout rate under 25% | VERIFIED | `package.json` `test:sim` = `playwright test --project=sim --workers=1`; `playwright.config.js` sim `testMatch` = only `sim-deck-matrix.spec.js` (9 ordered matchups x 10 = 90 games + gate test). Gate asserts crashes `[]` and timeout rate `< MAX_TIMEOUT_RATE (25)`. Committed `tests/ui/simulation/sim-deck-matrix-results.md`: 90/90 recorded, **0 crashes, 0% timeouts, PASS**. `C:/tmp/obby-64-06-sim.log` tail: "91 passed (13.9m)", exit 0. Old duo-deck sim specs removed (not in `git ls-files`). Gate math/aggregation unit tests re-run: `deck-matrix-report.test.ts` passes. |
| 4 | SC4: Push to `obby-2.0` deploys to /obbycardgame2 via its own workflow (same FTP secrets); push to `main` still deploys only V4; 2.0 site shows APP_VERSION starting `2.0-`, bumped per change | VERIFIED | Live, re-checked by me today: `gh run list` shows run 40548267106 "Deploy Obby 2.0 ..." success on branch obby-2.0; the only `deploy.yml` runs are older main runs (latest 2026-10-06), so the obby-2.0 push did not trigger V4. `git diff 38eb728 HEAD -- .github/workflows/deploy.yml` empty; `deploy.yml` = `branches: - main`, server-dir `/cardgame2026/`. `deploy-obby2.yml` = `branches: - obby-2.0`, server-dir `/obbycardgame2/`, exactly secrets FTP_HOST/FTP_USER/FTP_PASS. `curl .../obbycardgame2/src/version.js` -> `APP_VERSION = '2.0-A.1'`; `.../cardgame2026/src/version.js` -> `phase52-five-tiers-quest-cards` (V4 untouched). `tests/shell/` (workflow + version guards) passes. `git merge-base --is-ancestor HEAD origin/main` false: obby-2.0 never merged into main. |
| 5 | Feature-flag module and flag-gated mode list: all hidden features false, exactly Play vs Bot + Watch Bots, no "coming soon" entry (D-12, D-15, D-05) | VERIFIED | `src/config/features.js` frozen object, all six flags `false`; `lobbyModes.js` 3rd entry `requires: 'onlineRooms'`, no "coming soon"; `getLobbyModes.js` filters on `features[requires] === true`. `lobby-2-0-pure.test.ts` (36 tests) passes. |
| 6 | Start contracts unchanged (D-04, D-08, D-20): vs Bot -> `./game.html?offline=true&player=player_1` + `mosjes:offline`; Watch Bots -> `?botvsbot=true&player=player_1&deck1&deck2(&fast=true)`; Random bot deck resolved at each start | VERIFIED | `buildStartTarget.js` reviewed: normalizes first, URLSearchParams in the stated order, `offlineSession` only for vsBot, `replay` keeps the choice (not the roll). `launchGame.js` clears `mosjes:lobby`. Lobby spec test "D-04: Start vs Bot reaches the board as player_1 and clears a stale V4 room" and "D-08 Watch Bots ... starts a bot game" pass (my run). |
| 7 | Watch Bots stall is really fixed and guarded (64-04, CLAUDE.md bug workflow) | VERIFIED | `src/main.js` `runBotVsBotLoop`: `driveBotTurnSteps(gameState, botId, { humanIds: [] })` (was `[localPlayerId]`, visible in `git diff 38eb728 HEAD -- src/main.js`); `settleLocalMosjePauses` returns early when `isBotVsBot`; `isFastBots` skips the spotlight hold. Regression spec `tests/ui/watch-bots-reaction-stall.spec.js` exists (3 previously-stalled seeds, asserts `stuckMs < 5000`, not timed out, no errors); sweep JSON: 3/3 passed. SUMMARY records the red-first run (8/9 stalled before, 3/3 failed on reverted code). |
| 8 | 2.0 game-over screen keeps `#reward-overlay` + `data-win-reason`, uses 2.0 words, Play again / Back to Lobby, no Munten (D-19..D-22) | VERIFIED | `rewardOverlay.js` sets `id=reward-overlay`, `dataset.winReason/winnerId/mode`; `buildRewardOverlayHtml.js` shows Rounds, Quests won/attempted, Mosjes lost, Battle Log, Copy Log, `#reward-again-btn`, `#reward-back-btn`; no "Peak momentum"/"Biggest gain" anywhere in `src/ui/rewardOverlay.js` or `src/ui/gameOver/` (grep empty). `getGameOverHeadline.js`: Victory!/Defeat vs Bot, "<Deck> wins (Bot N)" in Watch Bots. Munten claim gated by `FEATURES.muntenRewards` (`main.js:879`, `:895`). `game-over-2-0.test.ts` 17/17 pass (my run); `game-over-2-0.spec.js` 3/3 in sweep JSON. |
| 9 | V4 multiplayer, account pages and deck-builder code kept, untouched, unreachable from the lobby (D-13, D-16) | VERIFIED | `git diff --stat 38eb728 HEAD -- src/multiplayer account.html store.html deck-builder.html leaderboard.html src/account.js src/store.js src/deck-builder.js src/leaderboard.js` is empty; all those files exist. `main.js` still imports `createRoom/joinRoom` (lines 44, 227, 248). The hidden-link item: `index.html` lines 67-69 (Build Deck / Store / Leaderboard) and the `Bot vs Bot (test)` link are inside `<section id="account-lobby" hidden>` only; no link outside it (lobby spec asserts 0 strays). V4 account-lobby specs still green in the sweep (active-deck-lobby 4, onboarding 3, offline-custom-deck 1). |
| 10 | Live hardening: placeholder Firebase config, hidden/repo-only paths 404, noindex (D-33, D-35, D-37) | VERIFIED | My curl today: `/firebase-config.js` = `export const firebaseConfig = { projectId: 'YOUR_PROJECT_ID' };` (no apiKey); 404 for account, store, deck-builder, leaderboard, demo, try-arena, .planning/STATE.md, .claude/settings.json, tests/ui/helpers.js, playwright.config.js, docs/developer-handoff.md, database.rules.json, firebase.json; 200 for index.html, game.html, src/main.js, src/version.js; `<meta name="robots" content="noindex,nofollow">` on `/` and `/game.html`. |
| 11 | Mobile canary is report-only and not in the default run (D-30) | VERIFIED | Separate `mobile-canary` project (chromium, isMobile+hasTouch, 390x844); `visual` has `testIgnore: ['**/mobile-canary.spec.js']`; `test:sim` testMatch does not include it; only `npm run test:mobile-canary` runs it. Spec uses `expect.soft` and writes screenshots before assertions. Output dir `tests/ui/screenshots/` is git-ignored. |
| 12 | Stale V4 specs deleted, none left failing or weakened (D-28, SHELL-04) | VERIFIED | `git ls-files tests/ui` has no `quest-threshold-label`, `binti-creator`, `sim-30-games`, `sim-botvsbot`, `auto-player`. `hand-animation-perf` is the single accepted red in the card library (`C:/tmp/obby-64-07-cards.json`: expected 430, unexpected 1 = "hand hover sweep: frame times failed"; Phase 62 D-01 KNOWN GAP, named in D-28). |
| 13 | Docs updated with the two modes, flags, deploy, version format, sim and the slice-C `RARITY_COPY_LIMITS` note (D-39, D-14) | VERIFIED | `docs/developer-handoff.md` has "Lobby, game over, sim and deploy (Phase 64)" (lines 57-71) incl. Watch Bots fix, deploy, `2.0-A.<n>`, D-14 note; `docs/obby-2.0/README.md` lines 33-37. |
| 14 | `obby-2.0` pushed only after Gandalf's go by the orchestrator, never merged to main (D-38) | VERIFIED | `git rev-parse HEAD origin/obby-2.0` both `f5ae1b5`; main tip `98cc965` is the pre-phase merge; `merge-base --is-ancestor HEAD origin/main` false. 64-08-SUMMARY records the explicit go. |

**Score:** 14/14 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/config/{features,lobbyModes,storageKeys}.js` | Pure-data flags/modes/keys | VERIFIED | Data only, frozen, `node --check` ok |
| `src/ui/lobby/*.js` (16 files: 11 pure + 5 DOM) | Lobby layer, one function per file | VERIFIED | Wired: `main.js` -> `initLobby2` -> `renderLobby2` -> `buildDeckTiles` -> `launchGame` |
| `index.html`, `styles/lobby-2-0.css` | 2.0 lobby markup + CSS | VERIFIED | `#lobby2` + hidden `#account-lobby`; noindex |
| `src/ui/gameOver/*.js`, `src/ui/rewardOverlay.js`, `styles/game-over-2-0.css`, `game.html` | 2.0 game-over | VERIFIED | Wired from `handleGameOver` -> `showRewardOverlay`; `playAgain` -> `launchGame` |
| `src/ui/game/sanitizeGameParams.js` | `?player=` / `?deck1,2=` whitelist | VERIFIED | Used at `main.js` game init |
| `.github/workflows/deploy-obby2.yml` | 2.0-only deploy | VERIFIED | Ran green live |
| `src/version.js` | `2.0-A.1` | VERIFIED | Live matches |
| `tests/helpers/{playBotGame,simCaps,seedMathRandom,servePlaceholderFirebase,placeholderFirebaseConfig,forceHumanHeldLevel3Win}.js` | Shared harness | VERIFIED | Used by U11, stall spec, sim spec |
| `tests/ui/{lobby-2-0,full-game-2.0,watch-bots-reaction-stall,game-over-2-0,mobile-canary}.spec.js` | New specs | VERIFIED | Present, substantive, pass in sweep |
| `tests/shell/{deploy-workflows,app-version}.test.ts`, `tests/ui/{lobby-2-0-pure,lobby-2-0-html,game-over-2-0}.test.ts`, `tests/sim/deck-matrix-report.test.ts` | Unit guards | VERIFIED | 98/98 passed in my run |
| `tests/ui/simulation/{sim-deck-matrix.spec,...,sim-deck-matrix-results.md}` | 2.0 sim + report | VERIFIED | Report committed, gate PASS |
| `scripts/live-smoke-obby2.mjs` | Report-only live smoke | VERIFIED | `node --check` ok; PASS live per 64-08 |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `main.js initLobbyPage` | `initLobby2` | `shouldShowAccountLobby(params, FEATURES)` false | WIRED | `main.js:124-125` |
| `initLobby2` | `launchGame` | Start button -> `onStart` | WIRED | `initLobby2.js:44-47` |
| `buildDeckTiles` | `buildDeckTilesHtml` | specs -> HTML -> `bindRadioGroup` | WIRED | lobby spec renders 3/4 tiles |
| `resolveQuestAttempt` | `countQuestAttempt` | once per attempt | WIRED | counter tests pass; MP unaffected (+25/-15 unit case) |
| `handleGameOver` | `showRewardOverlay` | headline + summary + `onPlayAgain` | WIRED | `main.js` ~895 |
| `playAgain` | `launchGame` | `getReplayChoices` | WIRED | `main.js` ~905 |
| `runBotVsBotLoop` | `driveBotTurnSteps` | `humanIds: []` | WIRED | `main.js` diff |
| `sim-deck-matrix.spec` | `playBotGame` | one call per game | WIRED | spec reviewed |
| `git push obby-2.0` | `deploy-obby2.yml` | `on: push: branches: [obby-2.0]` | WIRED | Live run 40548267106 success |

### Data-Flow Trace (Level 4)

| Artifact | Data variable | Source | Real data? | Status |
|----------|---------------|--------|------------|--------|
| Lobby deck tiles | `decks` | `getPlayerFacingDecks()` -> `STARTER_DECKS` filtered to 3 Example Decks | Yes (descriptions/starting Mosje asserted against `exampleDecks.js`) | FLOWING |
| Game-over stats | `summary` (rounds, quests, mosjes lost) | `buildGameSummary(gs)` from engine state incl. `questStats` counter | Yes (spec asserts values after a forced win) | FLOWING |
| Sim report | `records` | `playBotGame` on the real game page | Yes (90 real games) | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Pure lobby layer, shell guards, sim report math, markup guard, game-over builders | `npx vitest run tests/shell/ tests/ui/lobby-2-0-pure.test.ts tests/sim/deck-matrix-report.test.ts tests/ui/lobby-2-0-html.test.ts tests/ui/game-over-2-0.test.ts` | 6 files, 98/98 passed | PASS |
| Lobby live in a browser | `playwright test lobby-2-0.spec.js` (temp headless config, 1920x1080, deleted after) | 6/6 passed, 0 console errors | PASS |
| Syntax of key + changed files | `node --check` one at a time on 19 files (main.js, version.js, UI list from CLAUDE.md, lobby/gameOver/config files, harness, specs, live-smoke script) | no output | PASS |
| Live version, V4 untouched | `curl .../obbycardgame2/src/version.js`, `.../cardgame2026/src/version.js` | `2.0-A.1` / `phase52-five-tiers-quest-cards` | PASS |
| Live hidden paths 404, placeholder config, noindex | `curl -w '%{http_code}'` x18 + body greps | 13 x 404, 5 x 200 as expected, noindex x2 | PASS |
| Deploy runs | `gh run list` (read-only) | obby-2.0 run success; no new V4 run | PASS |
| Not re-run by design | sim (14 min), card library (37 min), full sweep | artifacts cross-checked instead (see above) | SKIPPED (cost rule) |

### Probe Execution

No probes declared in any PLAN/SUMMARY and no `scripts/*/tests/probe-*.sh` exist. SKIPPED (none applicable).

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|----------------|-------------|--------|----------|
| SHELL-01 | 64-02, 64-08 | Push to obby-2.0 deploys via its own workflow; main still V4 only | SATISFIED | Truth 4; run 40548267106; deploy.yml byte-identical |
| SHELL-02 | 64-02, 64-08 | 2.0 site shows APP_VERSION starting `2.0-`, bumped per change | SATISFIED | Live `2.0-A.1`; `app-version.test.ts` format guard |
| SHELL-03 | 64-01, 64-03, 64-05 | Lobby offers Play vs Bot + Watch Bots with 3-deck pickers; online/login/collection/store/deck builder hidden (code kept) | SATISFIED | Truths 1, 5, 6, 8, 9 |
| TEST-03 | 64-04, 64-07 | Playwright U1-U12 pass | SATISFIED | Truth 2; sweep JSON 88/88 |
| TEST-05 | 64-06 | `npm run test:sim` on 2.0 rules, 3 decks: 0 crashes, timeouts < 25% | SATISFIED | Truth 3 |

All 5 requirement IDs mapped to Phase 64 in REQUIREMENTS.md (lines 8-10, 76, 78; traceability rows 95-97, 147, 149) are claimed by at least one plan's `requirements` frontmatter. Orphaned requirements: none. All five are ticked `[x]` / "Complete" in REQUIREMENTS.md, matching the evidence.

### Anti-Patterns Found

Debt-marker scan (`TBD|FIXME|XXX`) over every src/tests/scripts/.github/index.html/game.html/styles file changed since 38eb728: no matches. No stub patterns in the new lobby, game-over, harness or workflow files (every `return`/empty check I opened carries real logic and is covered by tests).

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `.planning/ROADMAP.md` | ~561 | Bottom "Progress" table still says Phase 64 `0/TBD Not started` while the top table (line 50) and the phase checklist say `8/8 Complete 2026-10-27` | Warning (docs only) | Planning docs disagree; orchestrator should sync after this verification |
| `.planning/STATE.md` | frontmatter + "Current Position" + line 70 | `stopped_at: Completed 64-07 ... next 64-08 live deploy needs Gandalf's go`, `Phase 64 - EXECUTING, Plan 8 of 8`; line 70 still says "never `npm run test:sim` (old deck ids until Phase 64)" | Warning (docs only) | Stale; D-39 / 64-08 assign the STATE update to the orchestrator via the SDK. The executor rule in line 70 is obsolete since D-25 |
| `docs/obby-2.0/README.md` | 33 | "Live ... once Gandalf says go" | Info | Site is live now; wording is one tense behind |
| `index.html` | 66-73 | Build Deck / Store / Leaderboard links and "Bot vs Bot (test)" link remain in the DOM inside the hidden `#account-lobby` | Info (known, accepted) | Not visible, no stray copy outside the section, target pages 404 live; spec guards it |
| `src/main.js` / `index.html` | 139-165 | `/?testGuestDeck=1` (and `testOnboarding`, `testActiveDeck`) on the live site reveals the hidden V4 lobby with dead links | Info (accepted, D-13 / T-64-04) | Existing V4 test hooks; no account data exists (placeholder Firebase) |
| `tests/ui/*.test.ts` | - | Playwright's default `testMatch` also collects the vitest `.test.ts` files under `tests/ui` (20 existed before the phase, +3 added by it), so `playwright test --project=visual` with no path fails at collection | Info (pre-existing convention) | Specs run by path as always; not part of any success criterion |

### Report-only observations (not failures, by D-27)

- Sim "Sanity vs desk sim": the only flag is median rounds 22 vs band 10-20 ("check for a rules bug"); the planner's engine-only replay also measured 22, so it comes from the rules, not the harness. Attack share 75.4% and seat-1 win rate 50% are in band.
- Balance signal for the parked balancing work: Taksen 67.5% non-mirror win rate vs Regelaars 40% / Creatievelingen 42.5%.
- Mobile canary (report only): 0 overflow, 0 errors, game started; Phase 65 will still see clipped content (listed in 64-07-SUMMARY).

### Human Verification Required

#### 1. Visual sign-off of lobby and game-over screen

**Test:** Look at the lobby (both modes) and the game-over screen at 1920x1080 (screenshots already sent to Gandalf).
**Expected:** Looks right to Gandalf; nothing V4-ish or cramped.
**Why human:** Visual appearance and taste.

#### 2. Real mouse play-through on the live URL

**Test:** On https://eightytwenty.nl/obbycardgame2/ play one complete game vs the bot with the mouse, then Play again, then Back to Lobby.
**Expected:** Playable end to end; 2.0 Victory/Defeat screen; Play again starts a fresh game; Back to Lobby works.
**Why human:** Real human interaction on the production server; the live smoke only proves "a game starts".

#### 3. Real phone opens the URL (Phase 65 baseline)

**Test:** Open the live URL on a phone.
**Expected:** Loads and starts a game; layout is known not to be phone-ready yet (Phase 65 owns it).
**Why human:** Real device; not blocking Phase 64.

### Gaps Summary

No gaps. All four ROADMAP success criteria and the ten plan-level truths hold in the codebase and on the live server, all five requirement IDs are covered, and the amended D-02 wording matches ROADMAP criterion 1 and SHELL-03. The only open items are Gandalf's three human sign-offs (visual look, one real mouse game on the live URL, a real phone) and a small planning-doc sync (ROADMAP bottom progress table, STATE.md position/resume text, README tense) that belongs to the orchestrator after this verification. The accepted `hand-animation-perf` red (Phase 62 D-01) is unchanged and is not part of U1-U12.

---

_Verified: 2026-10-27_
_Verifier: Claude (gsd-verifier)_
