---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 07
subsystem: bench-v2 docs and verification
tags: [motion, docs, verification, sign-off]
requires: [75-01..75-06 built motion, effects queue, Animations setting]
provides: [FRONTEND-AESTHETICS §5/§7 matching the build, STATUS Motion section, no-change proof, full-suite run, Gandalf sign-off]
affects: [docs/design/FRONTEND-AESTHETICS.md, docs/proto-bench-v2/STATUS.md, CLAUDE.md, .planning/ROADMAP.md (working tree)]
tech-stack:
  added: []
  patterns: [guide lists tokens by name; durations as calc(var(--dur-x) * var(--fx-k)); moments register via UI.fxDetect / UI.fxPlayer]
key-files:
  created: []
  modified:
    - docs/design/FRONTEND-AESTHETICS.md
    - docs/proto-bench-v2/STATUS.md
    - prototypes/bench-v2/css/fx-card.css (comment only, orchestrator)
    - CLAUDE.md (orchestrator, approved line)
decisions:
  - "D-11 scope (Gandalf): Animations Off stays limited to battle moments and screen transitions; pack rip, reveal and holo keep following only the system reduced-motion setting"
  - "CLAUDE.md motion rule: the engine never waits on an animation; the bot and pop-ups wait only for the timer-based effects queue (D-08); Animations Off makes everything instant"
metrics:
  duration: ~30min
  completed: 2026-12-05
  tasks: 3
  files: 4
---

# Phase 75 Plan 07: Guide update, full verification and sign-off Summary

The aesthetics guide §5 and the prototype STATUS now describe what was built: the effects queue (D-08), the tokens by name, where each moment lives, and the Animations setting with its test hooks. The rules, card face and colour tokens are provably unchanged, the whole bench-v2 suite is green (vitest 30/30, Playwright 91/91), and Gandalf approved the motion on the Pixel and on desktop.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | Aesthetics guide §5/§7 and STATUS Motion section; no-change proof; ROADMAP SC-4 rewrite (working tree) | 887a8c8 |
| 2 | Full verification run (no files changed) | none |
| 3 | Gandalf checks the motion on the Pixel and on desktop | approved |

Orchestrator commits during this plan:
- 5fa6f1e: reworded the fx-card.css comment so the plan's literal `! grep -lE "backdrop-filter|blur\("` check passes. The old comment was the only match; no fx CSS ever used blur.
- f6a2c9c: CLAUDE.md motion rule replaced with the approved line: "Every keyframe gets a `prefers-reduced-motion` override. The engine never waits on an animation; the bot and pop-ups wait only for the timer-based effects queue (Phase 75, D-08), and Animations Off makes everything instant."

## Task 1: guide and STATUS

- FRONTEND-AESTHETICS.md §5:
  - "The bot never waits for an animation" is replaced by two rules. First, the engine computes instantly and only playback is queued, in `js/ui/fx-queue.js` on timers, never on animationend. The bot waits for that queue the way it waits for pop-ups (D-08). Long moments are tap-to-skip, the "Close by themselves" timing is unchanged, and Off does nothing. Second, tests never wait on timing: Playwright defaults to Off, and specs step moments with `UI.fxHold` / `UI.fxSkip` and `ShellFx.hold` / `step`.
  - The tokens bullet lists every token with its value, from `--ease-out` through `--fx-k`. `--fx-k` is 1, 0.5 or 0, and in battle it is also scaled by the Bot vs Bot pace. CSS writes durations as `calc(var(--dur-x) * var(--fx-k))` and JS reads them with `UI.fxMs(name)`.
  - New "where each moment lives" line: `fx-card`, `fx-turn`, `fx-hit`, `fx-ko`, `fx-vs`, `fx-end` and `transitions.js`, each with a matching css file. New moments register with `UI.fxDetect` / `UI.fxPlayer`.
  - Table rows updated to the built durations and looks:
    - bot step about 650 ms
    - buzz on attack and KO
    - KNOCK OUT tilted and on one line
    - coins shown only when won
    - victory about 2.2 s, then the end sheet
    - screen slide about 500 ms with the nav staying put
    - wipe about 600 ms: covers, turns dark, then reveals
- §7 checklist: added item 5, "Does it register through the effects queue and do nothing when Animations are Off?" The later items are renumbered.
- STATUS.md now has a "Motion (Phase 75, Dec 2026)" section. It covers:
  - the setting and its `mosjes.bench.anim` key
  - reduced motion forcing Off, and Playwright defaulting to Off
  - what each moment is
  - Android vibration patterns
  - the test hooks (`__bench.anim` / `fxHold` / `fxSkip`, `ShellFx.hold` / `step`) and the fx spec names
  - the D-11 scope note (rip, reveal and holo follow only the system setting)

### No-change proof (baseline a010db9; 8b97df0 gives the same result)

- `git diff --stat a010db9 -- prototypes/bench-v2/js/engine prototypes/bench-v2/js/bot.js prototypes/bench-v2/js/deck.js prototypes/bench-v2/js/mosjes-cards.js prototypes/bench-v2/css/finish.css prototypes/bench-v2/js/eclipse docs/design/card-face-final | wc -l` printed **0**.
- `git diff -U0 a010db9 -- prototypes/bench-v2/css/mosjes-ui.css | grep -cE '^-[^-]'` printed **0**. No existing token or rule line was removed or changed.

### ROADMAP SC-4 (in the working tree, not committed)

.planning/ROADMAP.md also holds Gandalf's own uncommitted edits, so the SC-4 rewrite is in the working file only and was left uncommitted on purpose. Line 145 now reads:

> 4. The engine computes instantly; only playback is queued: the bot's next step and the pop-ups wait for the timer-based effects queue (D-08), never on animationend; with Animations Off (and in every test by default) play is identical to before; `tests/proto-bench-v2/` stays green.

## Task 2: full verification

- `node --check` passed on all 13 files: the nine `js/ui/fx-*.js` files plus `app.js`, `sheets.js`, `router.js` and `transitions.js`.
- `npx vitest run tests/proto-bench-v2`: 3 files, **30 passed, 0 failed**.
- `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs`, run alone: **91 passed, 0 failed, 0 flaky, in 5.6 min**. The fx specs: fx-card 6, fx-core 6, fx-hit 6, fx-screen 7, fx-settings 5, fx-show 7. `playtest.spec.js:121` (full game by taps) passed in 1.3 min.
- Every css file with `@keyframes` also has a `prefers-reduced-motion` block. No fx-*.css file uses `backdrop-filter` or `blur(`; the one comment-only literal match was reworded in 5fa6f1e.

## Task 3: sign-off

Gandalf: "approved, noOff covers packs stay, use that line".
- He approved the motion on the Pixel and on desktop.
- D-11 answer: **no**. Animations Off stays limited to the battle moments and screen transitions. Pack rip, reveal and holo keep following only the system reduced-motion setting, as documented in STATUS.md.
- He approved the proposed CLAUDE.md line, which went in as f6a2c9c.

During the check no phone was connected, so `adb reverse` was not set up. The local server ran on port 5510 and has been stopped.

## Deviations from Plan

- The plan's literal blur grep matched a comment in fx-card.css. The orchestrator reworded it in 5fa6f1e; there was no behaviour change.
- I did not commit the ROADMAP.md SC-4 rewrite, because the file holds the user's unrelated edits (see above).

## Deferred Issues

- Known flaky test that was there before this phase: `playtest.spec.js › vs Bot: a full game by taps, to the end screen and Copy summary` sometimes hangs waiting for `#layer [data-do=pass]`. The orchestrator's numbers: at baseline 8b97df0 (before Phase 75) it failed 2 of 3 runs; at HEAD it passed 3 of 3. It passed in this plan's full run. Phase 75 code does not cause it, because Animations are Off in Playwright.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: docs/design/FRONTEND-AESTHETICS.md, docs/proto-bench-v2/STATUS.md
- FOUND commits: 887a8c8, 5fa6f1e, f6a2c9c
