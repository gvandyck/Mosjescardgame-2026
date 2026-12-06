# Phase 64: Lobby, Full Games, Simulation and Deploy - Context

**Gathered:** 2026-10-25 (updated the same day after Gandalf's reply, see D-01)
**Status:** Ready for planning. All decisions below are ASSUMED by Claude (Gandalf declined the discuss questions). Skim D-01 to D-05 first; they change the roadmap text.

<domain>
## Phase Boundary

Anyone opens eightytwenty.nl/obbycardgame2 and plays a full 2.0 game from one lobby, in either of **two ways**: Play vs Bot or Watch Bots (bot vs bot). Both use the 3 Example Decks (Taksen, Regelaars, Creatievelingen). The phase also proves it: Playwright specs U1-U12 pass, `npm run test:sim` runs the 2.0 rules with 0 crashes and a timeout rate under 25%, and a push to `obby-2.0` deploys the site through its own workflow while `main` still deploys V4 only.

**Player vs Player is online** (two real people on different devices, signed in with a Google or email account, e.g. PC vs phone). That is the new, separate Phase 67 and is NOT built here. Phase 64 only keeps the lobby ready for it (D-15).

Requirements: SHELL-01, SHELL-02, SHELL-03 (amended, see D-02), TEST-03, TEST-05.

Out of scope (other phases): online Player vs Player with accounts and rooms (Phase 67), collection / store / deck builder / leaderboard (slice 2.0-C), phone layout and gestures (Phase 65), board-tile tier look (Phase 66), balancing (parked).

</domain>

<decisions>
## Implementation Decisions

### How this context was made (read first)
- **D-01:** At the gray-area prompt Gandalf answered (2026-10-25): "none - just make assumptions based on wanting this game to be playable for either BOT vs BOT, Players vs bot, player VS player. ask no questions." So no discussion took place. Every decision here is a Claude assumption chosen to be cheap, reversible and consistent with Phases 62/63. Planner: treat them as locked unless Gandalf edits this file; do not re-ask. **Follow-up reply (same day):** Claude had read "player VS player" as two people on one device. Gandalf corrected it: player 1 on a PC and player 2 on a mobile somewhere else, entirely different people each with a Google or email account, 2 real humans. The same-device design was dropped and the online work became Phase 67.

### Modes (this amends the roadmap)
- **D-02:** The lobby offers two modes, not "only Play vs bot". Proposed rewording (not yet applied to ROADMAP.md / REQUIREMENTS.md, because the edit-phase workflow needs Gandalf's confirmation; apply it at plan time): criterion 1 = "The 2.0 lobby offers Play vs Bot and Watch Bots, each with a picker of the 3 Example Decks; online play, login, collection, store and deck builder are hidden (code kept)." SHELL-03 gets the same wording. Everything else in the roadmap entry stands.
- **D-03:** **Player vs Player is online and is NOT part of Phase 64.** V4 already has working multiplayer code that `main.js` still carries, so Phase 67 reuses it instead of rebuilding. What remains: a Firebase config for the 2.0 site (a second project or the existing one, decided in Phase 67), login on the 2.0 site (Google or email), rooms, proof that the sync works on the 2.0 state, and the Phase 65 phone layout. It is Phase 67 (added to the roadmap 2026-10-25, depends on 64 and 65). Same-device hot-seat was considered and dropped.
- **D-04:** **Play vs Bot** is the default mode and keeps today's contract: human is `player_1`, `sessionStorage` key `mosjes:offline`, URL `game.html?offline=true&player=player_1`. **Watch Bots** keeps today's `game.html?botvsbot=true&deck1=<id>&deck2=<id>` (+ `fast=true`). These URL and storage contracts do not change, so `seedOfflineSession`, `GAME_URL_TEST` and the sim keep working.
- **D-05:** Online play stays out of the lobby entirely: no disabled "coming soon" tile (clean lobby, code kept). Phase 67 adds the mode (D-15).

### Lobby screen
- **D-06:** One screen. Top: two big mode buttons (Play vs Bot selected by default · Watch Bots). Below: the deck pickers for that mode. Bottom: one big Start button. No page scroll at 1920x1080.
- **D-07:** **Deck tiles, not a dropdown.** Three large tiles per picker, the whole tile is the button (at least 44 px, keyboard focusable, clear selected state, radio semantics). A tile shows the deck name, the stack colour (Fighting orange, Digital teal, Artistic purple, same tokens as Phase 63 D-10), the one-line `description` from `exampleDecks.js`, and the starting Mosje's name. Built once as a generic function (`buildDeckTiles(decks, { selectedId, onSelect })`, one function per file, CLAUDE.md "build once, reuse") and used by every picker, including Phase 67's room screens later.
- **D-08:** Pickers per mode: **Play vs Bot** = your deck (3 tiles) + "Bot plays" as a compact row: Random (default) · Taksen · Regelaars · Creatievelingen (mirror allowed, `pickBotDeck` stays for Random). **Watch Bots** = one row per bot, each with Random + the 3 decks, plus a speed switch Normal · Fast (Fast = `fast=true`).
- **D-09:** **Names are optional.** Play vs Bot prefills "Player" (max 18 characters as today); Watch Bots needs no name. Last mode, decks and name are remembered per browser in `localStorage` (wrapped in try/catch; the page works without it). Phase 67 replaces the typed name with the account name for signed-in players.
- **D-10:** Removed from the lobby UI: Create/Join Room and room code, the "Play Offline" checkbox, "Starter Deck" select, active-deck panel, onboarding picker, Build Deck / Store / Leaderboard links, user badge with Sign out / Delete account, and the "Bot vs Bot (test)" dev link (replaced by the Watch Bots mode). The version badge stays.
- **D-11:** The lobby never calls Firebase auth and never redirects to `account.html` (today it does when there is no Firebase config). Copy stays English, same tone as today ("Build your squad. Pick your deck. Enter the arena.").

### Hiding the unfinished features (code kept)
- **D-12:** One small pure-data flag module (suggested `src/config/features.js`: online rooms, accounts, store, deck builder, leaderboard, Munten rewards, all `false` in slice A). The lobby builder and the game-over screen read it; nothing is deleted. Phase 67 and slice C flip flags instead of rewriting.
- **D-13:** No spec may be left failing or weakened by the hiding. The V4 account-lobby specs (`active-deck-lobby`, `onboarding-starter-deck`, `offline-custom-deck`) test code that stays in the repo for later slices. Preferred: their existing test-only URL params (`testOnboarding`, `testActiveDeck`, `testGuestDeck`) re-enable the hidden account lobby, so the specs run unchanged. Fallback if that is costly: retire them to a clearly named parked folder with a KNOWN GAP note. Planner decides, but silent skipping is not allowed.
- **D-14:** `deck-builder.js` still enforces the V4 `RARITY_COPY_LIMITS`. Hidden in slice A, so it only stays a note for slice C.

### Online readiness (no online play in this phase)
- **D-15:** The mode switcher is built from a mode list gated by the D-12 flags, so Phase 67 adds "Play a friend (online)" by turning on `onlineRooms` instead of rewriting the lobby. In Phase 64 the list has exactly Play vs Bot and Watch Bots.
- **D-16:** The V4 multiplayer code (`src/multiplayer/*`, the create/join branch of `initLobbyPage`) stays in place, untouched and unreachable. Phase 64 does not port, test or delete it.
- **D-17:** `localPlayerId` stays URL-driven as today (`?player=`, `?room=`), so Phase 67 can reuse that contract.
- **D-18:** First player and the setup die roll stay as the engine does them today (Phase 55). Play again re-rolls.

### End of a game
- **D-19:** The game-over screen uses 2.0 words only. Win text comes from `describeWin` (`LEVEL_3` held to the owner's next turn, `KNOCKOUT` = no Mosje left outside the Welloe pile); both are already 2.0. No Munten line (the flag from D-12 is off). The V4 stat tiles ("Peak momentum MP", "Biggest gain") are replaced by 2.0 numbers from engine data: at least rounds played, Quests won/attempted, Mosjes lost. Battle Log and Copy Log stay.
- **D-20:** Buttons: **Play again** (same mode, same decks; a "Random" bot deck is rolled again) and **Back to Lobby**. Both at least 44 px.
- **D-21:** Headline by mode: Play vs Bot = Victory / Defeat from the human's seat; Watch Bots = "<Deck> wins (Bot 1 / Bot 2)". Phase 67 adds the two-human wording.
- **D-22:** Keep the stable hooks the sim reads: `#reward-overlay` and `data-win-reason`.

### Full-game specs (U11) and the 2.0 simulation
- **D-23:** "Every pairing of the 3 decks" = all **9 ordered matchups** (3 distinct pairings in both seat orders + 3 mirrors).
- **D-24:** **U11 `tests/ui/full-game-2.0.spec.js`** (normal suite): 1 bot-vs-bot game per ordered matchup, `fast=true`, `testMode=true`. Pass = the game reaches `#reward-overlay` with a valid win reason (`LEVEL_3` or `KNOCKOUT`), no `pageerror`, no console error, within the harness cap (D-26).
- **D-25:** **`npm run test:sim`** keeps the `sim` project (headless, workers 1). It runs ONE rewritten spec, the deck-matrix one: 9 ordered matchups x 10 games = 90 games, seat-mirrored. The old `sim-30-games` and `sim-botvsbot` specs (duo decks, V4 win reasons) are removed and the `sim` project's `testMatch` is updated. `game-collector.js`, `aggregate-deck-stats.js` and `build-deck-matrix-markdown.js` move to 3 decks and the 2.0 win reasons. After this rewrite the old "never run `npm run test:sim`" executor rule no longer applies.
- **D-26:** The engine has no turn cap, so "timeout" is a harness definition: a game that is not finished by a round cap (choose well above the desk-sim median of about 15 rounds; planner picks and reports the number) or by 120 s wall clock. **Gate (fails the run): any crash (pageerror, console error, bot-driver throw, `engine-refused` metric > 0 where it counts as a bug) and an overall timeout rate of 25% or more.**
- **D-27:** Everything else is **report only** in `tests/ui/simulation/sim-deck-matrix-results.md` + JSON: per-deck and per-seat win rate, median rounds, attack share, win-reason split, bot-quality metrics. A short "sanity vs desk sim" section (median about 15 rounds, about 74% attacks, seat 1 about 55%) flags big deviations as "check for a rules bug", never as a failure. Balancing stays parked.
- **D-28:** Stale V4 specs still red: `quest-threshold-label` (3 tests) and `simulation/binti-creator` (1 test). Per SHELL-04 each is rewritten to 2.0 if its rule still exists in 2.0, otherwise deleted; never left failing, never weakened. `hand-animation-perf` stays an accepted KNOWN GAP (Phase 62 D-01).
- **D-29:** New specs for the new lobby: a lobby spec (2 modes visible; only the 3 deck tiles; no account / room / store UI; no Firebase redirect; Start vs Bot reaches the board; Watch Bots starts a bot game). Unit tests: `APP_VERSION` guard, the lobby/deck-tile spec builders and the flag-gated mode list (pure data), a workflow guard (see D-34).
- **D-30:** **Mobile canary (from the roadmap, report-only):** a separate Playwright project (isMobile + hasTouch, 390x844): lobby -> pick deck -> Start -> board loads -> no page-level horizontal scroll, no console errors; board screenshots saved to `tests/ui/screenshots/mobile-canary/` for Phase 65. Failures are reported, never block Phase 64.
- **D-31:** The roadmap's "Known gap from Phase 57" (hand overlay covers Piecie Activate at 1280) was closed in Phase 63-08 (place-play at 1280). Phase 64 only re-runs U7 in the final sweep.

### Deploy and versions
- **D-32:** New workflow `.github/workflows/deploy-obby2.yml`: `on: push: branches: [obby-2.0]`, same steps as V4 (checkout, cache-bust with `${GITHUB_SHA::8}`, `SamKirkland/FTP-Deploy-Action@v4.3.4`), same secrets `FTP_HOST` / `FTP_USER` / `FTP_PASS`, `server-dir: /domains/eightytwenty.nl/public_html/obbycardgame2/`. Straight deploy on push, no test gate (identical to V4; tests run locally before each commit). `deploy.yml` stays `main` only and `cardgame2026/`.
- **D-33:** **No Firebase secret in slice A.** The workflow writes a harmless placeholder `firebase-config.js` (projectId `YOUR_PROJECT_ID`) instead of the real config: `firebase.js` already treats that as LOCAL mode with only a `console.warn`, whereas a missing file would be a 404 that Playwright logs as a console error. Phase 67 replaces the placeholder with a real Firebase config secret (which project: decided in Phase 67).
- **D-34:** A vitest guard reads `.github/workflows/*.yml` and asserts: the 2.0 workflow triggers only on `obby-2.0`, targets `.../obbycardgame2/`; `deploy.yml` triggers only on `main` and targets `.../cardgame2026/`; the 2.0 workflow writes no real Firebase secret.
- **D-35:** What ships: the V4 exclude list plus everything the 2.0 site must not show: `account.html`, `store.html`, `deck-builder.html`, `leaderboard.html`, the dev/demo pages (`demo.html`, `card-*.html`, `preview-*.html`, `test-game.html`, `try-arena.html`), `.planning/**`, `.claude/**`, `tests/**`, `design/**`, `design-lab/**`, `test-results/**`, `playwright-report/**`, Playwright configs. Direct URLs to the hidden pages then 404 instead of showing broken pages. The files stay in the repo. Phase 67 ships `account.html` (or its replacement) when login goes live.
- **D-36:** **Version format `2.0-A.<n>`** (A = slice A; later slices become `2.0-B.<n>` etc.), first shipped build `2.0-A.1`, bumped by hand in `src/version.js` for every shipped change (the existing practice). Shown in the lobby and the game page. A unit test asserts it starts with `2.0-` (SHELL-02).
- **D-37:** Prototype stays out of search engines: `<meta name="robots" content="noindex,nofollow">` on `index.html` and `game.html`. Anyone with the URL can still play. Remove when Gandalf says.
- **D-38:** The phase's last plan does the **first live deploy**: the orchestrator pushes `obby-2.0` only after Gandalf's explicit go (a push triggers a public deploy). Then verify with `curl`: `.../obbycardgame2/src/version.js` shows `2.0-A.1` or newer, `.../cardgame2026/src/version.js` is unchanged, and a headless smoke against the live URL (lobby loads, 3 deck tiles, a game starts) as a report-only check. Never merge `obby-2.0` into `main`.
- **D-39:** Docs touched at the end: `docs/obby-2.0/README.md` and `docs/developer-handoff.md` get the two modes, the deploy and the version format; `.planning/STATE.md` RESUME HERE via the SDK, not by hand.

### Mobile-ready rules (carried from Phase 63 D-21, mandatory)
- **D-40:** Lobby, the game-over screen and every new prompt: nothing hover-only, controls at least 44 px, layout scales to the viewport from size tokens (no hard-pixel positions). Phone layout and gestures are Phase 65.

### How we work (STATE.md, Gandalf's calls)
- **D-41:** Cheapest process: no research agent, no plan-checker; planner writes short research; sonnet executors, one plan at a time on the main tree; one-line updates; phase verifier at the end. Executor prompts: branch `obby-2.0`, no push by the agent, no `/_archive/`, Playwright HEADLESS only via a temporary config (never the default "visual" project), judge UI at 1920x1080, run only specs for touched code (full suites only in the last plan), no probe files in `tests/`, helpers in `tests/helpers/*.js`, never weaken tests, `node --check` each UI file separately, SUMMARY at most 15 lines, commits end with the Co-Authored-By line.

### Claude's Discretion
- Exact tile art (text-only tiles vs a small starting-Mosje thumbnail), spacing, animation and the exact stat tiles on the game-over screen (D-19 sets the minimum).
- File and function names, the flag module's exact shape, and the plan split. Suggested order: (1) feature flag + lobby with 2 modes, (2) game-over screen + Play again, (3) U11 + 2.0 sim + stale specs, (4) deploy workflow + version + noindex + guards, (5) mobile canary + live deploy + docs sweep.
- Round-cap number and wall-clock for the sim harness (D-26), seed handling for reproducible sim runs.
- D-13 preferred route vs fallback for the V4 account-lobby specs.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Spec (the Card List wins over phase docs)
- `docs/obby-2.0/Obby Card Game 2.0 - Claude Code Handoff.md` §1 (where 2.0 lives, deploy, Firebase slices), §5 (bot), §6c (U1-U12), §6d (simulation, desk-sim sanity numbers), §7 (docs)
- `docs/obby-2.0/Obby Card Game 2.0 - Example Decks.md` (the 3 decks, setup: 2 Energy, die roll, Player 1 skips first draw)
- `docs/obby-2.0/Obby Card Game 2.0 - Core Numbers.md` (win: Level 3 held to the next own turn; lose: last Mosje to the Welloe pile)
- `docs/obby-2.0/README.md` (working rules)

### Planning
- `.planning/ROADMAP.md` Phase 64 entry (4 success criteria, tests, Mobile-ready rule, canary), Phase 65 / 66 entries, and the new Phase 67 entry (what this phase must stay ready for)
- `.planning/REQUIREMENTS.md` SHELL-01, SHELL-02, SHELL-03, TEST-03, TEST-05
- `.planning/STATE.md` ("RESUME HERE", "How we work")
- `.planning/phases/63-2-0-board-and-player-actions/63-CONTEXT.md` (D-10 stack colours, D-21 mobile-ready rules, D-22 process) and `63-VERIFICATION.md` (known gaps handed to Phase 64)
- `.planning/phases/62-2-0-card-faces/62-CONTEXT.md` (card sizes, deck-builder V4 limits note)

### Existing deploy and test setup
- `.github/workflows/deploy.yml` (the V4 workflow to mirror)
- `scripts/cache-bust.mjs` (run before the FTP sync)
- `playwright.config.js` (projects `visual`, `sim`, `cards`, `tiers-webkit`; port 5500)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/data/exampleDecks.js` (3 decks: id, name, description, kind, startingMosje, card lists) and `src/data/playerFacingDecks.js` (`getPlayerFacingDecks()` already returns only the 3 Example Decks).
- `src/bot/pickBotDeck.js` (random pick, mirror allowed), `src/bot/botDriver.js` (`driveBotTurnSteps`), the `?botvsbot=true&deck1&deck2&fast=true` mode in `src/main.js`.
- `src/ui/rewardOverlay.js` (`#reward-overlay`, `data-win-reason`, Copy Log, Back to Lobby) and `describeWin` in `main.js` (~line 838, already 2.0 for `LEVEL_3` / `KNOCKOUT`); `gameStats` accumulator (~line 604).
- `src/ui/modalManager.js` (`showOptionSelect`, generic selector), `src/firebase.js` (already degrades to LOCAL mode on a placeholder config).
- Test hooks and helpers: `window.__testHooks`, `tests/ui/helpers.js` (`seedOfflineSession`, `GAME_URL_TEST`), sim tooling in `tests/ui/simulation/` (`game-collector.js`, `aggregate-deck-stats.js`, `build-deck-matrix-markdown.js`, `sim-deck-matrix.spec.js`).
- U-spec files already present for U1-U10 and U12 (`energy-pool`, `attack-action`, `getemt-sideways`, `level-up-protection`, `quest-stacks`, `snelle-reaction`, `place-play`, `cooldown-turn`, `empty-field-summon`, `win-hold-level3`, `board-layout-2.0`); U11 is new.
- V4 multiplayer kept for Phase 67, not touched here: `src/multiplayer/authManager.js` (email + Google), `roomManager.js` (4-digit rooms), `syncManager.js`.

### Established Patterns
- One function per file, small files, data-only card/config files (CLAUDE.md). Spec builder (data -> spec) separate from the HTML builder.
- Lobby logic lives in `src/main.js` (`initLobbyPage`, `handleLobbyAuthChange`, ~lines 107-340) and `index.html`; the 4 account/store/deck-builder/leaderboard pages load their own scripts (`src/account.js`, `store.js`, `deck-builder.js`, `leaderboard.js`).
- `localPlayerId` is read once from `?player=` / session data at game-page load (~line 565) and stays that way in this phase.
- Deploy: push -> cache-bust -> FTP; `src/version.js` `APP_VERSION` is bumped by hand and checked via `curl`.

### Integration Points
- `index.html` + `initLobbyPage` (new two-mode lobby), `main.js` game init (Play again), `rewardOverlay.js` (2.0 text, Play again), `src/version.js`, `.github/workflows/` (new file), `playwright.config.js` (sim `testMatch`, mobile-canary project), `package.json` (`test:sim` unchanged name).

</code_context>

<specifics>
## Specific Ideas

- Gandalf (2026-10-25): the game should be playable bot vs bot, player vs bot, and player vs player, where player vs player means two real people online on different devices (PC and phone) with Google or email accounts. Phase 64 delivers the first two; Phase 67 delivers the third.
- Lobby feel: pick a mode, tap a deck tile, tap Start. No form to fill in first.

</specifics>

<deferred>
## Deferred Ideas

- **Online Player vs Player (Phase 67, added 2026-10-25)**: Google / email login on the 2.0 site, 4-digit rooms, disconnect handling, PC + phone play. Reuses the V4 multiplayer code (`src/multiplayer/*` and the online path still in `main.js`); the work is proving it on the 2.0 state. Needs a Firebase config (Gandalf's setup step if it is a second project) and the Phase 65 phone layout first.
- Collection, boosters, store, deck builder (with the 2.0 copy limits), leaderboard, Munten rewards: slice 2.0-C. The code stays behind the flags.
- Human-opponent name chip on the board (today "BOT"): comes with Phase 67. In slice A the opponent is always the bot.
- Same-device hot-seat Player vs Player: considered and dropped (Gandalf wants online).
- Bot difficulty levels, undo, "How to play" page in the lobby, analytics: not requested.
- Phone layout, swipes, long-press: Phase 65. Board-tile tier look: Phase 66. Balancing: parked.

### Reviewed Todos (not folded)
Seven pending todos matched on keywords only (old V4 card-text reconciliations, the Bulldozer comeback, ability-text audits, remaining synergies, The Void, Dierenasiel, the `place_skiffa` reroll flake). None concerns the lobby, sim or deploy; not folded.

</deferred>

---

*Phase: 64-Lobby, Full Games, Simulation and Deploy*
*Context gathered: 2026-10-25 (revised after Gandalf's reply)*
