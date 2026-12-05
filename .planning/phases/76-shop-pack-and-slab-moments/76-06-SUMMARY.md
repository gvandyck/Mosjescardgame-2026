---
phase: 76-shop-pack-and-slab-moments
plan: 06
subsystem: bench-v2 motion (page check, docs, sign-off)
tags: [motion, moments, bench-v2, page-check, docs]
requires: [76-01, 76-02, 76-03, 76-04, 76-05]
provides: [tests/proto-bench-v2/pages.spec.js, Phase 76 rows in FRONTEND-AESTHETICS.md §5/§7, STATUS "Moments outside battle (Phase 76)" and "Page check (Phase 76)"]
affects: []
tech-stack:
  added: []
  patterns: [page sweep spec per viewport (no sideways scroll, no errors, headings fit, optional SHOT_DIR screenshots)]
key-files:
  created:
    - tests/proto-bench-v2/pages.spec.js
  modified:
    - tests/proto-bench-v2/fx-seal.spec.js
    - prototypes/bench-v2/css/screens/slabs.css
    - prototypes/bench-v2/css/fx-seal.css
    - docs/design/FRONTEND-AESTHETICS.md
    - docs/proto-bench-v2/STATUS.md
decisions:
  - ".slabs-page clips sideways overflow: the 400-560 px burst behind a graded slab (and its spin) made phones scroll sideways"
  - "While sealing, the reveal stage clips with overflow-clip-margin 20px so the waiting card comes out from under the top bar"
  - "Gandalf (5 Dec): GEM MINT 10 rainbow edge keeps --ui-coin, --tease-holo, --t-creative, --t-snelle; the desktop background edge in a full-page screenshot needs no fix"
metrics:
  duration: ~45 min
  completed: 2026-12-05
  tasks: 3
  files: 6
---

# Phase 76 Plan 06: Page check, docs and sign-off Summary

Every Bench v2 page swept at 395 px and 1280 px with a new pages.spec. Two small phone bugs fixed: a sideways scroll behind a graded slab, and the sealing card covering the title. The Phase 76 moments are documented in the aesthetics guide and STATUS. Protected files are provably unchanged, the whole suite is green, and Gandalf approved on 5 Dec 2026.

## What was built
- **`tests/proto-bench-v2/pages.spec.js`**: 12 pages × 2 sizes (24 tests). The pages are Login, Dashboard, Collection, Store, Packs sealed, Packs haul, Vault with 3 slabs, slab detail, Slab a card pick, the result for a 10 (Off), the result for a 10 with its burst spinning (Normal), and battle. Each test checks for sideways scroll, page and console errors, and visible h1/h2 that don't fit. `SHOT_DIR` saves full-page screenshots.
- **Fix 1 (`screens/slabs.css`):** `.slabs-page { overflow-x: clip }`. At 395 px every result page was 3 px too wide, and 480 px wide while the 10's burst spins. The bug predates Phase 76. Proven: the spec failed on the old CSS and passes with the fix.
- **Fix 2 (`fx-seal.css`):** `.slabs-page .reveal-stage:has(.mslab.sfx-open) { overflow: clip; overflow-clip-margin: 20px; }`. Before the fix, the card waiting at translateY(-70%) covered the "Sealing" title. The new fx-seal.spec test at 395 px failed before the fix and passes after.
- **Vault flight check (flagged in 76-05):** 395 px screenshots taken halfway and at the end. The copy looks like the slab and lands on its tile.
- **Docs:**
  - FRONTEND-AESTHETICS.md §5 has five moment rows plus the MomentFx and token line; §7 has item 8.
  - STATUS.md has the "Moments outside battle (Phase 76, Dec 2026)" section (times, D-16 bars layout, haptics, hooks, specs), the updated Scope of Off, and the "Page check (Phase 76, Dec 2026)" section.

## No-change proof (against 306abf1)
- Protected paths diff: 0 lines. These are the engine, bot.js, deck.js, mosjes-cards.js, finish.css, eclipse, copies.js, rip.js, reveal.js, holo.js, data and card-face-final.
- `mosjes-ui.css`: 0 removed lines.
- `blur(` / `backdrop-filter` in the five fx-*.css files: no match.
- Every animated rule in the Phase 76 fx-*.css files has an `html[data-anim=off]` override, and every css file with @keyframes has a reduced-motion block.

## Verification
- `node --check` passed on moments, fx-pack, fx-seal, fx-grade, fx-travel, transitions, packs, slabs and store, and on the CLAUDE.md UI files.
- `npm test`: 283 files and 3803 tests passed.
- `npx vitest run tests/proto-bench-v2`: 30 passed.
- Playwright bench suite (port 5576): **162 passed, 0 failed** in 6.7 min. The known flaky "vs Bot: a full game by taps" also passed.

## Page check findings
- Fixed: the sideways scroll behind a graded slab on phones, and the sealing card covering the top bar title.
- For Gandalf, both **accepted as-is**:
  1. The GEM MINT 10 rainbow edge keeps its four tokens (`--ui-coin`, `--tease-holo`, `--t-creative`, `--t-snelle`).
  2. The desktop background edge seen in a full-page screenshot of the tall result page is noted, with no fix.

## Deviations from Plan
**1. [Rule 1 - Bug] Sideways scroll on the Slab a card result at phone width**
- **Found during:** Task 1
- **Issue:** the `.burst` glow (400 px, spinning on a 10) was wider than a 395 px screen.
- **Fix:** `overflow-x: clip` on `.slabs-page`
- **Files modified:** prototypes/bench-v2/css/screens/slabs.css
- **Commit:** 7fa40ca

**2. [Rule 1 - Bug] Sealing card covered the top bar title (flagged in 76-03)**
- **Found during:** Task 1
- **Fix:** the stage clips while sealing (in fx-seal.css, which is not in the plan's files list, because it is the file that owns the sealing start state). Guarded by a new fx-seal.spec test.
- **Files modified:** prototypes/bench-v2/css/fx-seal.css, tests/proto-bench-v2/fx-seal.spec.js
- **Commit:** 7fa40ca

## Human check
Task 3 (checkpoint:human-verify): **approved 5 Dec 2026 by Gandalf** ("Approved"). He checked the moments on the phone and on desktop, and accepted both page-check points as-is.

## Commits
- 7fa40ca fix(76-06): page sweep at 395 and 1280 px; no sideways scroll behind a graded slab, sealing card stays under the top bar
- 590a6e8 docs(76-06): Phase 76 moments in the aesthetics guide and STATUS

## Self-Check: PASSED
