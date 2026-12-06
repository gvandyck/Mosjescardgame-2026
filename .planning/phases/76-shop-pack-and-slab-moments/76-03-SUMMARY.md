---
phase: 76-shop-pack-and-slab-moments
plan: 03
subsystem: bench-v2 motion (slab sealing moment)
tags: [motion, moments, bench-v2, slabs]
requires: [76-01 MomentFx, --dur-seal, UI.buzz]
provides: [window.MosjesSealFx (steps), css/fx-seal.css, tests/proto-bench-v2/fx-seal.spec.js, MomentFx 'grade' moment from startSeal]
affects: [76-04 (appends the bars + slot roll steps to the same 'grade' run), 76-05 (vault moment: stopRoll only cancels kind 'grade')]
tech-stack:
  added: []
  patterns: [moment elements (.sfx-lid, .sfx-shine-clip) appended to the live slab after render; classes hold end state with fill-mode both]
key-files:
  created:
    - prototypes/bench-v2/js/app/fx-seal.js
    - prototypes/bench-v2/css/fx-seal.css
    - tests/proto-bench-v2/fx-seal.spec.js
  modified:
    - prototypes/bench-v2/js/app/slabs.js
    - prototypes/bench-v2/index.html
    - tests/proto-bench-v2/slabs.spec.js
decisions:
  - "No wrapper needed: holo.js puts its tilt transform on .holo-3d, which wraps the whole .mslab, so .mslab, .mslab-well and .mslab-label animate directly"
  - "Sealing stage split of --dur-seal: slide .45, snap .15 (lid lands in .1), label .2, shine .2"
  - "Off / reduced motion / no MomentFx: startSeal goes straight to step 'result' (replaces the old 200 ms reduced-motion flicker)"
metrics:
  duration: ~12 min
  completed: 2026-12-05
  tasks: 2
  files: 6
---

# Phase 76 Plan 03: Sealing moment Summary

After "Seal & grade" the 1.8 s number flicker is gone; the slab now plays the D-09/D-10 sealing sequence on the MomentFx runner (kind `'grade'`): the card slides from above the open case into the well with an `--ease-land` bounce, a lid drops onto the case as the whole slab pops (scale 1 → 1.045 → 1) with `UI.buzz([20])`, the white label (still "?") drops in with a wobble, and one diagonal shine crosses the plastic. seal() has already paid and saved the graded slab before any of it plays.

## What was built

- **`js/app/fx-seal.js`** (`window.MosjesSealFx = { steps(stageEl) }`): finds the live `.mslab`, appends `i.sfx-lid` and `span.sfx-shine-clip > i.sfx-shine` (no re-render), returns four steps `slide / snap / label / shine` timed with `MomentFx.ms('seal', frac)`.
- **`css/fx-seal.css`**: `.mslab.sfx-open` start state (card at translateY(-70%), label hidden, old roll pulse off, lid hidden), keyframes `sfx-slide`, `sfx-snap`, `sfx-lid`, `sfx-label`, `sfx-shine` (transform/opacity only, `calc(var(--dur-seal) * var(--fx-k) * f)`, fill-mode both); Off and reduced-motion overrides (`animation-name: none !important`, card and label in place, lid and shine hidden). No hex, filter or blur.
- **`slabs.js`**: `startSeal` → Off shows the result at once (D-13), otherwise `MomentFx.run('grade', MosjesSealFx.steps(...), toResult, { tapSkip: true, passThrough: '[data-do=vault]' })`; `toResult` renders only while on `slabs-grade`. Sealing slab uses cls `sfx-open` instead of `drop`. `ROLL_MS` and the `setInterval` are gone; `stopRoll()` = `if (MomentFx.kind === 'grade') MomentFx.cancel()`. seal(), odds, COST, LABEL, gradeOf and the result markup unchanged.
- **`index.html`**: `css/fx-seal.css` after `fx-pack.css`; `js/app/fx-seal.js` right before `slabs.js`.
- **Specs**: `fx-seal.spec.js` (6 tests: full stage sequence with buzz `[20]` and the save checked during `slide`, tap-to-skip, Back mid-moment, Off, reduced motion, un-held Fast run); `slabs.spec.js` flow test now expects "Solid 8." at once and no `.mslab.rolling` under the default Off (3 lines).

## Verification

- `node --check` fx-seal.js, slabs.js: clean; `motion.test.ts`: 5 passed
- `git diff --quiet HEAD -- copies.js css/screens/slabs.css`: unchanged
- Playwright `fx-seal slabs flow holo` (port 5573): 19 passed
- `npm test`: 283 files, 3803 tests passed
- `grep -c waitForTimeout fx-seal.spec.js`: 0
- Visual check (phone screenshots at the open and shine stages): lid on the case top, label with "?" in its slot, card settled in the well.

## Deviations from Plan

None in behaviour. Notes:
- One extra test (un-held Fast run lands on the result through real timers): 6 tests in total.
- Observed visually: during the very first frames of `slide` the card at translateY(-70%) overlaps the top bar title briefly (the back button stays clear and clickable). This is the plan's specified start offset; left as is.

## TDD Gate Compliance

The plan ordered implementation (Task 1, `feat` b5d4ab9) before the spec (Task 2, `test` 95b8630). RED was demonstrated by temporarily restoring the pre-plan slabs.js: the two moment tests (stage sequence, tap-to-skip) failed; the Off / reduced / back / timer tests passed there too because the old flicker also ends on the result within the expect timeout. All 6 pass with the new code.

## Commits

- b5d4ab9 feat(76-03): sealing moment after Seal & grade (slide, snap, label, shine)
- 95b8630 test(76-03): sealing moment spec (stages, buzz, tap skip, back, Off, reduced) and Off result in slabs.spec

## Self-Check: PASSED
