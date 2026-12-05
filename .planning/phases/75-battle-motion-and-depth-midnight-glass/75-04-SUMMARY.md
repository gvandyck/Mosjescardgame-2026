---
phase: 75-battle-motion-and-depth-midnight-glass
plan: 04
subsystem: bench-v2 prototype (battle moments)
tags: [motion, effects-queue, card-play, turn-sweep]
requires: [75-02]
provides:
  - "kind 'card' moment: detector (order 20) for bench / place / attach / play / respond-with-Snelle + fly, ring, slam, pill-pop player"
  - "kind 'turn' moment: detector (order 50) + full-width YOUR TURN / THEIR TURN / <NAME>'S TURN sweep that blocks taps for --dur-turn-block"
  - "tests/proto-bench-v2/fx-card.spec.js (phone 390x844 + desktop 1280x800)"
affects: [75-07]
tech-stack:
  added: []
  patterns: ["timing in CSS as fractions of --dur-card, JS only ends the moment", "fx.linger lets the sweep finish after the queue moves on"]
key-files:
  created:
    - tests/proto-bench-v2/fx-card.spec.js
  modified:
    - prototypes/bench-v2/js/ui/fx-card.js
    - prototypes/bench-v2/js/ui/fx-turn.js
    - prototypes/bench-v2/css/fx-card.css
    - prototypes/bench-v2/css/fx-turn.css
decisions:
  - "The flying card is sized from the hand card rect; when it comes from the opponent's avatar (small rect) it takes the target's width, centred on the avatar"
  - "fx-slam uses fill-mode none so an existing target does not swell while the card is still in the air; the ring and new pill keep 'both' (hidden until their delay ends)"
  - "Off/reduced-motion overrides use animation-name: none !important plus opacity 0 / display none for the overlays (per 75-02)"
metrics:
  duration: "~25 min"
  completed: 2026-12-05
---

# Phase 75 Plan 04: Card played and turn sweep moments Summary

Card plays, Bench/Place plays, Energy attaches and Snelle responses now fly from the hand (or the opponent's avatar) to the target, slam down with an overshoot, burst a ring in the card's kind/type colour and pop the new Energy pill; each turn change sweeps a full-width mint YOUR TURN or orange THEIR TURN band that swallows taps for about 400 ms and then lets the queue move on.

## Tasks

| # | Task | Commit |
|---|------|--------|
| 1 | fx-card.js (detector order 20 + 'card' player) and fx-card.css (fx-fly, fx-ring, fx-slam, fx-pill) | 31e5666 |
| 2 | fx-turn.js (detector order 50 + 'turn' player) and fx-turn.css (fx-sweep, scrim band) | 3278524 |
| 3 | fx-card.spec.js: card / pill / turn / Off on phone and desktop | 03f929f |

## Verification

- `node --check` fx-card.js, fx-turn.js: OK.
- `npx vitest run tests/proto-bench-v2/motion.test.ts`: 5 passed (after Task 1 and Task 2).
- `npx vitest run tests/proto-bench-v2`: 3 files, 30 tests passed.
- `fx-card.spec.js`: 6 passed (3 tests x phone + desktop).
- `fx-card.spec.js fx-core.spec.js playtest.spec.js`: 20 passed on the second and third runs; the first run reported 1 failed / 19 passed (output was filtered, so the failing test was not captured). See Deferred Issues.
- Negative check (stands in for TDD RED, since the spec comes after the code in plan order): with the `fx.cls(i, 'fx-pill')` call removed, the pill test fails; the code was then restored.

## Deviations from Plan

**1. [Rule 1 - Bug] fx-ring 0% keyframe at opacity 0 instead of 1**
- Found during: Task 1
- Issue: with fill-mode `both`, the plan's `from { scale(.3); opacity: 1 }` would show a small ring on the target for the whole delay, while the card is still flying.
- Fix: 0% opacity 0, 10% scale(.45) opacity 1, 100% scale(2.4) opacity 0.
- Commit: 31e5666

**2. [Rule 1 - Bug] fx-slam fill-mode `none` instead of `both`**
- Found during: Task 1
- Issue: a backwards fill would show an existing target (attach) scaled to 1.18 during the 55% delay, before the card lands.
- Fix: fill `none`, so the slam starts when the card lands.
- Commit: 31e5666

**3. Hidden overlays in Off/reduced motion**: the plan says "animation none"; written as `animation-name: none !important` (per the 75-02 decision, so motion.test.ts stays green), with `opacity: 0` for .fx-flycard/.fx-ring and `display: none` for .fx-sweep.

## Deferred Issues

- One failure in the first run of the combined `fx-card fx-core playtest` command (1 failed, 19 passed, 4.7 min) could not be identified because the output was filtered by grep. The next two runs passed 20/20 (2.0 min). It is most likely an existing flaky timing test in playtest.spec.js (for example "Pop-ups set to Close by themselves", which waits on real time). Animations are Off by default in Playwright, so fx-card/fx-turn queue nothing there. The full-suite run in 75-07 should watch for it.

## Known Stubs

None.

## Threat Flags

None. T-75-08: the turn label (which can hold a player name in Bot vs Bot) goes in through fx.text (textContent). T-75-09: --ring is always one of the fixed `var(--t-*)` strings from colorOf(), built from static card data.

## Self-Check: PASSED

Files exist (fx-card.js, fx-turn.js, fx-card.css, fx-turn.css, fx-card.spec.js); commits 31e5666, 3278524, 03f929f are in git log.
