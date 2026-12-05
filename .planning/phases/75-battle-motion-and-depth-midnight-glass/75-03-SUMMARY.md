---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 03
subsystem: bench-v2 shell
tags: [motion, transitions, router, D-12]
requires: [75-01]
provides: [window.ShellFx (run, hold, step, stage), fx-screen.css slide + wipe]
affects: [prototypes/bench-v2/js/app/router.js]
tech-stack:
  added: []
  patterns: [router swap() closure handed to ShellFx.run, generation-guarded stage timers, hold/step test hook]
key-files:
  created: [tests/proto-bench-v2/fx-screen.spec.js]
  modified: [prototypes/bench-v2/js/app/router.js, prototypes/bench-v2/js/app/transitions.js, prototypes/bench-v2/css/fx-screen.css]
decisions:
  - "Wipe stages: cover → dark+swap (red removed, then swap) → reveal → done; step() advances one stage each"
  - "Any run() during a wipe replaces the pending swap (last route wins) or runs at once once swapped; swapped is set before swap() for the re-entrant game/bot → game showNow"
  - "Off/reduced overrides use animation-name: none !important (75-02 convention)"
metrics:
  duration: ~15 min
  completed: 2026-12-05
---

# Phase 75 Plan 03: Screen transitions (depth slide + red wipe into battle) Summary

ShellFx hooks the Bench v2 router through a single swap() closure: shell screens sink back as a fixed ghost while the new screen's blocks rise with a stagger, and going into battle an Obby-red diagonal sweeps across, is covered by a dark layer and removed, and only then is the battle swapped in and revealed; Animations Off, reduced motion and first boot route synchronously as before.

## Tasks

| Task | Name | Commit | Files |
| ---- | ---- | ------ | ----- |
| 1 | ShellFx transitions module and router hook | 2a702da | router.js, transitions.js, fx-screen.css |
| 2 | Screen transition spec (hold/step, no timing waits) | 1e9e919 | tests/proto-bench-v2/fx-screen.spec.js |

## Verification

- node --check router.js and transitions.js: OK
- npx vitest run tests/proto-bench-v2: 3 files, 30 tests passed
- npx playwright test (fx-screen, shell, game-link, dashboard, flow, collection): 30 passed
- fx-screen.spec.js: 7 passed (6 phone + 1 desktop 1280x800); no waitForTimeout

## Deviations from Plan

- The wipe spec steps until `.fx-wipe` is gone (three steps: dark+swap, reveal, done), asserting "no battle UI with red" at every step, instead of exactly two steps; this matches the plan's stage list (cover → dark+swap → reveal → done).
- Added a spec (T-75-07): rapid showNow calls without hold settle with no overlay left and the last route (game) wins.
- hold(false) finishes any running transition at once (safety so a test can never leave an overlay behind).

## Known Stubs

None.

## Notes

- The slide ghost leaves #screen, so `#screen`-scoped brand-red styles (primary buttons) do not apply to the ghost during its 500 ms fade; it carries the `.shell` layout class only. Cosmetic, left as is.

## Self-Check: PASSED

- FOUND: prototypes/bench-v2/js/app/transitions.js, prototypes/bench-v2/css/fx-screen.css, tests/proto-bench-v2/fx-screen.spec.js
- FOUND: 2a702da, 1e9e919
