---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 06
subsystem: bench-v2 battle effects
tags: [motion, fx, vs-splash, victory, defeat, haptics]
requires: [75-02 effects queue/api, UI.fxOver hook in app.js, UI.st.reward from boot.js]
provides: [VS splash moment 'vs', victory moment 'win', defeat moment 'lose', UI.fxOver]
affects: [prototypes/bench-v2 battle start and game over]
tech-stack:
  added: []
  patterns: [CSS-timed moments as fractions of --dur-vs / --dur-win, board sizes copied onto #fx overlay, textContent-only overlay text]
key-files:
  created:
    - tests/proto-bench-v2/fx-show.spec.js
  modified:
    - prototypes/bench-v2/js/ui/fx-vs.js
    - prototypes/bench-v2/js/ui/fx-end.js
    - prototypes/bench-v2/css/fx-vs.css
    - prototypes/bench-v2/css/fx-end.css
decisions:
  - "Hot seat and Bot vs Bot (watch) always show VICTORY with the winner's name; only Player vs Bot shows DEFEAT"
  - "Coin count-up uses requestAnimationFrame and stops when the element leaves the DOM (skip/cleanup)"
  - "VS deal-in covers #app .tile:not(.empty), .place and hand buttons; delay capped at 12 x 55ms x fx.k"
metrics:
  duration: ~25min
  completed: 2026-12-05
  tasks: 3
  files: 5
---

# Phase 75 Plan 06: VS splash, victory blast and defeat slam Summary

The battle now opens with a tap-to-skip VS splash (the two Actives slide in, VS crashes in over the flaring red/blue glow, the board deals in card by card) and ends with either a rainbow Obby-head confetti VICTORY with counting coins and a buzz, or a dimmed DEFEAT slam with a big shake. Both lead into the existing end sheet and run at half length in Fast mode.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | VS splash at battle start (detector order 10, player 'vs') + board deal-in | cf240db |
| 2 | Victory blast / defeat slam (UI.fxOver, players 'win' / 'lose') | 83071d5 |
| 3 | fx-show.spec.js (phone + desktop VS, win, lose, Fast, Off, victory buzz) | 8959eb4 |

## Verification

- `node --check` fx-vs.js, fx-end.js: OK
- `npx vitest run tests/proto-bench-v2`: 3 files, 30/30 passed (motion.test.ts green)
- `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-show.spec.js fx-core.spec.js playtest.spec.js game-link.spec.js`: 26/26 passed (the known playtest flake did not occur)

## Deviations from Plan

- [Rule 2 - Coverage] Added a Haptics test to fx-show.spec.js proving the victory buzz `[60, 40, 60, 40, 220]` fires un-held and the moment then ends on its own into the end sheet (D-13 had no test in the plan's behaviour list). No other deviations.
- TDD note: Task 3 is the spec for Tasks 1-2, which the plan orders before it, so the spec was green on first run (no separate RED commit).

## Threat Mitigations

- T-75-13: all overlay text (VICTORY/DEFEAT, "<name> wins", coins) set via textContent; coins coerced with Number() and shown only when > 0.
- T-75-14: VS splash tiles built by UI.tile, data-mos stripped (spec asserts 0), buttons/tabindex set to -1, #fx stays aria-hidden.

## Known Stubs

None.

## Self-Check: PASSED

- Files exist: fx-vs.js, fx-end.js, fx-vs.css, fx-end.css, fx-show.spec.js
- Commits exist: cf240db, 83071d5, 8959eb4
