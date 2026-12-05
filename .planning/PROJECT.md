# Mosjes / Obby Card Game — Project

## Current Milestone: v2.1 Design update — starter decks online

**Goal:** The live 2.0 game plays by the 15 Nov design: the new rules and the three 40-card starter decks, so Gandalf can open eightytwenty.nl/obbycardgame2, pick each starter deck and play the bot to a Personal Quest win.

**Target features:**
- Card data for the starter set: 15 Mosjes, 12 Personal Quests, 59 Piecies / Snelle / Places; archive and renames; three starter decks
- Rules: Personal Quest card type and win, level-up to 10 MP, type triangle, Resilient as defence, attachments, Target, durations with Upkeep, costs on play, 6-dice cap, one pile
- Starter card effects, each with a card test
- Screens: Personal Quest face, attachments on tiles, attack preview, all-text faces, starter decks in the lobby
- Bot and simulation on the starter decks
- One release at the end as `2.0-A.14`, with git tags and a changelog

**Sources of truth:** `docs/obby-2.0/handover/` (`rules.md`, `cards.json`, `card-list.md`, `README.md`), `wording-pass.md`, `starter-decks-draft.md`, `effect-library.md`, on `origin/card/mosje-roster-7nov`. The 10 Oct docs are superseded.

**Decisions (Gandalf, 2026-11-15):** the phone work (Phase 65, local versions 2.0-A.4 to A.13, never live) is parked on `ui/mobile-play-65`; the design update starts from the live 2.0-A.3; the first release is numbered 2.0-A.14; one release at the end (nothing public before the starters are playable); phases 68–74 as proposed; Phases 65-11, 66 and 67 move behind v2.1. Not now: booster cards, the 38 general Quests' own pass, Ultimate Mosjes. Cheap Obby process stays (no research or plan-checker agents; discuss every phase; ask on rule and card questions).

**Constraints:** as v2.0 (one `.js` engine, keep card ids, never merge `obby-2.0` into `main`, repo CLAUDE.md rules, UI judged at 1920×1080).

---

## Previous milestone: v2.0 Obby Card Game 2.0 — slice A (offline vs bot)

Phases 53–64.1 done and live as `2.0-A.3` on the 10 Oct design. Phase 65 parked (see above); 66 and 67 not started.

**Goal:** On branch `obby-2.0`, the web game plays by the full 2.0 rules on one table against the bot, with the 3 Example Decks, deployed separately to eightytwenty.nl/obbycardgame2. V4 on `main` stays untouched.

**Target features:**
- 2.0 card data: all 183 Card List cards (texts, Energy costs, Power/level rows, tags, Quest stacks); V4-only cards hidden, data kept
- 2.0 rules engine: Energy pool, Level 1–3 with reset-to-0 level-ups, getemt/sideways/Welloe pile, hold-Level-3 win, cooldown turn, R1–R6
- Attacking (taksen) and the new Quest system (3 typed stacks, dice per star, bands, fail tokens, jabs)
- Piecies (3 slots, Stays), Snelle with reaction windows, Places 2.0 — every effect rewritten to the Card List
- Bot adapted to 2.0 (attack-or-Quest, Energy, reactions, no hidden-info cheating)
- 2.0 board and card faces (Phase 7 spec); V4 menu items (online, login, collection, store, deck builder) hidden
- Tests: handoff §6 (30 engine tests, card tests, 12 Playwright specs, sim) + Phase 7 §A10; separate deploy workflow, APP_VERSION `2.0-*`

**Sources of truth:** `docs/obby-2.0/` — Claude Code Handoff (spec), Card List (card texts, wins over phase docs), Core Numbers (rules), Example Decks, Phase 7 Card Frames and Art.

**Decisions (Gandalf, 2026-10-10):** slice A only (online rooms = slice B, accounts/collections = slice C, later milestones); hide unsupported V4 menus; adapt the existing strategy bot using `docs/obby-2.0/tools/obby_desk_sim.py` as reference; mostly autonomous execution (ask only on genuine rule/card ambiguity); no research step (the 2.0 docs are the research); balancing stays parked.

**Constraints:** one `.js` engine, no V4/2.0 switch in code (2.0 replaces V4 rules in place on `obby-2.0`); keep existing card ids; never merge `obby-2.0` into `main` without Gandalf; repo CLAUDE.md rules (Playwright tests against the real game, reproduce bugs first, 3-step verification before commits, judge UI at 1920×1080).

---

## Previous milestone (v1.0): Physical Force & Artistic Rhythm — Card Implementation

## What This Is

Implement complete game functionality for all cards in 2 starter decks: **Physical Force** and **Artistic Rhythm**. Cards are designed but non-functional. This project makes them playable.

**Core Value:** Enable full gameplay with 2 complete decks so playtesting can validate card balance and fun.

## Current State

- ✅ Card descriptions documented (card-spec.md)
- ❌ Card code non-functional (effects don't execute)
- ❌ Decks hidden from lobby (players can't select them)
- ✅ Mosje files exist but abilities not implemented
- ✅ Piecie/Snelle/Quest/Place files exist but effects not implemented

## Scope

**Implement:**
- 2 Mosje abilities (Physical Force: Alyssa, Jeffrey)
- 2 Mosje abilities (Artistic Rhythm: DJ 80/20, Jisca)
- ~40 unique Piecies/Snelle/Places/Quests across both decks
- Full effect resolution (MP gains, draws, buffs, conditions, etc.)

**Do NOT:**
- Change card costs or balance (use as-is from spec)
- Refactor existing effect system
- Add new effect primitives (use existing ones only)
- Change UI (cards should "just work" when code is ready)

## Success Criteria

- [ ] All Physical Force cards have working code
- [ ] All Artistic Rhythm cards have working code
- [ ] Both decks can be selected in lobby
- [ ] Full game playable with either deck
- [ ] Tests pass (536+ existing tests still green)
- [ ] Simulation runs without crashes

## Card Count

| Category | Physical Force | Artistic Rhythm | Total |
|----------|---|---|---|
| Mosjes | 2 | 2 | 4 |
| Piecies | 20 (13 unique) | 20 (13 unique) | 40 (18 unique) |
| Snelle Piecies | 5 (4 unique) | 5 (4 unique) | 10 (6 unique) |
| Places | 3 (3 unique) | 3 (2 unique) | 6 (5 unique) |
| Quests | 10 (7 unique) | 10 (8 unique) | 20 (14 unique) |
| **Total** | **40** | **40** | **80 card slots** |
| **Unique** | **32** | **29** | **43 unique cards** |

---

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---

*Last updated: 2026-11-15 — milestone v2.1 (design update: starter decks online) started*
