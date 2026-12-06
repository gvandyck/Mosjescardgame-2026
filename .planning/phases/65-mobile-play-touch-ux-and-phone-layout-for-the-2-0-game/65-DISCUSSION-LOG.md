# Phase 65: Mobile Play - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in 65-CONTEXT.md; this log preserves the alternatives considered.

**Date:** 2026-10-28
**Phase:** 65-mobile-play-touch-ux-and-phone-layout-for-the-2-0-game
**Areas discussed:** Orientation and table layout, hand card tap model, hand drawer, End Turn, prompts, long-press, other sizes, tight fit, home-screen mode

---

## Round 1

| Question | Options | Chosen |
|----------|---------|--------|
| Orientation (how the table fits a phone) | Portrait reflowed / Landscape desktop table scaled / Both | **Portrait reflowed** |
| Tap on a hand card | Tap raises + Play button / Tap plays, long-press = big card / Tap raises, tap again plays | **Tap raises, Play button plays** |
| Hand on the phone | Swipe-up drawer / Always-visible strip / Strip that grows to a drawer | **Swipe-up drawer** |

## Round 2

| Question | Options | Chosen |
|----------|---------|--------|
| End Turn location | Bottom bar / Middle strip as on desktop | **Bottom bar** |
| Prompts and pickers | Bottom sheets / Centered dialogs resized | **Bottom sheets** |
| Long-press | Skip, Details button only / Add long-press shortcut | **Skip** |
| Other sizes | Rotate notice + fix 1280x800 / Rotate notice only | **Rotate notice + fix 1280x800** |

## Round 3

| Question | Options | Chosen |
|----------|---------|--------|
| Tight phones (360x740): what shrinks first | Opponent's side / Both equally / Each side one scrolling line | **Opponent's side first** |
| Add to Home Screen full-screen mode | Yes, include / Not now | **Yes, include** |

**Notes:** All answers were the recommended option. No free-text clarifications. Old V4 memory note had a vertical-list drawer; the picked option said "swipe sideways", left to the planner (D-08).

## Claude's Discretion

Breakpoint numbers, tile sizes, arrangement of crystals/piles/Place/Quests in the 2-line table, drawer layout and animation, icons, how the raised card, "Place here" and the drawer coexist, apple-touch-icon generation, spec names, plan split.

## Deferred Ideas

Landscape layout, long-press, service worker / offline, tablet layout, haptics/sound; Phase 66 (tier look) and Phase 67 (online) untouched.
