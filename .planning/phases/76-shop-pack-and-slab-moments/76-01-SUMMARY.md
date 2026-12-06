---
phase: 76-shop-pack-and-slab-moments
plan: 01
subsystem: bench-v2 motion (shell moments)
tags: [motion, moments, bench-v2, test-hooks]
requires: [Phase 75 motion tokens, UI.fxMs / UI.animMode, ShellFx]
provides: [window.MomentFx, css/fx-moment.css, Phase 76 --dur-* tokens, ShellFx.once, shell moment test helpers]
affects: [76-02, 76-03, 76-04, 76-05, 76-06]
tech-stack:
  added: []
  patterns: [timer-only stage runner with hold/step/skip/cancel, capture-phase tap-to-skip with passThrough]
key-files:
  created:
    - prototypes/bench-v2/js/app/moments.js
    - prototypes/bench-v2/css/fx-moment.css
    - tests/proto-bench-v2/fx-moment.spec.js
  modified:
    - prototypes/bench-v2/css/mosjes-ui.css
    - prototypes/bench-v2/js/app/transitions.js
    - prototypes/bench-v2/index.html
    - tests/proto-bench-v2/motion.test.ts
    - tests/proto-bench-v2/fx-helpers.js
decisions:
  - "Time split for grading: seal 1.0 s + bars 0.9 s + roll 1.2 s + hit-stop 0.08 s + slam 1.0 s (about 4.2 s for a 10)"
  - "#mfx layer at z-index 60: above #fx (48) and the collection view (50), below the battle wipe (70)"
  - "MomentFx.hold(false) resumes a waiting stage on a 0 ms timer (it does not finish, unlike ShellFx)"
metrics:
  duration: ~15 min
  completed: 2026-12-05
  tasks: 2
  files: 8
---

# Phase 76 Plan 01: Shared moment plumbing Summary

A shell-side moment runner (`window.MomentFx`) that plays timed stages on generation-guarded `setTimeout`s, with hold/step/skip/cancel test hooks, tap-to-skip, and the D-13 rule that Animations Off and reduced motion skip every moment; plus the Phase 76 motion tokens, the shared moment CSS (flash, rays, slam, ring, shakes) and a one-shot `ShellFx.once('none')`.

## What was built

- **Tokens** (`mosjes-ui.css :root`, lines added only): `--dur-tease`, `--dur-tease-top`, `--dur-flash`, `--dur-seal`, `--dur-bars`, `--dur-roll`, `--dur-hitstop`, `--dur-slam`, `--dur-grail`, `--dur-vault`, `--dur-buy`, plus `--tease-gold` / `--tease-holo` (copied verbatim from the packs.css glow stops).
- **`js/app/moments.js`**: `MomentFx = { stage, kind, on, run, skip, cancel, hold, step, busy, layer, ms }`. `run(kind, steps, done, opts)` skips a running moment first, calls `done()` at once when Off, otherwise plays `{ stage, ms, go }` steps. `opts.tapSkip` (default on) adds a capture-phase click listener that swallows the tap and skips, except on `opts.passThrough`. `cancel()` runs `opts.cleanup` and empties `#mfx` without `done()`. No `animationend` anywhere.
- **`css/fx-moment.css`**: `.mfx-layer`, `.mfx-flash`, `.mfx-rays` (+ `.rainbow`, centred with the `translate` property, `--ray-dur` override), `.mfx-slam` (`--slam-f`), `.mfx-ring` (+ `.rainbow` masked conic), `.mfx-shake` / `.mfx-shake-big`; Off and reduced-motion overrides use `animation-name: none !important` and hide the layer.
- **`ShellFx.once(kind)`**: the next `run()` uses that kind instead of `kindOf`, then resets.
- **Test helpers** (`fx-helpers.js`): `seededShell`, `moment`, `stepMoment`, `stepUntil`, `buzzLog` (existing exports unchanged).
- **`fx-moment.spec.js`**: 11 tests (hold/step, Off, reduced motion, skip, cancel, tap-to-skip + passThrough + listener removed, Fast scale, timer-only stepping, stepUntil, ShellFx.once, seededShell copies). No `waitForTimeout`.

## Verification

- `node --check` moments.js, transitions.js: clean
- `npx vitest run tests/proto-bench-v2`: 30 passed (motion.test.ts includes the new tokens and fx-moment.css)
- Playwright `fx-moment fx-screen` (port 5571): 18 passed
- `npm test`: 283 files, 3803 tests passed
- `git diff -U0` of mosjes-ui.css: 0 removed/changed lines

## Deviations from Plan

None in behaviour. Notes:
- The task order put the runner (Task 1) before its spec (Task 2, `tdd="true"`), so there is no separate RED commit. RED was proven instead by removing the `moments.js` script tag temporarily: 9 of 11 fx-moment tests failed, then passed once restored.
- Added two extra tests beyond the 7 listed (stepUntil, seededShell copies) to cover the new helpers.

## TDD Gate Compliance

`test(76-01)` commit exists (7809e31) but comes after the `feat(76-01)` commit (a3cf393), because the plan ordered implementation first. RED was demonstrated against the page without the runner (see above).

## Commits

- a3cf393 feat(76-01): motion tokens, MomentFx runner, shared moment CSS and ShellFx.once
- 7809e31 test(76-01): shell moment helpers and the MomentFx runner spec

## Self-Check: PASSED
