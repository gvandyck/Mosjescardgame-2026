---
phase: 76-shop-pack-and-slab-moments
plan: 02
subsystem: bench-v2 motion (pack reveal build-up)
tags: [motion, moments, bench-v2, packs]
requires: [76-01 MomentFx, css/fx-moment.css, Phase 76 tease tokens]
provides: [window.MosjesPackFx (tier, tease), css/fx-pack.css, tests/proto-bench-v2/fx-pack.spec.js]
affects: [76-05 (buy moment still running while #packs first draws: packs.js ignores flips while MomentFx.busy())]
tech-stack:
  added: []
  patterns: [rays inserted as the first child of the card's slot so they spin up behind the card; flip runs in the moment's done()]
key-files:
  created:
    - prototypes/bench-v2/js/app/fx-pack.js
    - prototypes/bench-v2/css/fx-pack.css
    - tests/proto-bench-v2/fx-pack.spec.js
  modified:
    - prototypes/bench-v2/js/app/packs.js
    - prototypes/bench-v2/index.html
decisions:
  - "The glow swell replaces the .rglow animation (glowpulse / glowhue) for the build-up only: the motion test forbids literal durations in fx-*.css, so glowhue cannot be re-listed there"
  - "Rays are centred on the card inside its slot with inline left/top from getBoundingClientRect; --ray-size 300% (Rare/Holo) and 420% (Confetti)"
  - "Confetti flash uses .mfx-flash.big (keyframe pfx-flash-big peaking at full white) in the #mfx layer"
metrics:
  duration: ~20 min
  completed: 2026-12-05
  tasks: 2
  files: 5
---

# Phase 76 Plan 02: Pack build-up Summary

A rarity-scaled build-up before a big card flips in the pack reveal row: Rare/Holo play glow → shake → short rays in the card's hint colour behind the card → flip (0.9 s); Confetti plays glow → shake → hard shake → long rainbow rays → big white flash → flip (1.5 s). Common/Uncommon, Animations Off and reduced motion flip at once.

## What was built

- **`js/app/fx-pack.js`** (`window.MosjesPackFx = { tier, tease }`): `tier(card)` uses the same lookup as reveal.js `glowOf` (`booster.hintGlow[finish] || [rarity]`): rainbow → `'top'`, gold/holo → `'big'`, else null. `tease(el, i, card, flipNow)` runs `MomentFx.run('tease', steps, done, { tapSkip, passThrough: '[data-do]', cleanup })`; the flip and `UI.buzz([30, 40, 60])` run in `done`, so a tap shows the card at once (D-03). Cleanup removes all `pfx-*` classes and the rays on finish, skip and cancel; no state survives.
- **`css/fx-pack.css`**: slot stacking (rays z 0 under the card z 1, `isolation`), `.packs-page.pfx-busy { overflow-x: clip }`, `pfx-glow` (scale 1 → 1.25, opacity → 1), repeating `pfx-shake` / `pfx-shake-hard`, `.mfx-flash.big`; Off and reduced-motion overrides with `animation-name: none !important`. No filter, blur or hex.
- **`packs.js`**: the `[data-flip]` branch goes through `MosjesPackFx.tease` (and ignores taps while any MomentFx moment is busy); Reveal all skips a running tease first; Open another and route leave cancel it (not inside `dropOld`). Haul summary, rip.js, reveal.js, holo.js and screens/packs.css unchanged.
- **`index.html`**: `css/fx-pack.css` after `fx-moment.css`; `js/app/fx-pack.js` right before `js/app/packs.js`.

## Verification

- `node --check` fx-pack.js, packs.js: clean; `motion.test.ts`: 5 passed
- `git diff --quiet HEAD -- rip.js reveal.js holo.js screens/packs.css`: unchanged
- Playwright `fx-pack packs store` (port 5572): 22 passed (fx-pack 10)
- `npm test`: 283 files, 3803 tests passed
- `grep -c waitForTimeout fx-pack.spec.js`: 0

## Deviations from Plan

- **[Rule 1 - test bug] Wait for the deal to land.** The first run of the rays-behind-the-card check hit another element because the last card was still mid-deal (scaled FLIP transform). `ripTo()` now also waits for `body > .rip-pack` to be removed (reveal.js removes it when the deal ends): a state wait, not a timeout.
- Holo got its own test (holo ray colour) on top of the listed behaviours: 10 tests in total.

## TDD Gate Compliance

The plan ordered implementation (Task 1, `feat` 0139f4b) before the spec (Task 2, `test` f310dda). RED was demonstrated by temporarily replacing fx-pack.js with a no-build-up stub: 5 of 10 fx-pack tests failed (the build-up tests; the instant-flip ones passed, as expected), then all passed once restored.

## Commits

- 0139f4b feat(76-02): rarity-scaled build-up before a big card flips in the pack row
- f310dda test(76-02): pack build-up spec (tiers, rays behind the card, skip, Reveal all, Off, haptics)

## Self-Check: PASSED
