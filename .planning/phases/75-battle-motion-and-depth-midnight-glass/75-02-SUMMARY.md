---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 02
subsystem: bench-v2 prototype (effects queue)
tags: [motion, effects-queue, game-loop, testing-hooks]
requires: [75-01]
provides:
  - "UI.fxDetect / UI.fxPlayer registries, UI.queueFx / UI.playFx / UI.fxRun runner, UI.fxBusy / UI.fxSkip / UI.clearFx / UI.fxHold / UI.fxNow / UI.fxLog"
  - "UI.fxCapture (old-DOM rects) and UI.fxApi(moment, ctx) helper object (ms, tile, slot, rect, add, text, cls, vars, after, linger, block, buzz, done)"
  - "#fx layer CSS (z-index 48, .block skip mode), #app.fx-shake / .fx-shake-big, Off and reduced-motion overrides"
  - "app.js wiring: queueFx before render, playFx after; tick/botStep wait on fxBusy; once-per-game UI.fxOver hook; Fast halves bot pause"
  - "__bench.anim / fxHold / fxSkip; tests/proto-bench-v2/fx-helpers.js for the moment specs"
affects: [75-04, 75-05, 75-06, 75-07]
tech-stack:
  added: []
  patterns: ["generation counter (like UI.popGen) so stale timers never act", "detect before render, play after render", "test hold/skip instead of timing waits"]
key-files:
  created:
    - tests/proto-bench-v2/fx-helpers.js
    - tests/proto-bench-v2/fx-core.spec.js
  modified:
    - prototypes/bench-v2/js/ui/fx-api.js
    - prototypes/bench-v2/js/ui/fx-queue.js
    - prototypes/bench-v2/css/fx-core.css
    - prototypes/bench-v2/js/ui/app.js
decisions:
  - "Off/reduced-motion overrides use `animation-name: none !important` (not the `animation` shorthand) so motion.test.ts' duration check stays strict"
  - "The gen counter is bumped at every moment end, so a finished moment's fx.after timers can never fire into the next one"
  - "queueFx in Off mode also clears a still-running moment (switching to Off mid-moment leaves no overlay)"
  - "fx-helpers.js imports fine as ESM under this Playwright config; no .mjs rename needed"
metrics:
  duration: "~30 min"
  completed: 2026-12-05
---

# Phase 75 Plan 02: Effects queue and runner Summary

A generation-guarded effects queue: detectors diff prev/next state before the innerHTML render (with old-DOM rects from UI.fxCapture), players run on the new DOM after it via the UI.fxApi helper, the bot and UI.tick wait while UI.fxBusy(), and tests freeze/skip moments with fxHold/fxSkip instead of waiting on timing.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | fx-queue.js (registries, runner, clearFx, hold/skip), fx-api.js (fxCapture, fxApi), fx-core.css (#fx layer, shake, overrides) | 926f8b7 |
| 2 | app.js wiring: queueFx/playFx in dispatch, fxBusy in tick + botStep, UI.fxOver hook, Fast bot pause, clearFx, __bench hooks | aa8a75a |
| 3 | fx-helpers.js + fx-core.spec.js | f2bd704 |

## Verification

- `node --check` on fx-queue.js, fx-api.js, app.js: OK.
- `npx vitest run tests/proto-bench-v2`: 3 files, 30 tests passed.
- After Task 2: `playtest.spec.js game-link.spec.js flow.spec.js`: 15 passed.
- Final: `fx-core.spec.js fx-settings.spec.js playtest.spec.js game-link.spec.js flow.spec.js dashboard.spec.js`: 30 passed, 0 failed (2.6 min).
- Negative check: with the `if (UI.fxBusy()) return;` guard removed from UI.tick, the "Normal + hold" spec fails (bot timer set while the probe plays); guard restored.

## Deviations from Plan

**1. [Rule 1 - Bug] Off/reduced-motion override written as `animation-name: none !important`**
- Found during: Task 1
- Issue: the plan's `animation: none !important` fails motion.test.ts (the duration check rejects the `!important` value of the `animation` shorthand).
- Fix: used `animation-name: none !important`, which stops the same animations and keeps the static guard strict.
- Files: prototypes/bench-v2/css/fx-core.css (commit 926f8b7)

Notes (no behaviour change):
- queueFx in Off mode returns at once, but first clears a moment that is still running (e.g. the setting was switched to Off mid-moment).
- driveUntilFx also looks at UI.fxNow/UI.fxQueue as well as the fxLog slice, because fxLog is capped at 300 and a slice index goes stale once the cap is reached.
- TDD RED was not observable: Tasks 1-2 come before the spec in the plan order, so the spec passed on first run; the negative check above stands in for RED.

## Known Stubs

None from this plan. fx-card/turn/hit/ko/vs/end.js and their CSS stay header-only skeletons for 75-04..75-06; UI.fxOver is intentionally undefined until 75-06.

## Threat Flags

None. T-75-03: fx.add is the only innerHTML path and is documented as UI.tile/UI.card/UI.esc-only; fx.text uses textContent. T-75-04: a throwing detector or player only warns (console.warn) and the queue moves on (covered by fx-core.spec.js).

## Self-Check: PASSED
