# Phase 63: 2.0 Board and Player Actions - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-23
**Phase:** 63-2.0 Board and Player Actions
**Areas discussed:** Phase 62 carry-over items, Attack & Quest controls, Middle strip, Energy crystals and piles, Tile states and prompts, graveyard branch

---

## Phase 62 carry-over (asked before the discussion)

| Question | Options | Gandalf's answer |
|---|---|---|
| hand-animation-perf red (p95 50 ms vs 25 ms, headless) | Leave / no blur on hand / lighter dock / loosen threshold | Asked for an ELI5 first; then **Leave, judge on his own PC** |
| A10 screenshots signed off? | Yes / not yet / needs changes | **Not yet, show them** (shown; verdict still pending) |
| Quest colour: whole card vs art/pill/tile | Keep / tint whole card | Asked to see the issue first; then **Keep** |
| 7 empty Quest bands | Leave / collapse / fill | **Leave** |
| Hover panel over the hand end | Fine / move it | **Fine** |
| Bowie & Stormey text clamp | Fine / shrink on that card | **Fine** |
| Dim level rows .55 | .55 / back to .45 | **.55** |
| No cost on Piecie/Snelle/Place tiles | No cost / show cost | **No cost** |

Mid-discussion Gandalf asked why cards "all look like tier 1-3" instead of the 5 tiers. Finding: faces (hand, dock, detail) already show all 5 tiers (all 32 Mosjes tier 4/5; only 16 of the 113 other cards are tier 4/5 by rarity); board tiles are all the same landscape picture tile, so tiers are invisible there; many cards still show gradient placeholders instead of art. Gandalf: "only the hand for now, the field we can touch up as last phase (finishing touches phase for UI)".

---

## Attack & Quest controls

| Option | Description | Selected |
|--------|-------------|----------|
| Click on the board | Click own Mosje, choose Attack, valid targets glow, invalid dim with badge | (delegated) |
| Keep buttons + modal lists | Buttons move to the middle strip; pickers stay modals | |
| Hybrid | Buttons start it, pick Mosje in a modal, click target on board | |

**User's choice:** "Decide for me, keep in mind we want a mobile friendly UI (so tapping/holding etc would be best? think as a ux/ui designer for me)". Claude chose: tap own card -> action tray (Attack / Quest / Ability / Details), glowing targets, preview banner + Confirm, Cancel by button or empty felt.
**Notes:** Long-press and swipes are Phase 65; Phase 63 guarantees a tap path.

| Quest start | Selected |
|---|---|
| Click a Quest tile | ✓ |
| Quest button + picker modal | |

| Why disabled | Selected |
|---|---|
| Visible badge + tap to read | ✓ |
| Reason line in a banner | |
| Just dim, reasons in the log | |

---

## Middle strip, crystals and piles

| Question | Options | Selected |
|---|---|---|
| Quest stacks look | Tile on visible stack ✓ / tile only | Tile on a visible stack |
| Crystal placement | Left end of each row ✓ / middle strip / beside the hand | Left end of each row |
| Welloe pile | Only when it has cards ✓ / always | Only when it has cards |
| Place-coloured felt | No, keep plain / Yes, subtle tint ✓ | Yes, subtle tint per Place |

**Notes:** Tint colour derived from the Place's `goodFor` stack colour (Claude's call, no new data field).

---

## Tile states, End Turn and prompts

| Question | Options | Selected |
|---|---|---|
| Sideways fit | Shrink to fit the slot ✓ / stick out / taller row | Shrink to fit |
| Level 3 hold | Chip + board banner ✓ / chip + glow / chip only | Chip + banner |
| Cooldown turn | Persistent strip + reasons ✓ / one-time banner | Persistent strip |
| End Turn safety | Confirm only if actions left ✓ / always / never | Confirm only if actions left |

**Settled without asking (spec):** Fresh/Protected badges always visible; "LVL 3 · HOLD" chip; Tactician temp MP; reaction prompts stay modals, mobile-ready.

---

## Graveyard branch

| Option | Selected |
|---|---|
| Cherry-pick ui/graveyard-clickable-cards (748d44e) | ✓ |
| Drop it | |

---

## Claude's Discretion

- Pixel spacing, animation timings, icon shapes, tray anchor / edge flipping.
- Whether the Mosje Ability button lives only in the tray.
- Plan split and order; U-spec mapping.
- Attack flow design (delegated by Gandalf).

## Deferred Ideas

- Board-tile tier look -> last UI finishing-touches phase (after Phase 65).
- Long-press, swipes, phone layout -> Phase 65.
- Missing card art -> Gandalf (Phase 7 B list).
- deck-builder V4 copy limits -> Phase 64.
