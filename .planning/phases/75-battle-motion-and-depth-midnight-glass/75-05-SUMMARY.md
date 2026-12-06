---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 05
subsystem: bench-v2 prototype (battle moments)
tags: [motion, effects-queue, attack, knock-out, haptics]
requires: [75-02]
provides:
  - "kind 'attack' / 'hit' moment: detector (order 30) diffs damage on every Mosje; lunge + shake + big red number + scaleX HP drain + counter settle + hit buzz [45]"
  - "kind 'ko' moment: detector (order 40) builds a ghost tile from the pre-KO state; flash + 3 clip-path shards fall + KNOCK OUT slam + big shake + KO buzz [90, 50, 180]; tap to skip"
  - "tests/proto-bench-v2/fx-hit.spec.js (phone 390x844 + desktop 1280x800 + haptics)"
affects: [75-07]
tech-stack:
  added: []
  patterns: ["timing in CSS as fractions of --dur-hit / --dur-ko, JS only sets vectors and ends the moment", "rects of 0 x 0 (hidden board) are treated as missing"]
key-files:
  created:
    - tests/proto-bench-v2/fx-hit.spec.js
  modified:
    - prototypes/bench-v2/js/ui/fx-hit.js
    - prototypes/bench-v2/js/ui/fx-ko.js
    - prototypes/bench-v2/css/fx-hit.css
    - prototypes/bench-v2/css/fx-ko.css
decisions:
  - "A Mosje that leaves the board into a new KO entry counts as damaged to at least its HP, so the KO-ing hit still shows its number"
  - "The HP count-down snaps to the final number if the moment ends (fxGen changes) or is held, so a skip never leaves a half-counted HP"
  - "Shard clip-paths reach past the tile (-20% / 120%) so the damage counter that sits outside the tile is not cut off"
  - "Off/reduced-motion overrides use animation-name: none !important plus display: none for .fx-dmg, .fx-ghost and .fx-koslam (per 75-02/75-04)"
metrics:
  duration: "~45 min"
  completed: 2026-12-05
---

# Phase 75 Plan 05: Attack and Knock Out moments Summary

Attacks (and Snelle responses that resolve an attack) now lunge the attacker at the defender, shake the board at impact, pop a big red Sora 800 "−40" that flies into the damage counter, drain the HP bar with scaleX and count the HP number down, with a short buzz; a Knock Out shows a ghost of the old tile that flashes white, cracks into three clip-path shards that fall off the screen, then slams a huge red KNOCK OUT with a big shake and a long buzz, and a tap skips it.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | fx-hit.js (detector order 30, 'attack' + 'hit' players) and fx-hit.css (fx-lunge, fx-dmg, fx-drain, fx-settle) | 1db6cfa |
| 2 | fx-ko.js (detector order 40, ghost from UI.tile(prev, ...), 'ko' player) and fx-ko.css (shards, fx-flash, fx-fall-1..3, fx-koslam) | fd9ee04 |
| 2b | Fix: ignore 0 x 0 rects from a hidden board (found while writing Task 3) | a8b9131 |
| 3 | fx-hit.spec.js: attack + KO on phone and desktop, tap skip, end sheet, haptics on / Off | 873e90f |

## Verification

- `node --check` fx-hit.js, fx-ko.js: OK.
- `npx vitest run tests/proto-bench-v2/motion.test.ts`: 5 passed (after Task 1 and Task 2).
- `npx vitest run tests/proto-bench-v2`: 3 files, 30 tests passed.
- `fx-hit.spec.js`: 6 passed (attack + KO on phone and desktop, 2 haptics tests). A debug run confirmed the attack checked is a surviving defender (90 -> 50 HP), so the drain and settle branches are exercised.
- `fx-hit.spec.js fx-core.spec.js playtest.spec.js`: 19 passed, 1 failed: `playtest.spec.js:121 › vs Bot: a full game by taps, to the end screen and Copy summary` with `locator.click: Test timeout of 240000ms exceeded` while `waiting for locator('#layer').locator('[data-do=pass]')` (playtest.spec.js:59, the Snelle reaction prompt). See Deferred Issues: it fails the same way at 6bc7dea, before this plan.

## Deviations from Plan

**1. [Rule 1 - Bug] 0 x 0 rects from a hidden board**
- Found during: Task 3
- Issue: when tiles are measured while `#app` is hidden, every `cap.tiles` rect is 0 x 0; the KO ghost got `--tw: 0px` and the damage number a 0-size box.
- Fix: an `ok(rect)` guard in both detectors and players treats 0-size rects as missing and falls back to the live tile, then the slot; the KO moment ends at once if nothing has a size.
- Commit: a8b9131

**2. Spec logs in first**
- `openBattle` alone leaves `#app` hidden (the game route needs a player, so the router stays on Login and the board measures 0 x 0). fx-hit.spec.js calls the 75-02 `login()` helper before `openBattle` and waits for `#app` to be visible. fx-helpers.js itself was not changed. 75-04's fx-card.spec.js only checks classes, so it does not notice this.

**3. Haptics test uses `openBattle({ hold: false })`**
- The plan described driving with hold on and then calling `UI.fxHold(false)`. That would never buzz: `fx.after` schedules no timers while held, so a moment started under hold stays frozen. The test opens the battle with hold off instead (the same `fxHold(false)` state), and the attack's impact timer buzzes `[45]`.

**4. Small additions**
- `.fx-koslam` keeps the -4deg tilt through the end (the plan's 60-100% frames had no rotate, which would snap it straight); `white-space: nowrap` so KNOCK OUT stays on one line.
- The flash uses `border-radius: .9em` (the tile's radius) instead of `inherit`, because the ghost wrapper has no radius.

## Deferred Issues

- `playtest.spec.js:121 › vs Bot: a full game by taps, to the end screen and Copy summary` times out waiting for `#layer [data-do=pass]`. It failed the same way when run alone on this plan's HEAD, and in a separate worktree at 6bc7dea (75-04's last commit, before any 75-05 code). Playwright defaults Animations to Off, so no fx-hit/fx-ko code runs in that test. It is most likely the "unidentified failure" 75-04 saw, and it is not caused by this plan. 75-07 (full suite) should look at it: the bot picks a Snelle reaction, but the reaction prompt with a Pass button is not on screen.

## Known Stubs

None.

## Threat Flags

None. T-75-10: ghost markup only from UI.tile (renderTile escapes), damage numbers and KNOCK OUT go in through fx.text. T-75-11: data-mos removed from every element in the ghost and buttons set to tabindex -1 (checked in the spec); #fx is aria-hidden.

## Self-Check: PASSED

Files exist (fx-hit.js, fx-ko.js, fx-hit.css, fx-ko.css, fx-hit.spec.js); commits 1db6cfa, fd9ee04, a8b9131, 873e90f are in git log.
