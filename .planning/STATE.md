---
gsd_state_version: 1.0
milestone: v2.1
milestone_name: "Design update: starter decks online"
status: Milestone set up; phases 68–74 confirmed by Gandalf
stopped_at: Phase 68 context gathered
last_updated: "2026-11-19T21:00:00.000Z"
last_activity: 2026-11-15 — Milestone v2.1 started
progress:
  total_phases: 24
  completed_phases: 14
  total_plans: 123
  completed_plans: 123
  percent: 58
---

# Project State

**Last updated:** 2026-11-15
**Milestone:** v2.1 — Design update: starter decks online
**Branches:** live = `obby-2.0` (every push deploys; needs Gandalf's go) · design docs + renames = `origin/card/mosje-roster-7nov` (on PR #12) · parked phone work = `ui/mobile-play-65` · working branch for v2.1 = `feature/v2.1-design-update` (pushed; does not deploy)

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-11-15), `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md` (v2.1 = Phases 68–74).

**Core value:** The live 2.0 game plays by the 15 Nov design with the three starter decks, so Gandalf can playtest online and win by Personal Quest.

**Current focus:** Phase 74 Release 2.0-A.14 (needs Gandalf's go for any push to `obby-2.0`); all checks done 2026-11-25 (branch pushed at a037f84; npm test 280 files / 3773; sim 90/90 PASS; cards 511/1 accepted; desktop 223/1 fixed; phone 535/2 fixed); ONLY his go is missing. See .planning/HANDOFF-2026-11-25.md

**Sources of truth:** `docs/obby-2.0/handover/` (rules.md, cards.json, card-list.md, README.md), wording-pass.md, starter-decks-draft.md, effect-library.md. The 10 Oct docs are superseded.

## Current Position

Phase: 72 COMPLETE 2026-11-21 (17 of 17 plans, last aaddf25, npm test 262 files / 3537 tests; card library 511/512, only hand-animation-perf; 72-VERIFICATION.md PASS). CC: mockup-round criterion replaced by per-plan screenshots per Gandalf "assume, do not ask". Phases 70 and 71 COMPLETE.
Phase 73 DONE 2026-11-23 (6/6 plans: d418819, 67c8ec3, fd39ef3, c108173, db81e51, f4bc355; npm test 278 files / 3765 tests; sim 90/90, gate PASS, 0 crashes, 0 timeouts, 84 knockouts / 6 Personal Quest wins, median 25 turns; U11 9/9; 73-VERIFICATION.md PASS WITH GAPS: Level 3 is rare, Physical 77.5% vs Digital 30%). Also 2026-11-23: bot-opening freeze fixed (cd692d4), bold-lead stars fixed (0676db5).
Plan: Phase 72.1 DONE 2026-11-22 (12/12 plans, last 2e8a4a5, pushed; verified PASS WITH GAPS in 72.1-VERIFICATION.md; npm test 272 files / 3634 tests; phone 537/537, desktop 135/135, card library 507 passed / 5 red). Open: real-device check on the Pixel (72.1-HUMAN-UAT.md); bot-opening freeze in startGame (release blocker, fix first); 4 red gear card tests (helper tapOwnCard). CC: the Phase 72.1 verifier replaced a roadmap criteria list (none existed) with MOB-01..09. NEXT CHAT: read .planning/HANDOFF-2026-11-23.md. Then Phase 73 (planned) and Phase 74 (release, needs his explicit go).
Status: Phase 69 complete 2026-11-15: d79d57e (data + guard), 352fc93 (Personal Quests + 3 starter decks), 86cf523 (old-roster tests rewritten), npm test 196 files / 2644 green, pushed. Gandalf 2026-11-15: "do what you think is good, don't stop, keep working towards a first version" -> no question rounds; Claude's calls go into handover/rules.md section 15. Carry into Phase 70: getPower still rounds Power to 10 (new Power 5/15/25 plays as 10/20/30) = D-11. Carry into 71: 17 pending-effect cards (src/data/pendingStarterEffects.js), 3 abilities whose text is ahead (gandoe wizard chaos roll, ming lucky draw, ronald mastermind master plan), Late Night Doner vs Ronald Chef food bonus. Later: expandDeckToCardIds ignores personalQuests (registered-user path, hidden in slice A).
Last activity: 2026-11-15 — Milestone v2.1 started

## v2.1 decisions so far (Gandalf, 2026-11-15)

- Phone work (Phase 65, local 2.0-A.4..A.13, 25 unpushed commits) is PARKED: branch `ui/mobile-play-65` points at dd246ac. Uncommitted leftovers of 65-10 in the working tree: game.html, index.html, scripts/live-smoke-obby2.mjs, manifest.webmanifest, assets/icons/*, scripts/make-app-icons.mjs, tests/shell/pwa-manifest.test.ts.
- The design update starts from the live 2.0-A.3. First release = 2.0-A.14. One release at the end.
- Known gaps in cards.json to raise in the Phase 69 discuss: Aloha Tech Support and Lucky Crescendo have type null; "Coert, Tech Savant" vs "Coert, The Hawaiian Tech Savant"; templates is a string.
- The pre-switch STATE.md is kept at `.planning/milestones/v2.0-STATE-at-switch.md`.

## v2.0 history (kept for reference)

## RESUME HERE (handoff 2026-10-17, chat rotated for context size)

**Done and verified:** Phases 53–60 (card data, Energy/levels/getemt, turn flow, attacks + Quests, table rules + reaction windows, all 32 Mosje abilities, all 73 Piecie effects, all 20 Snelle, all 20 Places, hidden info per viewer, 183-card coverage guard). `npm test` green (155 files, 1680 tests). Phase 60 verifier: `passed` (60-VERIFICATION.md).

**Phase 60 notes:** EFX-03 / EFX-04 / EFX-07 / TEST-02 ticked. The verifier found one real defect (The Void didn't block Emergency Healings); fixed in 930fc53 with a unit test + a place_the_void browser case (both failed first). Full headless card run was 419 of 422; `cardv1-hand` (230px) and `cardv1-piecie` (440x660) are red on 161dfb4 too (text collisions, left for Phase 62 card faces). VIS-02 stabilised by pinning the bot hand (about 1 in 27 rare flake remains when the bot kills the 0 MP opening Mosje turn 1).

**Rulings Gandalf made 2026-10-18 (now in the Card List "Rulings" section, code + tests done):** Klaar Met Jou with no legal target still draws 1 (no change); The Void also blocks a staying Piecie's start-of-turn gain (Bowie & Stormey, Gekke Vogels); Chef's Special with Ronald reveals the opponent's whole hand (only Piecies count for the gain). Display-only leftover: `requirement` in `snellePiecies.js` is wrong for Jammertje Gepakt! and Lucky Cóin (fix with Phase 62 card faces).

**Phase 61 (Bot 2.0) done 2026-10-18:** 9 plans, verifier `human_needed` (no blocker, 4/4 criteria), approved by Gandalf. `npm test` green (164 files, 2074 tests). Delluft gap closed. Open: optional playtest vs the bot (61-HUMAN-UAT.md). Ruling: Drain Reversal, if its rider sidelines the attacker the attack fizzles (Card List Rulings). Phase 61.1 inserted for the two engine reaction-replay bugs + the verifier's W1–W3 hardening. Backlog parked in ROADMAP: 999.1 multi-card combo win. Mobile (old 999.2) was promoted to Phase 65 Mobile Play, after Phase 64; Phases 62/63/64 carry cheap Mobile-ready rules. The PLAN files, 61-RESEARCH.md and these planning edits are uncommitted (commit_docs false). A stray worktree `.claude/worktrees/agent-a09f5170046fb4231` exists, not from Phase 61.

**Phase 61.1 (Bot 2.0 follow-up) done 2026-10-20:** 4 plans, verifier `passed` 5/5 (61.1-VERIFICATION.md). Drain Reversal sidelining the attacker now fizzles the held attack (Snelle stays paid); Perfect Dodge vs a sideways 0 MP target works (root cause: `resolvePendingChoice` never swept `_pendingWelloe`, now calls `checkVictory`); `engine-refused` metric covers the silent paths; BOT-04 guard covers all of src/bot/*.js (scan + hand-swap invariance); legality runner counts fizzles on fresh Mosjes. Judgement call (not in Card List): a fizzled held attack does NOT spend the attacker's action. `npm test` green (169 files, 2108 tests). Headless card suite 394/397: `cardv1-hand`, `cardv1-piecie` (Phase 62 fixes these) + flaky `place_skiffa` reroll (todo filed: .planning/todos/pending/2026-10-20-place-skiffa-reroll-flake.md). 9+ commits ahead of origin/obby-2.0, NOT pushed.

**Phase 62 (2.0 Card Faces) done 2026-10-23:** 7 plans, verifier `human_needed` (5/5 criteria, no blocker; 62-VERIFICATION.md). UI-04 / TEST-04 ticked. All card faces and field tiles are 2.0 (Energy cost, frosted text box, 3 level rows, Piecie/Snelle/Place/Quest faces, hover/detail panel, no V4 card text, legacy face code deleted). `npm test` green (179 files, 2256 tests); card suite 429 pass / 2 red. Gandalf's 2026-10-20 UI work (right-hand hover dock, 150% hand, auto-fit text, felt table) was committed first (8cac3cd, 0355d80) and the plans patched around it. Needs Gandalf: (1) `hand-animation-perf` red, p95 50-67 ms vs 25 ms, mostly the hover-dock / 150% hand commit, frosted blur (D-05) adds on top, measured headless; (2) visual sign-off on tests/ui/screenshots/cardv1/a10-*.png; (3) small calls: Bowie & Stormey text clamps at every size, 7 Quests show an empty dark band, hover panel overlays the right end of the hand, D-08 "whole card in stack colour" only colours art window/pill/tile, UI-SPEC dim rows .55 and no cost on Piecie/Snelle/Place tiles. Phase 63 inherits: Fresh/Protected badges tests, Quests on the live board with fail pips from engine state, Tactician temp MP. Phase 64 inherits: deck-builder.js still uses V4 RARITY_COPY_LIMITS.

**Phase 62 open items answered by Gandalf (2026-10-23):** perf = leave as KNOWN GAP, he judges hover feel on his own GPU (test untouched, no blur change); Quest colour = keep (stack colour on art window / pill / tile, body near-black); 7 empty Quest bands = leave; hover panel overlaying the hand end = fine; Bowie & Stormey clamp = fine (full text in detail view); dim rows .55 = fine; no cost on Piecie/Snelle/Place tiles = fine. Visual sign-off on the A10 screenshots: shown to him, verdict still pending ("not yet, don't block"). Deck-builder V4 copy limits stay a Phase 64 item.

**Phase 63 discussed 2026-10-23:** 63-CONTEXT.md written (22 decisions). Tap-first action tray for every own card (Attack / Quest / Ability / Details, Piecie Activate), attack = glowing targets + preview banner + Confirm, Quest = tap a Quest tile, visible badge + tap-to-read reasons; middle strip Place / Quests on visible stacks / End Turn (confirm only if actions left); 6 crystals at the left end of each row, Welloe pile only when non-empty; sideways scaled to fit the slot, LVL 3 HOLD banner, persistent cooldown strip; Place-coloured felt tint; cherry-pick ui/graveyard-clickable-cards. Board-tile tier look deferred to new Phase 66 (UI Finishing Touches, after 65). UI-SPEC written 2026-10-23 (63-UI-SPEC.md, inline + self-checked, approval pending Gandalf: Energy colour #7DD3FC, optional ACTED badge, empty slots always drawn, tiles shrink once when the first Welloe card arrives, one status-strip message by priority). PLANNED 2026-10-24: 8 plans (63-01..63-08), UI-01/02/03/05 covered, D-01..D-22 all cited (gate 22/22), no research / pattern mapper / plan-checker.

**Phase 63 (2.0 Board and Player Actions) done 2026-10-25:** 8 plans executed (sonnet, one at a time) and committed on obby-2.0 (b16729b, 4b88728, 7bfbb0f, 5495ed3, ea16fab, 31498f5, 92e75ed, 38eb728), NOT pushed. Verifier `human_needed`, 8/8 (63-VERIFICATION.md): no blocker. UI-01/02/03/05 ticked. `npm test` green (185 files, 2373 tests); card library 430/431 (only `hand-animation-perf`, accepted); full-game 6/6; new tap-only turn spec (hasTouch, no hover). Code review step skipped (cheap process). Screenshots (git-ignored) in tests/ui/screenshots/board-2-0/. Needs Gandalf: (1) visual sign-off of the board (final-board.png etc.); (2) the 5 open UI-SPEC points (Energy colour #7DD3FC, ACTED badge ON, empty slots always drawn, tiles shrink once at the first Welloe card, one status-strip message by priority); (3) one real turn with his own mouse; (4) the hand-hover overlay (hovered 150% hand card rises over the Quest row, right-hand dock covers End Turn: Phase 62 behaviour, hover-only). Known gaps: `quest-threshold-label` (3 tests) + `simulation/binti-creator` (1) are stale V4-era specs still red; below ~1000 px window height the player row sits under the hand (1280x800: 64 px) and on a touch-only device the hand is not sunk (both Phase 65); opponent chip reads "BOT" (Phase 64); board-tile tier look = new Phase 66. D-12 spend preview is hover/focus only; D-15 badges sit just under the name line. Phase 64 inherits: deck-builder V4 copy limits, human-opponent chip.
Next: `/gsd-discuss-phase 64` (Lobby, full games, sim, deploy).

**Next command (superseded above):** `/gsd-discuss-phase 63` (Board + player actions). Phase 65 Mobile Play stays last (needs the 64 deploy URL), decided 2026-10-23.

**After 60:** 61 Bot 2.0 → 62 2.0 Card Faces (Phase 7 spec) → 63 Board + player actions → 64 Lobby / full games / sim (re-point sim specs to Example Decks) / deploy to /obbycardgame2. Known gaps for those phases are written in each ROADMAP phase entry ("Known gap …" lines).

**Rules decided during the build:** Card List "Rulings" section (Phases 56–60) — the Card List wins over everything.

**How we work (Gandalf's calls):**

- Cheapest process: no research agent / plan-checker; planner writes short research; sonnet executors one plan at a time on the main tree; one-line updates; phase verifier at the end of each phase; AskUserQuestion only for real card-rule ambiguities.
- Executor prompt must say: branch obby-2.0, no push by the agent (orchestrator pushes), no /_archive/, never `npm run test:sim` (old deck ids until Phase 64), Playwright HEADLESS ONLY via a temporary config (never the default "visual" project; Gandalf plays on his main screen), run only specs for touched cards (full card suite only in a phase's last plan), no probe files in tests/ (vitest runs tests/**/*.ts), helpers in tests/helpers/*.js, never weaken tests (KNOWN GAP + later phase instead), `node --check` each UI file separately (multi-arg only checks the first), SUMMARY ≤15 lines, commits end with the Co-Authored-By line.
- Card effects may live in one file per Card List section (Gandalf, Phase 59).
- Rate limits interrupt agents often: resume with SendMessage; check `git status` first.

## Phase Sequence (v2.0)

53 Card Data → 54 Energy/Levels/Getemt → 55 Turn Flow/Setup/Protection → 56 Attacking + Quests → 57 Piecies/Snelle/Places + Reaction Windows → 58 Mosje Abilities + Synergies → 59 Piecie Effects → 60 Snelle/Places/Hidden Info → 61 Bot 2.0 → 62 Card Faces → 63 Board + Player Actions → 64 Lobby/Full Games/Sim/Deploy → 65 Mobile Play

## Performance Metrics

**Velocity:**

- Total plans completed (v2.0): 0
- Average duration: -
- Total execution time: -

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 53 | 7 | - | - |
| 54 | 16 | - | - |
| 55 | 7 | - | - |
| 56 | 9 | - | - |
| 57 | 7 | - | - |
| 58 | 12 | - | - |
| 59 | 8 | - | - |
| 60 | 8 | - | - |
| Phase 61 P01 | 25min | 2 tasks | 22 files |
| Phase 61 P02 | 12min | 2 tasks | 9 files |
| Phase 61 P03 | 6min | 2 tasks | 7 files |
| Phase 61 P04 | 10min | 2 tasks | 11 files |
| Phase 61 P05 | 14min | 2 tasks | 17 files |
| Phase 61 P06 | 7min | 2 tasks | 7 files |
| Phase 61 P07 | 20min | 2 tasks | 8 files |
| Phase 61 P08 | 2 sessions | 3 tasks | 14 files |
| Phase 61 P09 | 55 min | 2 tasks | 4 files |
| 61 | 9 | - | - |
| Phase 62 P01 | 20min | 3 tasks | 31 files |
| Phase 62 P02 | 50min | 3 tasks | 29 files |
| Phase 62 P04 | ~1h | 3 tasks | 24 files |
| Phase 62 P05 | ~1h | 3 tasks | 29 files |
| Phase 62 P06 | ~1h | 3 tasks | 30 files |
| Phase 62 P07 | ~1h30m | 3 tasks | 4 files |
| Phase 64 P01 | 12min | 3 tasks | 15 files |
| Phase 64 P02 | 12min | 2 tasks | 5 files |
| Phase 64 P03 | 12min | 3 tasks | 12 files |
| Phase 64 P04 | ~1h30m | 2 tasks | 9 files |
| Phase 64 P05 | 25min | 3 tasks | 15 files |
| Phase 64 P06 | 27min | 3 tasks | 14 files |
| Phase 64 P07 | 70min | 3 tasks | 6 files |
| Phase 64.1 P01 | ~40min (active) | 2 tasks | 3 files |
| 64 | 8 | - | - |
| 64.1 | 2 | - | - |
| Phase 65 P01 | about 1h | 3 tasks | 16 files |
| Phase 65 P04 | 50min | 3 tasks | 6 files |
| Phase 65 P06 | ~55min | 4 tasks | 20 files |
| Phase 65 P07 | 55min | 3 tasks | 9 files |
| Phase 65 P08 | ~1h50m | 3 tasks | 8 files |
| Phase 65 P09 | 75min | 3 tasks | 18 files |

## Accumulated Context

### Roadmap Evolution

- Phase 67 added: Online Play (Google/email accounts, 1v1 rooms, PC vs phone) added after Gandalf clarified Player vs Player means online; hot-seat dropped from Phase 64

| Phase 53 P05 | 25min | 2 tasks | 14 files |

- Phase 64.1 inserted after Phase 64: UI follow-up from Gandalf's live bot-vs-bot test: place-here slot tiles and board clipping fixes (URGENT)

### Decisions

Milestone decisions (Gandalf, 2026-10-10, from PROJECT.md):

- Slice A only: offline vs bot. Online rooms = slice B, accounts/collections = slice C (later milestones).
- Hide unsupported V4 menus (online, login, collection, store, deck builder); keep their code.
- Adapt the existing strategy bot in `src/bot/strategy/`, using `docs/obby-2.0/tools/obby_desk_sim.py` as a reference (ideas, not code).
- Mostly autonomous execution: ask only on genuine rule/card ambiguity.
- No research step: the 2.0 docs are the research.
- Balancing stays parked: don't tune numbers away from the Card List / Core Numbers.
- One `.js` engine, no V4/2.0 switch: 2.0 replaces V4 rules in place on `obby-2.0`. Keep every existing card id.
- Level 3 MP stops at 95 (handoff §2b, decided 2026-10-10). The Tactician sets MP to 10–75 until end of turn.
- Mosjes always full art; foil on ★★★★★ or `foil` flag; rules `rarity` separate from frame tier (Phase 7 §A1).

Roadmap decisions (2026-10-10):

- Engine first (data → core rules → actions → table/reactions → effects by card type → bot), then UI (faces → board), then lobby/sim/deploy.
- Within each effect phase (58–60) the Example Deck cards go first.
- V4-rule tests are rewritten or deleted in the phase that replaces the rule; SHELL-04 closes in Phase 57 (last V4-replacing phase).
- TEST-01 (E1–E30) closes in Phase 58 (E26 Tactician is the last engine test); TEST-02 in Phase 60; TEST-04 in Phase 62; TEST-03 and TEST-05 in Phase 64.
- [Phase 61]: 61-07: a getemt hit is read as max(preview loss, Mosje MP, attacker Power) because the reaction preview stops at the Mosje's MP; direct Welloe moves get no reducer; Counter Strikka needs a second own Mosje
- [Phase 61-08]: shouldUseAbility mirrors the engine MOSJE_ABILITY_RULES gate; a held window's Mosje pause is answered in the driver settle(), withReactionWindow untouched
- [Phase 61-09]: The Frenssen! card test uses a Level 3 bot Mosje (70 MP): the Phase 61 bot plays Jensen! only to save a Mosje in danger (getemt, Level 3, loss of 20+), so the fixture was fixed, not the bot — Case was green on 1152618 and red on obby-2.0 before the fixture change; assertions unchanged apart from the new numbers

### Pending Todos

None for v2.0 yet.

### Blockers/Concerns

- KNOWN GAP (62-07): tests/ui/cards/hand-animation-perf.spec.js is red (hand hover p95 frame time 66.7 ms vs < 25; green on 907734c at 16.7, already 50.1 on 0355d80). Cause: hover dock + 150% hand (8cac3cd) plus the Phase 62 frosted backdrop-filter; headless software rendering. Design call for Gandalf (blur radius / dock cost), test untouched. Also red, not Phase 62: place_skiffa reroll flake, cinema modal-preview + arena-hover (no 4th hand card).
- Open spec items (handoff §8): the modifier order for one loss is a proposal (flag any card that disagrees); Quest stack reshuffle-when-empty is a proposal; names owed for The Hacker, The Tactician, The Drainer.
- Unmerged UI branches (`ui/arena-hover-spotlight`, `ui/card-frame-v1`, `ui/rarity-tiers`): decide per branch before Phase 62 whether to bring it into `obby-2.0`.
- Deploy (Phase 64): FTP folder is created by the first deploy; Firebase (`FIREBASE_CONFIG_2`) is not needed for slice A.
- v1.0 history: Phases 1–52 live in `ROADMAP.md` under "Milestone v1.0 (previous)"; v1.0 requirements archived at `.planning/milestones/v1.0-REQUIREMENTS.md`. V4-rule memories (defeat-at-zero, MP cost model, first-turn Quest lock, entry protection U8) are V4-only on this branch.

## Session Continuity

Last session: 2026-11-15T03:16:19.339Z
Stopped at: Phase 68 context gathered
Resume file: .planning/phases/68-planning-reconcile-versioning-and-branch-plan/68-CONTEXT.md
