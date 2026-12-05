---
phase: 76-shop-pack-and-slab-moments
plan: 05
subsystem: bench-v2 motion (travel moments)
tags: [motion, moments, bench-v2, store, packs, slabs]
requires: [76-01 MomentFx + ShellFx.once, 76-02 packs.js flip guard, 76-03/04 'grade' moment (stopRoll cancels only kind 'grade')]
provides: [window.MosjesTravelFx (buy, vault), css/fx-travel.css, MosjesPacks.dropIn, tests/proto-bench-v2/fx-travel.spec.js]
affects: [76-06]
tech-stack:
  added: []
  patterns: [synchronous route change inside a moment stage (history.pushState + Shell.showNow) with ShellFx.once('none'); go() guarded to run exactly once, also from cleanup]
key-files:
  created:
    - prototypes/bench-v2/js/app/fx-travel.js
    - prototypes/bench-v2/css/fx-travel.css
    - tests/proto-bench-v2/fx-travel.spec.js
  modified:
    - prototypes/bench-v2/js/app/store.js
    - prototypes/bench-v2/js/app/packs.js
    - prototypes/bench-v2/js/app/slabs.js
    - prototypes/bench-v2/index.html
decisions:
  - "Buy split of --dur-buy: coins .45, drop .55; five coins fan from -150 deg to -30 deg (up and out), 70-94 px"
  - "Vault split of --dur-vault: fly .8, pop .2; the ghost is appended in the first stage (not before run) so a run() that skips an older moment cannot clear it"
  - "The ghost sets --reveal-w to the measured slab width, because the slab's width token lives on the result page and the clone sits in #mfx"
  - "Buy cleanup removes .tfx-drop from .rip-area so a skip or the end never leaves a transform on the pack's wrapper"
metrics:
  duration: ~15 min
  completed: 2026-12-05
  tasks: 2
  files: 7
---

# Phase 76 Plan 05: Travel moments (buy, fly to vault) Summary

Buying a pack now plays a short moment across the screen change: Store.buy saves first, five coins fly off the shop's coin counter (which already shows the new total), then Packs appears at once (no depth slide) and the pack drops in from above with a squash (about 800 ms). Put in vault flies a copy of the graded slab to its tile in the Slab Vault grid (scrolled into view) and the tile pops in (about 700 ms). Both are tap-to-skip; Animations Off and reduced motion keep the plain Shell.go as before.

## What was built

- **`js/app/fx-travel.js`** (`window.MosjesTravelFx = { buy, vault }`):
  - `buy(rootEl, go, plainGo)`: Off → `plainGo()`. Otherwise `MomentFx.run('buy', ...)` with `coins` (updates the counter's number and aria-label, five `i.tfx-coin` in `#mfx`) and `drop` (`MosjesPacks.dropIn = true`, `ShellFx.once('none')`, synchronous `go()`, flag cleared after). `cleanup` calls `go()` if it has not run yet (one guarded `goOnce`) and removes `.tfx-drop`. Pass-through: the Packs page's rip buttons, pack and pack chips.
  - `vault(slabEl, slabId, go, plainGo)`: Off or no slab → `plainGo()`. Otherwise measures the result slab, clones it into `div.tfx-ghost`; stage `fly` appends the ghost, changes the route synchronously, checks `Shell.current() === 'slabs'`, finds the tile (skip if missing), `scrollIntoView({ block: 'center', behavior: 'instant' })`, hides it with `tfx-await`, sets `--fx/--fy/--fs`; stage `pop` removes the ghost and pops the tile. `cleanup` removes the ghost and `tfx-await`.
- **`css/fx-travel.css`**: `tfx-coin`, `tfx-drop` (on `.rip-area`, never `.rip-pack`), `tfx-fly`, `tfx-pop`; transform/opacity only, `calc(var(--dur-buy|vault) * var(--fx-k) * f)`, `var(--ui-coin)`, no hex/blur/filter; Off and reduced-motion blocks with `animation-name: none !important`, `.tfx-await` visible, ghost and coins hidden.
- **`store.js`**: after a successful buy, `MosjesTravelFx.buy(el, syncGo, () => Shell.go('packs'))`; error path unchanged.
- **`packs.js`**: `MosjesPacks.dropIn: false`; `draw()` adds `tfx-drop` to `.rip-area` when it is set and clears it.
- **`slabs.js`**: `data-do=view` → `MosjesTravelFx.vault(holo-host || mslab, flow.made.id, syncGo, () => Shell.go('slabs'))`.
- **`index.html`**: `css/fx-travel.css` after `fx-grade.css`; `js/app/fx-travel.js` after `moments.js`.

## Verification

- `node --check` fx-travel.js, store.js, packs.js, slabs.js: clean; CLAUDE.md syntax check of src/main.js + src/ui files: clean
- `motion.test.ts`: 5 passed (fx-travel.css covered)
- `git diff --quiet HEAD -- rip.js css/screens/store.css css/screens/packs.css`: unchanged
- Playwright `fx-travel store packs slabs fx-pack fx-grade fx-seal fx-moment` (port 5575): 64 passed (fx-travel 10)
- `npm test`: 283 files, 3803 tests passed
- `grep -c waitForTimeout fx-travel.spec.js`: 0

## Deviations from Plan

None in behaviour. Notes:
- The ghost is appended to `#mfx` in the first stage rather than before `MomentFx.run`, because `run()` skips any running moment first and that clears the layer.
- Spec has 10 tests (plan asked for at least 7): Buy 5 and the too-few-coins error path got their own tests; the error test lowers the saved coins after render so the still-enabled button reaches `Store.buy`'s error.

## TDD Gate Compliance

The plan ordered implementation (Task 1, `feat` 4b2b292) before the spec (Task 2, `test` 16f6a97). RED was demonstrated by temporarily restoring the pre-plan store.js and slabs.js: 7 of 10 fx-travel tests failed (every moment test); the Off, reduced-motion and error tests passed there too, as expected. Restored with `git checkout -- <file>`; all 10 pass.

## Commits

- 4b2b292 feat(76-05): buy and fly-to-vault travel moments
- 16f6a97 test(76-05): travel moment spec (buy coins and drop, fly to vault, save first, skip once, pass-through, Off, reduced, desktop)

## Self-Check: PASSED
