---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 01
subsystem: bench-v2 prototype (motion foundation)
tags: [motion, reduced-motion, settings, haptics, css-tokens]
requires: []
provides:
  - "Motion tokens (--ease-*, --dur-*, --fx-k, --fx-shake*, --fx-dmg-size) in mosjes-ui.css :root"
  - "UI.animSetting / UI.animMode / UI.ANIM_NAMES / UI.reducedMotion / UI.fxBaseK / UI.fxK / UI.fxMs / UI.applyAnim / UI.buzz"
  - "Menu sheet control Animations: Normal / Fast / Off (mosjes.bench.anim)"
  - "Skeleton files + index.html wiring for plans 75-02..75-06 and the #fx layer"
  - "motion.test.ts static guards (RM block per keyframes file, tokens, fx-*.css transform/opacity only, --dur-* durations, no hex)"
affects: [75-02, 75-03, 75-04, 75-05, 75-06]
tech-stack:
  added: []
  patterns: ["per-device localStorage setting with whitelist (copied from mosjes.bench.popups)", "navigator.webdriver => Off default keeps Playwright animation-free"]
key-files:
  created:
    - prototypes/bench-v2/js/ui/fx-settings.js
    - prototypes/bench-v2/js/ui/fx-api.js
    - prototypes/bench-v2/js/ui/fx-queue.js
    - prototypes/bench-v2/js/ui/fx-card.js
    - prototypes/bench-v2/js/ui/fx-turn.js
    - prototypes/bench-v2/js/ui/fx-hit.js
    - prototypes/bench-v2/js/ui/fx-ko.js
    - prototypes/bench-v2/js/ui/fx-vs.js
    - prototypes/bench-v2/js/ui/fx-end.js
    - prototypes/bench-v2/js/app/transitions.js
    - prototypes/bench-v2/css/fx-core.css
    - prototypes/bench-v2/css/fx-card.css
    - prototypes/bench-v2/css/fx-turn.css
    - prototypes/bench-v2/css/fx-hit.css
    - prototypes/bench-v2/css/fx-ko.css
    - prototypes/bench-v2/css/fx-vs.css
    - prototypes/bench-v2/css/fx-end.css
    - prototypes/bench-v2/css/fx-screen.css
    - tests/proto-bench-v2/motion.test.ts
    - tests/proto-bench-v2/fx-settings.spec.js
  modified:
    - prototypes/bench-v2/css/mosjes-ui.css
    - prototypes/bench-v2/css/game.css
    - prototypes/bench-v2/js/ui/sheets.js
    - prototypes/bench-v2/index.html
decisions:
  - "Animations default is Off under navigator.webdriver, Normal otherwise, so no existing spec needed edits"
  - "UI.fxBaseK (no Bot vs Bot pace) for shell transitions; UI.fxK = fxBaseK x UI.pace() for battle moments"
  - "slabs.css needed no change: slab-shine is declared but unused; every used keyframe selector is already in its reduced-motion block"
metrics:
  duration: "~25 min"
  completed: 2026-12-05
---

# Phase 75 Plan 01: Motion foundation Summary

Motion tokens in `:root`, a per-device "Animations: Normal / Fast / Off" setting (reduced motion forces Off, Playwright defaults to Off), reduced-motion overrides for the target pulse and pop-up pop-in, haptics gate `UI.buzz`, and wired skeleton files so plans 75-02..75-06 own disjoint files.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | Motion tokens, reduced-motion overrides, Animations setting module + menu control | 1e1a585 |
| 2 | Skeleton fx JS/CSS files, transitions.js, index.html wiring (#fx layer, load order) | 2d53760 |
| 3 | motion.test.ts (static) + fx-settings.spec.js (browser) | 99d08bd |

## Verification

- `git diff -U0` on mosjes-ui.css: 0 removed lines (additions only); finish.css untouched.
- `node --check` passes on fx-settings.js, sheets.js, all 8 fx-*.js and transitions.js.
- `npx vitest run tests/proto-bench-v2`: 3 files, 30 tests passed (motion 5, rip 15, engine 10).
- motion.test.ts negative check: a throwaway css/fx-zz.css with a filter keyframe, a literal `.3s` duration, a hex colour and no reduced-motion block failed 3 of the 5 checks as expected (file then removed).
- `fx-settings.spec.js`: 5/5 passed.
- Full Playwright suite: 59 passed, 0 failed (4.3 min), so the Off default under webdriver keeps every existing spec green.

## Deviations from Plan

None in behaviour. Notes:
- The reduced-motion spec chooses the viewer's Active through the setup sheet first (a fresh bot game has no Mosjes in play yet), then forces the target with `UI.flow.pick` as planned.
- The TDD RED step was not observable: Tasks 1-2 ran first per the plan order, so the tests passed on first run. The fx-zz.css negative check above stands in for RED on the static guards.

## Known Stubs

The 8 fx-*.js, 8 fx-*.css and transitions.js files are intentional header-only skeletons; plans 75-02..75-06 fill them.

## Threat Flags

None. T-75-01 mitigated: `UI.animSetting` whitelists normal/fast/off and ignores any other stored value.

## Self-Check: PASSED
