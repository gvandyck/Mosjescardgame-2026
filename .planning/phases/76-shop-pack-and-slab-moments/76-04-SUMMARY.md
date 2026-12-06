---
phase: 76-shop-pack-and-slab-moments
plan: 04
subsystem: bench-v2 motion (grade reveal)
tags: [motion, moments, bench-v2, slabs]
requires: [76-01 MomentFx + .mfx-slam/.mfx-ring/.mfx-flash/.mfx-shake, 76-03 MosjesSealFx + 'grade' run in startSeal]
provides: [window.MosjesGradeFx (barsHtml, steps), css/fx-grade.css, tests/proto-bench-v2/fx-grade.spec.js]
affects: [76-05 (vault moment: the result screen now has the .gbars strip under the slab)]
tech-stack:
  added: []
  patterns: [reel strip built from the saved grade (no randomness); static result report reuses the moment's markup so the screen does not jump]
key-files:
  created:
    - prototypes/bench-v2/js/app/fx-grade.js
    - prototypes/bench-v2/css/fx-grade.css
    - tests/proto-bench-v2/fx-grade.spec.js
  modified:
    - prototypes/bench-v2/js/app/slabs.js
    - prototypes/bench-v2/index.html
    - tests/proto-bench-v2/fx-seal.spec.js
decisions:
  - "slabs.js passes hooks { grail, tier, label, finalSlabHtml } so fx-grade.js needs no copy of LABEL or tier(); on 'land' the live slab drops 'rolling' and gets its tier glow"
  - "The reel holds a hidden .gplain number so Off / reduced motion show the plain grade if they switch on mid-roll; 'land' swaps the reel for the plain number"
  - "GEM MINT 10 rainbow edge = four-way text-shadow from tokens (--ui-coin, --tease-holo, --t-creative, --t-snelle); --foil-rainbow is a list and only works in gradients"
  - "OBBY GRAIL uses font clamp(28px, 9.5vw, 120px) so the red panel (with padding) stays inside 395 px; the gem slam's flash/ring/word are cleared when the grail starts"
  - "Grade-setting bar glow uses --ui-coin (gold), not red (red is a fill outside battle)"
metrics:
  duration: ~15 min
  completed: 2026-12-05
  tasks: 2
  files: 6
---

# Phase 76 Plan 04: Grade reveal Summary

After the sealing moment the same MomentFx `'grade'` run now plays the grade reveal: the four scores fill one at a time in a glass strip directly under the slab (D-16), the label's own number spins as a slot reel (decelerate, overshoot, settle; a 9 visibly passes 10 first), the hit-stop landing lights every bar whose score equals the grade, then a 10 gets the GEM MINT 10 slam (rainbow ring, white flash, big shake, buzz `[50,30,50,30,120]`), a 9 a smaller MINT 9 slam (buzz `[40]`), and 1-8 just land. A Confetti 10 then gets the grail finale: the label is swapped for the red OBBY GRAIL label, the Obby mark stamps on, OBBY GRAIL slams in on a red panel. The result screen keeps the strip as a static report with the grade-setting bar(s) marked.

## What was built

- **`js/app/fx-grade.js`** (`window.MosjesGradeFx`): `barsHtml(s, { final })` (ul.gbars.glass, li.gbar[data-part] with .gfill `--v`, .gscore; `.glow-low` only when final) and `steps(stageEl, s, hooks)` → `bar-1..bar-4` (`ms('bars', .25)` each), `roll` (`ms('roll')`), `land` (`ms('hitstop')`), `slam` for 10 (`ms('slam')`) / 9 (`ms('slam', .6)`), `grail` (`ms('grail')`). Reel: 3×(1-10) + 1..grade + next, `--reel-end` / `--reel-over` (1em for a 9, .3em otherwise) inline.
- **`css/fx-grade.css`**: strip layout, keyframes `gfill`, `gfade`, `greel`, `gland`, `gslam-gem`, `gslam-grail`, `gswap`, `gstamp` (transform/opacity only, `calc(var(--dur-*) * var(--fx-k) * f)`); static `.gbars.final`; Off and reduced-motion blocks with `animation-name: none !important`. No hex, blur or filter.
- **`slabs.js`**: `startSeal` concatenates `MosjesGradeFx.steps(...)` after `MosjesSealFx.steps(...)`; `resultView` adds `MosjesGradeFx.barsHtml(s, { final: done })` right after the slab in `.reveal-stage`. Everything else unchanged.
- **`index.html`**: `css/fx-grade.css` after `fx-seal.css`; `js/app/fx-grade.js` after `fx-seal.js`, before `slabs.js`.
- **`fx-grade.spec.js`** (9 tests): grade 8 full sequence; grade 9 near-miss reel + MINT 9; grade 10 GEM MINT (ring, flash, shake, buzz, result); Confetti 10 grail; 395 px fit of GEM MINT 10 and OBBY GRAIL; strip fits at 395 px; desktop 1280 fit and no sideways scroll; tap during roll → static result; Off + reduced motion.

## Verification

- `node --check` fx-grade.js, slabs.js: clean; `motion.test.ts`: 5 passed
- `git diff --quiet HEAD -- copies.js css/screens/slabs.css css/finish.css`: unchanged
- Playwright `fx-grade fx-seal slabs flow holo` (port 5574): 28 passed
- `npm test`: 283 files, 3803 tests passed
- `grep -c waitForTimeout fx-grade.spec.js`: 0
- Visual check (395 px screenshots of a Confetti 10 at bars, roll, slam, grail and result): reel in the label slot, red grail label with the mark, OBBY GRAIL panel inside the screen, static gold-marked bars on the result.

## Deviations from Plan

**1. [Rule 3 - Blocking] fx-seal.spec.js expected the result right after `shine`**
- **Found during:** Task 2
- **Issue:** the 76-03 sequence test stepped once after `shine` and expected the result; the moment now continues into `bar-1`.
- **Fix:** assert `bar-1` follows `shine`, then step to the end before the result check (3 lines).
- **Files modified:** tests/proto-bench-v2/fx-seal.spec.js
- **Commit:** 44e3483

Extra test beyond the plan: the score strip fits at 395 px (9 tests in total).

## TDD Gate Compliance

The plan ordered implementation (Task 1, `feat` 86d720d) before the spec (Task 2, `test` 44e3483), so there is no separate RED commit. The spec asserts on classes and elements that only fx-grade.js creates (.gbars, .greel, .mfx-slam.gem/.mint/.grail), so it cannot pass on the pre-plan code.

## Commits

- 86d720d feat(76-04): grade reveal after sealing (bars, slot roll, landing, GEM MINT / MINT slams, Obby grail finale)
- 44e3483 test(76-04): grade reveal spec (bars, reel near-miss, slams per grade, grail, 395 px fit, tap skip, Off/reduced)

## Self-Check: PASSED
