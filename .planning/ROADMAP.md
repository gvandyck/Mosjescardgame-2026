# Card Implementation Roadmap

## Milestone v2.1 — Design update: starter decks online

**7 phases (68–74)** | **41 requirements** | **Sequential execution** | **One release at the end, as `2.0-A.14`**

Spec: `docs/obby-2.0/handover/` (`README.md`, `rules.md`, `cards.json`, `card-list.md`) and `starter-decks-draft.md`, on `origin/card/mosje-roster-7nov`. The 10 Oct docs are superseded. Starts from the live `2.0-A.3`; the phone work (Phase 65) is parked on `ui/mobile-play-65`. Every phase: discuss → (UI phases: UI spec) → plan → execute → verify, and ends with `npm test` green. Cheap Obby process (no research or plan-checker agents).

### Phases

- [x] **Phase 68: Planning Reconcile, Versioning and Branch Plan** (completed 2026-11-15) - Planning files match reality, one working branch (PR #12 + design branch), version and tag rules, changelog
- [x] **Phase 69: Starter Card Data and Decks** (completed 2026-11-15) - 15 Mosjes, 12 Personal Quests and 59 starter cards in `src/data`; archive and renames; three 40-card starter decks; old-roster tests rewritten
- [x] **Phase 70: Rules Engine Update** - Personal Quest type and win, level-up to 10, triangle, Resilient, attachments, Target, durations, costs, dice cap, one pile
- [x] **Phase 71: Starter Card Effects** - Every starter Mosje ability, Piecie, Snelle, Place and Personal Quest does what its text says, each with a card test
- [x] **Phase 72: Screens for the New Design** - Personal Quest face, attachments on tiles, attack preview, all-text faces, starter decks in the lobby
- [x] **Phase 72.1: Mobile Play on the New Design** (INSERTED 2026-11-21; DONE 2026-11-22, 12/12 plans, last `2e8a4a5`, verified PASS WITH GAPS: real-device check on the Pixel still open, see `72.1-HUMAN-UAT.md`) - Parked Phase 65 merged onto the v2.1 UI; phone layout and touch for every new screen; real 395x731 phone Playwright gate; real-device check on the Pixel 8 Pro; before the release
- [x] **Phase 73: Bot and Simulation on the Starter Decks** (done 2026-11-23, 6/6 plans, verified PASS WITH GAPS) - The bot plays the three decks to Personal Quest wins; 3×3 sim with 0 crashes
- [ ] **Phase 74: Release 2.0-A.14** - PR into `obby-2.0`, deploy, tag, changelog, live smoke, Gandalf plays

### Phase 68: Planning Reconcile, Versioning and Branch Plan

**Goal**: Everything is in place to build: the planning files are true, there is one working branch that starts from the live game and holds the new design, and the version, tag and changelog rules are agreed.
**Depends on**: nothing
**Requirements**: RECON-01, RECON-02, RECON-03, RECON-04, RECON-05
**Success Criteria** (what must be TRUE):

  1. STATE.md and ROADMAP.md show 63, 64, 64.1 complete, 65 parked on `ui/mobile-play-65` (with its uncommitted Add-to-Home-Screen files saved there), and 66 / 67 behind v2.1.
  2. A working branch exists that contains `origin/card/mosje-roster-7nov` (with PR #12), has `APP_VERSION` `2.0-A.3` as its starting point, and passes the syntax check; its `npm test` baseline (35 known failures) is recorded.
  3. Local `obby-2.0` equals `origin/obby-2.0`, so a push can't publish the phone work.
  4. `docs/obby-2.0/CHANGELOG.md` exists with entries for A.1–A.3 and a note on A.4–A.13; the tag rule is written down; `handover/rules.md` has a "Rulings" section.

**Plans**: TBD

### Phase 69: Starter Card Data and Decks

**Goal**: The starter set of the 15 Nov design is in `src/data`, and the three starter decks can be dealt.
**Depends on**: Phase 68
**Requirements**: SDECK-01 … SDECK-07
**Success Criteria**:

  1. Each of the 15 starter Mosjes, 12 Personal Quests and 59 starter cards in `src/data` matches `cards.json` (name, text, cost, rarity, type, traits, Power); a guard test compares them.
  2. The three starter decks have 40 cards each (5 / 4 / 3 / 28) and obey the copy limits; the Example Decks are gone from the lobby data.
  3. Archived and booster cards never appear in a starter deck or in the bot's decks.
  4. `npm test` is green; no test was "fixed" by restoring old data.

**Plans**: TBD

### Phase 70: Rules Engine Update

**Goal**: The engine plays by `handover/rules.md`.
**Depends on**: Phase 69
**Requirements**: NRULE-01 … NRULE-13
**Success Criteria**:

  1. A game can only be won by a Level 3 Mosje completing a Personal Quest (type lock, pacing, Needs / Pay / Roll, fail → back into the deck).
  2. Level-up goes to 10 MP, the triangle adds 10 Power, Resilient takes 5 per ★ off an attack (minimum 5).
  3. Gear and pets attach (max 2, Jeffrey 3), count as ready gear, and leave with the Mosje.
  4. Target, the durations (with Upkeep), cost-on-play, the MP-cost floor, the 6-dice cap and the single pile each have an engine test; the Ronald Kip stacking test and the sim run clean.

**Plans**: TBD

### Phase 71: Starter Card Effects

**Goal**: Every starter card does what its text says.
**Depends on**: Phase 70
**Requirements**: SEFX-01 … SEFX-05
**Success Criteria**:

  1. Each starter Mosje ability, Piecie, Snelle, Place and Personal Quest has a card test against the real game that passes.
  2. The §13 rulings that touch starter cards hold.
  3. A coverage guard fails if a starter card has no effect or no test.

**Plans**: TBD

### Phase 72: Screens for the New Design

**Goal**: A player can see and use everything the new rules add.
**Depends on**: Phase 71
**Requirements**: NUI-01 … NUI-06
**Success Criteria**:

  1. A Personal Quest card shows Needs / Pay / Roll, can be played by tap on a Level 3 Mosje, and says why when it can't.
  2. Attachments show on their Mosje tile; the attack preview shows +10 and −N before Confirm.
  3. Card faces are all text with the new names; the lobby offers the three starter decks; game over names the winning Personal Quest.
  4. Gandalf has seen and chosen the options (mockups) before the build; judged at 1920×1080.

**Plans**: TBD
**UI hint**: yes

### Phase 73: Bot and Simulation on the Starter Decks

**Goal**: The bot is a fair opponent with the starter decks, and the numbers say the decks finish games.
**Depends on**: Phase 71 (72 for full-game browser specs)
**Requirements**: NBOT-01, NBOT-02
**Success Criteria**:

  1. The bot plays legal full games with each starter deck and wins some by Personal Quest.
  2. The 3×3 sim: 0 crashes, under 25% timeouts, win rates and game length reported to Gandalf.

**Plans**: TBD

### Phase 74: Release 2.0-A.14

**Goal**: The design update is live and Gandalf has played it.
**Depends on**: Phases 72, 73
**Requirements**: SHIP-01, SHIP-02, SHIP-03
**Success Criteria**:

  1. One PR into `obby-2.0` with green tests, merged on Gandalf's go; the site shows `2.0-A.14`; tag and changelog entry exist.
  2. The live smoke check passes.
  3. Gandalf plays each starter deck to a Personal Quest win (`74-HUMAN-UAT.md`).

**Plans**: TBD

### Progress (v2.1)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 68. Planning Reconcile, Versioning and Branch Plan | 1/1 | Complete | 2026-11-15 |
| 69. Starter Card Data and Decks | 3/3 | Complete | 2026-11-15 |
| 70. Rules Engine Update | 0/TBD | Planning | - |
| 71. Starter Card Effects | 0/TBD | Not started | - |
| 72. Screens for the New Design | 0/TBD | Not started | - |
| 73. Bot and Simulation on the Starter Decks | 0/TBD | Not started | - |
| 74. Release 2.0-A.14 | 0/TBD | Not started | - |

---

## Bench v2 prototype track (not part of v2.1)

Work on the Bench v2 prototype (`prototypes/bench-v2/`, branch line `proto/bench-v2` → `ui/card-face-final`). Never deploys and never merges into `obby-2.0` or `main`. Design is locked: `docs/design/styleguide/` (Midnight Glass) and `docs/design/card-face-final/` (FINAL 30 Nov 2026).

- [x] **Phase 75: Battle Motion and Depth (Midnight Glass)** (added 2026-12-05; DONE 2026-12-05, 7/7 plans, approved by Gandalf on phone + desktop) - Choreographed battle moments, motion tokens, reduced-motion everywhere, following `docs/design/FRONTEND-AESTHETICS.md`

### Phase 75: Battle Motion and Depth (Midnight Glass)

**Goal**: The Bench v2 battle screen feels alive in the same quality as the pack, holo and slab screens: a few choreographed moments (battle start, turn change, card played or Energy attached, attack and damage, KO) inside the locked Midnight Glass design, without slowing play.
**Depends on**: the signed-off card face on `ui/card-face-final` (done 1 Dec 2026)
**Canonical refs**: `docs/design/FRONTEND-AESTHETICS.md`, `docs/design/styleguide/README.md`, `docs/design/card-face-final/HANDOFF.md`, `docs/proto-bench-v2/STATUS.md`
**Success Criteria** (what must be TRUE):

  1. Shared motion tokens (easing and durations) live in `prototypes/bench-v2/css/mosjes-ui.css` and every new battle animation uses them.
  2. The agreed battle moments play on phone (about 395 px) and desktop (≥ 1100 px), triggered after the `innerHTML` render, using only transform and opacity.
  3. Every `@keyframes` in `prototypes/bench-v2/css/` has a `prefers-reduced-motion` override; with reduced motion on, every state change is still visible.
  4. The engine computes instantly; only playback is queued: the bot's next step and the pop-ups wait for the timer-based effects queue (D-08), never on animationend; with Animations Off (and in every test by default) play is identical to before; `tests/proto-bench-v2/` stays green.
  5. No change to the card face, card backs, tokens' colour values or game rules.

**Plans:** 7 plans

Plans:
- [x] 75-01-PLAN.md — Motion tokens, Animations setting (Normal/Fast/Off), reduced-motion overrides, fx file skeletons (wave 1)
- [x] 75-02-PLAN.md — Effects queue/runner after render, bot waits on it (D-08), test hold/skip hooks (wave 2)
- [x] 75-03-PLAN.md — Screen depth slides + red wipe into battle (D-12) (wave 2)
- [x] 75-04-PLAN.md — Card fly/slam/burst (D-06) + turn sweep (D-05) (wave 3)
- [x] 75-05-PLAN.md — Attack lunge/shake/damage/HP drain (D-02) + KO shatter/slam (D-03) + haptics (wave 3)
- [x] 75-06-PLAN.md — VS splash (D-04) + victory blast / defeat slam (D-07) (wave 3)
- [x] 75-07-PLAN.md — Guide/STATUS update, no-change proof, full suite, Gandalf phone + desktop check (wave 4)

---

## Milestone v2.0 — Obby Card Game 2.0, slice A (offline vs bot)

> **Status 2026-11-15:** Phases 53–64.1 complete and live as `2.0-A.3`. Phase 65 is PARKED at plan 10 of 11 on branch `ui/mobile-play-65` (never live). Phases 66 and 67 are deferred until after v2.1.

**12 phases (53–64)** | **55 requirements** | **Branch `obby-2.0`** | **Sequential execution**

Spec: `docs/obby-2.0/Obby Card Game 2.0 - Claude Code Handoff.md` (§ refs below) and `Obby Card Game 2.0 - Phase 7 Card Frames and Art.md` (§A). Card texts: the Card List (wins over phase docs). Rules: Core Numbers. One `.js` engine, 2.0 replaces V4 in place on `obby-2.0`; V4 on `main` stays untouched. Every phase ends with `npm test` green (V4-rule tests are rewritten or deleted in the phase that replaces the rule, never left failing).

Test IDs: **E#** = engine unit tests (handoff §6a), **U#** = Playwright UI specs (handoff §6c), **A10** = Phase 7 frame tests.

### Phases

- [x] **Phase 53: 2.0 Card Data and Example Decks** - All 183 Card List cards in `src/data/*.js` with 2.0 fields; hidden cards kept out; the 3 Example Decks ship (completed 2026-10-10)
- [x] **Phase 54: Energy, Levels and Getemt** - Energy pays for everything; 2.0 level-up, getemt, MP/Power grid and hold-Level-3 win/lose (completed 2026-10-11)
- [x] **Phase 55: Turn Flow, Setup and Protection** - 2.0 setup, turn steps, R1/R2/R5, cooldown turn, summoning, fresh protection; V4 leftovers removed (completed 2026-10-11)
- [x] **Phase 56: Attacking and Quests** - One action per Mosje: attack by Power, or try one of 3 typed Quests with dice, bands, fail tokens and jabs (completed 2026-10-12)
- [x] **Phase 57: Piecies, Snelle, Places and Reaction Windows** - 3 slots, Stays, Snelle timing, Place rules, Welloe pile and engine reaction windows; no V4-rule test left
 (completed 2026-10-12)

- [x] **Phase 58: Mosje Abilities and Synergies** - All 32 Mosje abilities, 2.0 synergy pairs, chain rule and The Tactician (Example Deck Mosjes first)
 (completed 2026-10-15)

- [x] **Phase 59: Piecie Effects** - All 73 Piecie effects per the Card List (Example Deck Piecies first)
- [x] **Phase 60: Snelle, Places and Hidden Information** - All 20 Snelle and 20 Place effects, hidden-info cards; every card has a card test (completed 2026-10-17)
- [x] **Phase 61: Bot 2.0** - The bot plays legal, sensible 2.0 games: attack-or-Quest, Energy, reactions, no cheating (completed 2026-10-18)
- [x] **Phase 61.1: Bot 2.0 follow-up** (INSERTED) - Engine reaction-replay fixes (Drain Reversal, Perfect Dodge) and bot-test hardening from the Phase 61 verifier (completed 2026-10-20)
- [x] **Phase 62: 2.0 Card Faces** - Card frames per Phase 7 §A for Mosjes, Piecies, Snelle, Places and Quests (completed 2026-10-23)
- [x] **Phase 63: 2.0 Board and Player Actions** - The 2.0 board, Energy crystals, field tiles, and attack/Quest/Place/reaction controls (completed 2026-10-25)
- [x] **Phase 64: Lobby, Full Games, Simulation and Deploy** - Two-mode lobby (Play vs Bot, Watch Bots) with 3 decks, full-game specs, 2.0 sim, separate deploy to /obbycardgame2 (completed 2026-10-28; live as 2.0-A.1, human sign-offs open in 64-HUMAN-UAT.md)
- [x] **Phase 64.1: UI follow-up (INSERTED)** - Place-here slot tiles and board clipping fixes (piles, count badges, hover lifts, shadows); live as 2.0-A.2 (completed 2026-10-28; human sign-offs open in 64.1-HUMAN-UAT.md)
- [ ] **Phase 65: Mobile Play** (PARKED 2026-11-15 on `ui/mobile-play-65`, plans 1–10 of 11 done, never live) - Touch UX and phone layout so a full 2.0 game is playable on a phone (promoted from backlog 999.2)
- [ ] **Phase 66: UI Finishing Touches** (DEFERRED behind v2.1) - Board-tile tier look (5 tiers on field tiles) and other polish deferred from 63 (added 2026-10-23)
- [ ] **Phase 67: Online Play (Google/email accounts and 1v1 rooms, PC vs phone)** (DEFERRED behind v2.1) - Two real people play each other online, one on a PC and one on a phone: second Firebase project, login, rooms, 2.0 state sync (added 2026-10-25)

### Phase Overview

| # | Phase | Plans | Status | Completed |
|---|-------|-------|--------|-----------|
| 53 | 2.0 Card Data and Example Decks | 7/7 | Complete    | 2026-10-10 |
| 54 | Energy, Levels and Getemt | 16/16 | Complete    | 2026-10-11 |
| 55 | Turn Flow, Setup and Protection | 7/7 | Complete    | 2026-10-11 |
| 56 | Attacking and Quests | 9/9 | Complete    | 2026-10-12 |
| 57 | Piecies, Snelle, Places and Reaction Windows | 7/7 | Complete    | 2026-10-12 |
| 58 | Mosje Abilities and Synergies | 12/12 | Complete    | 2026-10-15 |
| 59 | Piecie Effects | 8/8 | Complete    | 2026-10-16 |
| 60 | Snelle, Places and Hidden Information | 8/8 | Complete    | 2026-10-17 |
| 61 | Bot 2.0 | 9/9 | Complete    | 2026-10-18 |
| 61.1 | Bot 2.0 follow-up | 4/4 | Complete    | 2026-10-20 |
| 62 | 2.0 Card Faces | 7/7 | Complete   | 2026-10-23 |
| 63 | 2.0 Board and Player Actions | 8/8 | Complete   | 2026-10-25 |
| 64 | Lobby, Full Games, Simulation and Deploy | 8/8 | Complete    | 2026-10-28 |
| 64.1 | UI follow-up: place-here slots and board clipping | 2/2 | Complete    | 2026-10-28 |
| 65 | Mobile Play | 10/11 | In Progress|  |

### Phase Details

### Phase 53: 2.0 Card Data and Example Decks

**Goal**: The game's card data is the 2.0 Card List, and the 3 Example Decks can be loaded from it.
**Depends on**: Nothing (first phase of v2.0)
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, DATA-05, DATA-06, DATA-07
**Success Criteria** (what must be TRUE):

  1. Every Card List card (32 Mosjes, 38 Quests, 73 Piecies, 20 Snelle, 20 Places) can be looked up by its existing id and shows its Card List name, text, Energy cost and rarity; the handoff §3a renames are applied and `quest_dutch_courage` and `quest_cheat_code` exist.
  2. Mosjes carry `startMP`, 3 level rows (Power + traits), ability and synergy texts and `limitPerDeck`; Piecies/Snelle carry `tag` (food 7, pet 5, substance 9, gear 6, at most one per card), `stays`, `levelGate`, `limitPerDeck`, `givesMP`; Quests carry `stack`, `band`, `rollTrait`, cost, win/lose and extras; Places carry `cost`, `goodFor`, `badFor`, `limitPerDeck`.
  3. Parked/cut cards, Personal Quests, the duo decks and the old starter decks never show up in a deck, booster, deck builder list or bot card pool, while their data is still in `src/data/`; Drain Zone and The Void are playable.
  4. Each of the 3 Example Decks loads as 30 cards, max 2 copies, ★★★★★ max 1, with its starting Mosje inside.

**Tests to add**: E28 (tags), E29 (data + hidden exclusion), E30 (decks).
**Notes**: Keep every card id. Split rules `rarity` from a derived `frameTier` and add the editor `foil` flag (Phase 7 §A1/§A9) here so later UI work only reads data. V4 fields (`mpCost`, `roll.thresholds`, `successMP`/`failMP`, `requirement: "level1"`, …) are dropped as their consumers are rewritten in Phases 54–57.
**Plans**: 7 plans (7 sequential waves)
Plans:

- [x] 53-01-PLAN.md — Shared Card List / Example Decks parsers, 183-entry id map, QUEST_BANDS, getFrameTier, getCopyLimit
- [x] 53-02-PLAN.md — Idempotent text-patch generator + 32 Mosjes (2.0 fields); lists expected V4 failures for 53-03
- [x] 53-03-PLAN.md — parseMosjeName comma form + bounded rewrite of V4 Mosje-text tests (suite green again)
- [x] 53-04-PLAN.md — 73 Piecies + 20 Snelle (tag/stays/levelGate/limitPerDeck/givesMP), E28 tags, E29 part
- [x] 53-05-PLAN.md — 38 Quests (Card List `text`, incl. Dutch courage, Cheat code) + 20 Places, Drain Zone/The Void unhidden
- [x] 53-06-PLAN.md — Hide 15 parked/cut cards (disabled flag), un-hide Drainer, E29 umbrella bijection + exclusion
- [x] 53-07-PLAN.md — 3 Example Decks + E30, old decks hidden, deck surfaces/tests/specs, phase gate (npm test + sim)

**Quest rarity note**: the 2.0 Card List prints no Quest rarity (Quests are framed by stack colour, Phase 7 §A7). The V4 Quest `rarity` is kept unchanged in Phase 53 (V4 only); per Phase 7 §A7 Quests use the tier 1 boxed frame (`getFrameTier` returns 1).

### Phase 54: Energy, Levels and Getemt

**Goal**: Mosjes gain levels, get getemt, win and lose by the 2.0 rules, and Energy (never MP) pays for everything.
**Depends on**: Phase 53
**Requirements**: RULE-01, RULE-02, RULE-03, RULE-04, RULE-09
**Success Criteria** (what must be TRUE):

  1. A player starts with 2 Energy, gains 1 at the start of each own turn up to 6, keeps unspent Energy, and can't pay more than they have; no card or ability spends MP.
  2. A Mosje at 95 MP that gains 10 from any source (a Piecie as well as a Quest) goes up one Level at 0 MP; a Level 3 Mosje at 90 that gains 25 ends at 95.
  3. A loss that leaves a Level 2–3 Mosje at 0 MP or less drops it one Level at 50 MP; at Level 1 it goes sideways at 0 MP, skips its owner's next turn and stands up at the end of that turn; getemt again while sideways sends it to the Welloe pile; a loss reduced to 0 by a shield causes no getemt, even at 0 MP.
  4. A player whose Mosje reaches Level 3 wins only if it is still Level 3 at the start of their next turn; a player with no Mosje left outside their Welloe pile loses.
  5. After any gain, loss, halving or doubling, MP is a multiple of 5 and never below 0, Power is a multiple of 10 and never below 0, and one loss resolves in the §2g order (base → reductions → Stabilizer cap → round/floor → no-loss check).

**Tests to add**: E1, E3, E4, E5, E6, E7, E7b, E8, E14, E27.
**Notes**: MP-touching phase: run the full CLAUDE.md verification including the sim. The old Ronald Kip stacking test is replaced in Phase 59.
**Plans**: 16 plans (12 waves)
Plans:

- [x] 54-01-PLAN.md — Energy pool (start 2, +1/turn, max 6), payEnergy/canPay/gainEnergy, welloePile state, E1, test builder + setEnergy hook
- [x] 54-02-PLAN.md — Energy pays Piecie activations, Snelle and Places; Welloe Force stops spending MP
- [x] 54-03-PLAN.md — Ability Energy costs in src/rules/abilityEnergyCosts.js; useMosjeAbility charges on success; Ronald/Youri/Gandoe stop taking MP
- [x] 54-04-PLAN.md — 20 MP Quest cost and MP gates removed from UI/bot, Energy labels, no-MP-currency guard (RULE-01 complete)
- [x] 54-05-PLAN.md — Levels stored 1-3, single createMosjeSlot factory, traits from level rows, bot level semantics
- [x] 54-06-PLAN.md — Level display 1-3 (no +1/-1 adaptors), factory-based test hook, ability-test fixtures
- [x] 54-07-PLAN.md — Gain pipeline: level-up resets to 0, L3 cap 95, getPower, 2.0 normaliser, allowLevelUp deleted (E3, E7b, E14, E27 gain)
- [x] 54-08-PLAN.md — Engine-test fixtures to Level 1 + no-Level-0 guard
- [x] 54-09-PLAN.md — One-loss pipeline in §2g order (registrable steps, Stabilizer after reducers, reduced-to-0 = no loss)
- [x] 54-10-PLAN.md — Getemt (L2-3 -> -1 @50, L1 sideways, again -> Welloe pile), separate Welloe pile, Reborn/Call re-pointed (E4, E6)
- [x] 54-11-PLAN.md — Sideways lifecycle per Mosje (skip owner's next turn, stand up at its end), UI/bot gates (E5)
- [x] 54-12-PLAN.md — Hold-Level-3 win at turn start, no-Mosje-left loss (field+hand+deck), V4 wins removed (E7, E8; RULE-04 complete)
- [x] 54-13-PLAN.md — Funnel Piecie effect MP writes + static funnel guard
- [x] 54-14-PLAN.md — Funnel Mosje ability, Quest and Snelle MP writes
- [x] 54-15-PLAN.md — Funnel Places/turnManager/bot/UI, Ronald Kip stacking under 2.0, smoke invariants (RULE-02/03/09 complete)
- [x] 54-16-PLAN.md — Playwright specs aligned (no Level 0, getemt, hold-L3) + phase gate (Node smoke stands in for the sim)

### Phase 55: Turn Flow, Setup and Protection

**Goal**: A 2.0 game sets up and runs turn by turn under the 2.0 flow, with every V4 leftover rule gone.
**Depends on**: Phase 54
**Requirements**: RULE-05, RULE-06, RULE-07, RULE-08, RULE-10, TABLE-01
**Success Criteria** (what must be TRUE):

  1. A new game puts each deck's starting Mosje on the field free and fresh, deals 3 cards and 2 Energy to each player, turns 3 Quests face-up and lets the highest die go first; player 1 has 3 cards after their first draw step, player 2 has 4.
  2. A player can summon a Mosje from hand on their turn by paying its Energy cost (it arrives fresh), never above 2 Mosjes per field; a player who starts a turn with an empty field gets their cheapest Mosje from hand or deck placed free and fresh, and the deck is shuffled after a search.
  3. Drawing from an empty deck shuffles the discard pile (never the Welloe pile) into a new deck, and that whole turn only allows placing Piecies face-down.
  4. A fresh Mosje can't attack, can't be chosen or hit by any opponent card or ability, and ignores Places until its owner's next turn; a just-levelled Mosje is marked level-up protected until its owner's next turn; start-/end-of-turn triggers fire and "this turn" boosts expire.
  5. Level 0, MP costs, the first-turn Quest lock, the 4th Piecie slot, the 6-card opening hand and the "active Mosje" concept are gone from the engine (every "your Mosje" effect asks which of your Mosjes).

**Tests to add**: E2, E9, E11, E21.
**Notes**: Extend today's U8 `entryProtected` into 2.0 fresh. Rewrite `docs/phase0-rulings.md`, `docs/card-reference.md`, `docs/developer-handoff.md`, `src/rules/card-specific-rulings.md` to point at the 2.0 docs (handoff §7) so the CLAUDE.md "read these first" list stays true on this branch.
**Plans**: 7 plans (7 waves, sequential)
Plans:

- [x] 55-01-PLAN.md — Setup: starting Mosje free+fresh, 3-card hand, 3 typed Quest stacks face-up, opening die, R5 first-draw skip (E11)
- [x] 55-02-PLAN.md — Turn loop order, R1 empty field (E9), trickle removed, level-up protection flag, this-turn expiry (RULE-05, RULE-06)
- [x] 55-03-PLAN.md — Cooldown turn replaces deck-out skip (E21), summon pays Energy (E2), bot/UI (RULE-07, TABLE-01)
- [x] 55-04-PLAN.md — Fresh 2.0: opponent-proof by source, AoE skip, ignores Places, COST bypass gone (RULE-08)
- [x] 55-05-PLAN.md — First-turn Quest lock and 4th Piecie slot removed, V4-leftover static guard
- [x] 55-06-PLAN.md — "Active Mosje" removed: own/opp target resolvers, UI picker, bot choice (RULE-10)
- [x] 55-07-PLAN.md — Playwright alignment + 2.0 turn-flow spec (headless), pointer docs, phase gate

### Phase 56: Attacking and Quests

**Goal**: Each Mosje can take its one action per turn: attack an opponent Mosje with its Power, or try one of the 3 typed Quests.
**Depends on**: Phase 55
**Requirements**: PLAY-01, PLAY-02, PLAY-03, PLAY-04, PLAY-05, PLAY-06, PLAY-07
**Success Criteria** (what must be TRUE):

  1. A non-fresh, upright Mosje attacks one opponent Mosje and the target loses MP equal to the attacker's current Power (Power 0 does nothing); fresh and just-levelled targets can't be chosen; attack triggers fire.
  2. A Mosje that attacked can't try a Quest that turn, and a Mosje that tried a Quest can't attack.
  3. The middle shows one face-up Quest from each of the Fighting (13), Digital (13) and Artistic (12) stacks; any Mosje may try any of them, rolling 1 d6 per ★ of the Quest's trait (min 1, max 4, also with +1 die effects) and resolving by its band's need and win/lose MP; Trained refuses a ★ Mosje and wins +25 for ★★ without a roll.
  4. A Quest's "First you must…" cost is paid before the roll and never refunded ("hand or a ready one" accepts both); a fail adds a token, and a win or a second token replaces the Quest from its stack, which reshuffles its own discards when it runs out.
  5. A won Quest's jab makes one non-fresh opponent Mosje (the winner's choice) lose 10 MP and can getemt it, and also hits a level-up-protected Mosje; named bonuses, +1 die rules, Vraag Aad, Cheat code's draw, Debug System and Parkeren Delft work.

**Tests to add**: E10, E12, E13, E15, E16, E17, E18, E19, E20.
**Known gap from Phase 54 (54-11)**: `attemptGeneralQuest`/`attemptPersonalQuest` don't know the acting Mosje, so sideways Mosjes are blocked from Quests only by the UI picker and bot. The new Quest and attack actions must take the acting Mosje and call `canMosjeAct` (engine-level gate + test).
**Notes**: Use `docs/obby-2.0/tools/obby_desk_sim.py` as a reference for turn order and getemt, not as code. Old General/Personal Quest tests are rewritten or deleted here.
**Plans**: 9 plans (7 waves)
Plans:

- [x] 56-01-PLAN.md — One-action gate (canMosjeAct), attackMosje by Power, attack trigger registry (E12, E10 attack side; PLAY-02)
- [x] 56-02-PLAN.md — Quest dice count/seeded roll, bands, stack tokens/replace/reshuffle (E15, E16, E17 unit)
- [x] 56-03-PLAN.md — Quest attempt: conditions, costs, +1 die rules, roll/resolve, one action (E13, E17, E18, E20; PLAY-01/03/04/05/06)
- [x] 56-04-PLAN.md — Quest extras: jab, named bonuses, Vraag Aad, Cheat code, Debug System, Parkeren Delft, Form Alliance (E19; PLAY-07)
- [x] 56-05-PLAN.md — Bot: per-Mosje attack-or-Quest by expected MP swing, V4 quest-risk helpers replaced
- [x] 56-06-PLAN.md — UI: 3 face-up Quests panel, Attack / Quest flows on existing modals, V4 Quest UI removed, test hooks
- [x] 56-07-PLAN.md — resolveQuest consumers moved to the 2.0 attempt; resolveQuest deleted
- [x] 56-08-PLAN.md — Rest of V4 Quest system deleted (shared deck, Personal, thresholds) + static guard
- [x] 56-09-PLAN.md — Playwright headless: attack-and-quest-2-0 spec, 55-07 Quest fixmes re-enabled, specs off V4 UI, phase gate

### Phase 57: Piecies, Snelle, Places and Reaction Windows

**Goal**: Piecies, Snelle, Places and the Welloe pile follow the 2.0 table rules, and the engine pauses to offer reaction Snelle at the right moments.
**Depends on**: Phase 56
**Requirements**: TABLE-02, TABLE-03, TABLE-04, TABLE-05, TABLE-06, SHELL-04
**Success Criteria** (what must be TRUE):

  1. A Piecie placed face-down for free is not ready that turn, is ready on its owner's next turn and activates by paying its cost; a 4th Piecie can't be placed; a Stays card stays face-up in its slot until its end time, then goes to the discard pile.
  2. A Snelle can be played from hand on either player's turn with saved Energy, only into a free slot; it resolves and is discarded (Blensen! stays until end of turn); no Snelle on a cooldown turn.
  3. At each of the 7 reaction moments (targeted, would lose MP, attacked, to the Welloe pile, after a Quest roll, after a Piecie activation, Jensen! played) the engine pauses and offers the defending player or bot their eligible Snelle, only when they have a free slot and enough Energy.
  4. A Place can be played from hand on your turn only when none is in play; it works at once without a slot, stays until destroyed and goes to its owner's discard pile.
  5. The Welloe pile is separate from the discard pile and never shuffled back, and only Mosje Reborn and Call of the Welloes take Mosjes out (not under Welloe Graveyard); no test anywhere still encodes a V4 rule and `npm test` is green.

**Tests to add**: E22, E23, E24, E25.
**Notes**: This phase builds the reaction-window framework and the table rules; the individual Snelle and Place effects come in Phase 60. SHELL-04 closes here because this is the last phase that replaces a V4 rule.
**Plans**: 7 plans (7 waves, sequential)
Plans:

- [x] 57-01-PLAN.md — Piecie readiness (isPiecieReady, no playedOnTurn+1 fallback), 3 Piecie-only slots, headless Activate-button repro + fix (E22)
- [x] 57-02-PLAN.md — Stays lifecycle (end times, discard at once otherwise), V4 persistence removed (E25; TABLE-02)
- [x] 57-03-PLAN.md — Snelle slot rule + immediate discard, Blensen! until end of turn; Welloe pile exit gate (E23; TABLE-03, TABLE-06)
- [x] 57-04-PLAN.md — Places from hand, one in play, works at once, no slot; activatePlace removed from engine/bot/UI (E24)
- [x] 57-05-PLAN.md — Reaction-window engine (7 defender + 3 acting-player moments, window queue, pendingReaction + resolveReaction, Snelle reactionMoments data) + bot responder
- [x] 57-06-PLAN.md — Human reaction prompt on the generic modal, V4 interrupt removed; Playwright U6 + U7 (TABLE-04, TABLE-05)
- [x] 57-07-PLAN.md — +1 die Piecies on questExtraDice (chain-1/6), VIS-01/02/08 on 2.0, fixme-reason guard, V4 audit, phase gate (SHELL-04)

### Phase 58: Mosje Abilities and Synergies

**Goal**: Every Mosje does what its Card List ability and synergy texts say, with activated abilities paid in Energy.
**Depends on**: Phase 57
**Requirements**: EFX-01, EFX-05, EFX-06, TEST-01
**Success Criteria** (what must be TRUE):

  1. The 18 Mosjes of the 3 Example Decks, then all 32 Mosjes, do exactly what their Card List ability text says, each shown by a card test that boots the real game and asserts on-screen MP / Power / Energy / hand.
  2. Activated abilities cost Energy and are refused when the player can't pay.
  3. Synergy holder texts work with their 2.0 partner on the field and not without, and work without the partner while Synergy Chamber is in play; a Piecie activated for free never starts another chain (Jisca + DDR Chris on one activation).
  4. The Tactician sets a Mosje's MP to 10–75 until end of turn, then snaps back to the real MP plus that turn's changes; getemt during the turn works normally.
  5. Engine tests E1–E30 all pass in `npm test`.

**Tests to add**: E26; card-test-library entries for all 32 Mosjes (Example Deck Mosjes first); §6b chain and Synergy Chamber edge cases.
**Known gap from Phase 54 (54-07)**: Michelle's Tough Gamble double is applied as two gains, so 40 + 65×2 ends at Level 2 / 65 MP; under 2.0 it must be one gain → Level 2 / 0 MP. Fix the wiring and the assertion in `tests/engine/gandoe-michelle-synergy.test.ts`.
**Notes**: Synergy texts keep the test-guarded "While <partner> is also on your field:" convention; re-wire `synergyResolver` (and turnManager/questLogic hooks) to the 2.0 pairs.
**Plans**: 12 plans (12 waves, sequential)
Plans:

- [x] 58-01-PLAN.md — Synergy 2.0: isHolderTextActive, passive Synergy Chamber, V4 pairs removed, Senor West / FPS West / Binti / Youri holder texts (EFX-05 part)
- [x] 58-02-PLAN.md — Ability framework: rules data, trigger registry, pendingChoice, draw-step pause, chain-safe free activation, one-gain Quest win, dice queue
- [x] 58-03-PLAN.md — One data-driven ability UI flow + prompts, ability button from rules, bot defaults (no peeking)
- [x] 58-04-PLAN.md — Example Deck 1 Fighting Mosjes; Michelle double = one gain (known gap)
- [x] 58-05-PLAN.md — Example Deck 2 Digital Mosjes; FPS West 1 Energy +20/-10, Chris +15, Coert draw step
- [x] 58-06-PLAN.md — Jisca, DDR Chris, Cless Teacher on the chain rule; §6b engine chain cases
- [x] 58-07-PLAN.md — Tuk Healer, Binti, DJ 80/20 reroll at the Quest after-roll pause
- [x] 58-08-PLAN.md — The Tactician (E26, EFX-06), Jeffrey Strongman, Gandoe Destroyer, Martin Driver
- [x] 58-09-PLAN.md — Ming Natural, Ming Predictor, Jeffrey Gambler, Youri, Ronald Mastermind (in-effect Energy, free activation)
- [x] 58-10-PLAN.md — Ronald Chef, Martin Historian (+ holder), Senor West (+ holder), Coert KasteLuck, Tuk Architect (EFX-05 complete)
- [x] 58-11-PLAN.md — Card-test-library: 18 Example-Deck Mosjes headless; Michelle and bulldozer specs
- [x] 58-12-PLAN.md — Card tests for the other 14, §6b chain + Synergy Chamber headless, Phase 58 fixmes closed, E1-E30 guard (EFX-01, TEST-01)

### Phase 59: Piecie Effects

**Goal**: Every Piecie does what its Card List text says.
**Depends on**: Phase 58
**Requirements**: EFX-02
**Success Criteria** (what must be TRUE):

  1. Every Piecie in the 3 Example Decks works as its Card List text says, each shown by a card test on the real game, before the rest of the 73.
  2. Power boosts last "this turn" unless the card Stays, reductions shrink a loss instead of stopping it, and dice boosts add +1 die without going above 4 dice.
  3. Harde Didde, Klaar Met Jou and Dikke Taks can only be activated with one of your Mosjes at Level 2+; ★★★★★ cards, The Protector and Mosje Reborn are limited to 1 per deck.
  4. Ronald Kip with Ronald, The Master Chef gives 60 + a draw, Ronald Kip + MP Amplifier stacks as the Card List says, and Leipe Swap never causes a level-up or a getemt.

**Tests to add**: card-test-library entries for all 73 Piecies (Example Deck Piecies first); §6b Ronald Kip, Harde Didde / Klaar Met Jou gate and Leipe Swap edge cases.
**Known gap from Phase 54**: `tests/ui/simulation/redbull-coert.spec.js` (2 specs, now `test.fixme`) and the Coert part of `tests/ui/cinema/redbull-abilities-cinema.spec.js` encode the V4 "Coert pays 10 MP" rule; rewrite them against Energy when Redbull is rebuilt (decide whether a Redbull re-use pays the Energy again — Card List says "pay its cost again").
**Known gap (found in 58-12)**: the Affoe-getemt case in `tests/ui/cards/card-chains.spec.js` is flaky (~3/8 fail, also on pre-58-12 code); find the cause (reproduce, then fix) when Affoe is rewritten.
**Notes**: MP-touching phase: the new Ronald Kip test replaces the old stacking test (the Node bot-vs-bot smoke in `npm test` stands in for the sim). Piecie effects live in one file per Card List section (Gandalf, 2026-10-15).
**Plans**: 8 plans (8 waves)
Plans:

- [x] 59-01-PLAN.md — Framework: Piecie choice pause/resume, Level 2+ gate + Only-if/Needs conditions, target table for all 73 + generic picker, Tikker/Hemorrhage Stays, V4 Piecie runner retired
- [x] 59-02-PLAN.md — Example Decks MP / Substance / Gear (16), Binti food extra, 2.0 Piecie card-test library, Affoe-getemt flake fixed
- [x] 59-03-PLAN.md — Example Decks Attack / Pet / protection (10), end-of-turn losses, Dikke Taks double hit, Stays bound to a Mosje
- [x] 59-04-PLAN.md — Example Decks Utility (8), reroll grant, Chain Reaction free path (all Example-Deck Piecies done)
- [x] 59-05-PLAN.md — MP / Substance / Gear / Pet rest + MP Amplifier + Synergy Field (14), section 6b Ronald Kip test
- [x] 59-06-PLAN.md — Attack rest, dice rest, draw rest (16), Battle Concert, TemPiecie lock
- [x] 59-07-PLAN.md — Redbull, Double Trigger, Dubbele Ding, Leipe Swap; Redbull + VIS-02 specs live
- [x] 59-08-PLAN.md — Mosje Shield, Welloe Force, Mosje Reborn, Call of the Welloes, Dingetje toch?!; 73-Piecie coverage guard, full headless run, EFX-02 tick

### Phase 60: Snelle, Places and Hidden Information

**Goal**: Every Snelle and Place works as the Card List says, hidden-info cards only reveal to the right player, and every card in the game has a card test.
**Depends on**: Phase 59
**Requirements**: EFX-03, EFX-04, EFX-07, TEST-02
**Success Criteria** (what must be TRUE):

  1. All 20 Snelle work as their Card List text says (Example Deck Snelle first), including Jensen! → Frenssen! → Blensen! with Blensen! free after a Jensen!, and Harde Didde / Klaar Met Jou answered by Not Today! and Jensen!.
  2. All 20 Places work as their Card List text says (Example Deck Places first); Momentum Stabilizer caps a 40 hit at 30; fresh Mosjes ignore both sides of a Place.
  3. Ronald, FPS West, Stookerino, Jantje, Chef's Special and Those Eyelashes reveal cards only to the player entitled to see them; the other side's hand is never exposed.
  4. Every Card List card has a card-test-library entry, including all §6b must-have edge cases, and the card suite is green.

**Tests to add**: card-test-library entries for all 20 Snelle and 20 Places; §6b Jensen chain and Momentum Stabilizer edge cases.
**Plans**: 8 plans (8 waves, sequential)
Plans:

- [x] 60-01-PLAN.md — Snelle framework (context, Needs/Only-if, pick pause, Protector limit) + Momentum Rush, Bijna Welloe, Ff Haaltje Nemen, Chillingsvoorbij!, Jantje Snelle; 2.0 Snelle registry
- [x] 60-02-PLAN.md — Protect + dice Snelle (Emergency Healings, Protector, Perfect Dodge, Drain Reversal, Not Today!, Lucky Cóin, Sleutelpuntje, Je Weet Niet); V4 loss interceptions gone
- [x] 60-03-PLAN.md — Cancel / copy Snelle (Jensen!, Frenssen!, Blensen!, Counter Strikka, Jammertje, Dubbele Temminks, Gevalletje); §6b Jensen chain + Harde Didde / Klaar Met Jou answers (EFX-03 done)
- [x] 60-04-PLAN.md — Place Power in getPower (8 Places), Drain Zone gap, getMosjePower hook, 2.0 Place registry
- [x] 60-05-PLAN.md — Turn-start / dice / Quest Places (Gym, Bank Chilling, Eendjes, Skiffa, Tesla, Quest Haven, Obby #1, Parkeren +20, DGS); V4 Place hooks + questBonusMP retired
- [x] 60-06-PLAN.md — Cost / loss Places (Coert's Caravan, Delluft fee, Dierenasiel, Welloe Graveyard, Momentum Stabilizer §6b, Zo is Natuur, The Void, Synergy Chamber) (EFX-04 done)
- [x] 60-07-PLAN.md — Hidden info: per-viewer state.revealed, reveal modal, bot limited to reveals (6 cards); V4 Snelle UI removed (EFX-07)
- [x] 60-08-PLAN.md — Quest card tests (38), 183-card coverage guard, Phase 60 fixmes closed, full headless card suite, ticks (TEST-02)

### Phase 61: Bot 2.0

**Goal**: The bot plays legal, sensible 2.0 games against a human or another bot.
**Depends on**: Phase 60
**Requirements**: BOT-01, BOT-02, BOT-03, BOT-04
**Success Criteria** (what must be TRUE):

  1. Each bot Mosje chooses to attack or try a Quest by best expected MP swing, finishes a getemt when it can and protects a Level 3 Mosje.
  2. Across bot-vs-bot games with all 3 Example Decks, the bot pays Energy, plays Piecies, Snelle, Places and summons only when legal and never targets a fresh or level-up-protected Mosje.
  3. A bot holding a reaction Snelle keeps a slot free and plays it when a matching reaction window opens.
  4. Bot decisions read only what a player at a real table would know (no opponent hand, no deck order), guarded by a test.

**Tests to add**: bot strategy unit tests in `src/bot/strategy/` coverage; a legality check over seeded bot-vs-bot games.
**Known gap from Phase 54 (54-09)**: Drain Reversal's reflect now uses the raw incoming loss, not the post-reduction amount; set it per the Card List text when Drain Reversal is rewritten. - closed in 60-02 (fixed 10 reflect, per the Card List)
**Known gap from Phase 56 (56-06)**: Skiffa's Social +2 dice and Tweede Kans reroll aren't wired into the 2.0 Quest roll; two `place-skiffa.test.ts` cases are `it.skip` until then. - closed in 60-05 (2.0 Skiffa reroll grant, the V4 +2 Social cases deleted) and Phase 59 (TweedeKANs reroll grant)
**Known gap from Phase 60 (60-06)**: the bot's affordability check uses printed costs without the Delluft parking fee (engine refuses safely); include fees in bot Energy planning. - closed in 61-02 (and 61-06 for own-turn reaction offers)
**Open engine gaps found by the 61-08 refusal sweep (1800 extra seeded games; none occur in the 15 legality games - Gandalf to decide)**: (1) Drain Reversal's rider (one opponent Mosje loses 10 MP) can send the attacker sideways, so the held attack replays with "This Mosje cannot act" and the whole reaction is refused (9 of 1800 games, e.g. seed 0xB00E CREATIEVELINGEN vs REGELAARS). (2) Perfect Dodge against a sideways 0 MP Level 1 target: the window state already holds `_pendingWelloe`, playing the Snelle sweeps the Mosje to the Welloe pile and the held attack fails with "Invalid attack target" (1 of 1800, seed 50349 TAKSEN vs CREATIEVELINGEN). Details in `.planning/phases/61-bot-2-0/deferred-items.md`.
**Open, not a refusal**: the bot never uses draw-step abilities (Coert Tech, Martin Historian); the draw step is settled with a normal draw.
**Notes**: Adapt the existing strategy layer; port the desk sim bot's ideas, not its code.
**Plans**: 9 plans (9 waves, sequential)
Plans:
**Wave 1**

- [x] 61-01-PLAN.md — BOT-04 foundation: getBotView / asBotView table view, all choosers project on it, trap-state + source-scan guard test

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 61-02-PLAN.md — Energy-legal bot: fee-aware payment helpers (Delluft gap), chooseSummon / shouldUseAbility / choosePlaceToPlay, engine-refused metric

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 61-03-PLAN.md — Value model (TDD): slotWorth, valueOfGain, valueOfLoss (2.0 level / getemt rules), opponentThreat

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 61-04-PLAN.md — Attack or Quest per Mosje by expected value: getemt finishing, Level 3 guard, acting order, value jab, Example Deck profiles

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 61-05-PLAN.md — Piecie activations: 2.0 tags, engine gate + Energy budget + usefulness; own targets protect Level 3; Mosje picks

**Wave 6** *(blocked on Wave 5 completion)*

- [x] 61-06-PLAN.md — Reaction slot + Energy reserve (BOT-03); Delluft fee in own-turn reaction offers (engine)

**Wave 7** *(blocked on Wave 6 completion)*

- [x] 61-07-PLAN.md — Reaction answers for every Card List reaction Snelle (defensive + counter), reaction-played metric

**Wave 8** *(blocked on Wave 7 completion)*

- [x] 61-08-PLAN.md — Own-turn Snelle and Place fit; seeded-game runner; refusal sweep to 0

**Wave 9** *(blocked on Wave 8 completion)*

- [x] 61-09-PLAN.md — Seeded bot-vs-bot legality check (3 Example Decks + Delluft), full suites, README, gap notes, BOT-01..04 ticked

### Phase 61.1: Bot 2.0 follow-up: engine reaction-replay fixes and bot-test hardening (INSERTED)

**Goal:** The reaction replay and the bot's own tests have no known holes left from the Phase 61 verifier (61-VERIFICATION.md, deferred-items.md).
**Requirements**: BOT-02, BOT-04 (hardening; no new requirement IDs)
**Depends on:** Phase 61
**Success Criteria** (what must be TRUE):

  1. Drain Reversal: if its rider puts the attacker out of action, the attack fizzles and the Snelle stays paid (Card List "Rulings", 2026-10-18); no refused reaction. Failing-first spec from seed 0xB00E (CREATIEVELINGEN vs REGELAARS) plus an engine-level case.
  2. Perfect Dodge against a sideways 0 MP Level 1 target no longer fails with "Invalid attack target" (window state carries `_pendingWelloe`). Failing-first spec from seed 50349 (TAKSEN vs CREATIEVELINGEN). No rule question.
  3. The `engine-refused` metric also covers the silent paths in `settleMosjePauses.js` (refused `resolvePendingChoice`, `finishDrawStep`) and the second failure path in `settleReactions.js`; the seeded legality test still asserts 0.
  4. The BOT-04 guard also covers `botDriver.js`, `settleReactions.js`, `settleMosjePauses.js` and `pickBotDeck.js` (source scan over `src/bot/*.js` with a short own-seat allowlist, or a full-turn invariance test that swaps the opponent hand with its deck top). A hidden read in `botDriver.js` must fail a test.
  5. The seeded legality runner counts "fizzled on a fresh Mosje" log lines for single-target hostile effects and the test asserts 0 outside the all-targets cards (Straffoe).

**Tests to add:** the two failing-first reaction specs, plus the guard/metric tests above. Cheap process applies (no research agent, no plan-checker).
**Plans:** 4/4 plans complete (verifier `passed` 5/5, 61.1-VERIFICATION.md)

Plans:

- [x] 61.1-01-PLAN.md — Drain Reversal: sidelined attacker fizzles the held attack (failing-first from seed 0xB00E)
- [x] 61.1-02-PLAN.md — Perfect Dodge vs sideways 0 MP target (seed 50349); resolvePendingChoice now sweeps via checkVictory
- [x] 61.1-03-PLAN.md — `engine-refused` metric on the silent paths + fizzled-on-fresh-Mosje count
- [x] 61.1-04-PLAN.md — BOT-04 guard over botDriver/settleReactions/settleMosjePauses/pickBotDeck + docs + phase verification

### Phase 62: 2.0 Card Faces

**Goal**: Every card face follows the Phase 7 §A frame spec.
**Depends on**: Phase 53 (data); builds on the rarity-tier card design on `main` (`src/ui/cardV1/`)
**Requirements**: UI-04, TEST-04
**Success Criteria** (what must be TRUE):

  1. Every card shows its Energy cost top-left as a big number with "COST" under it (0 shows "0"; Blensen! shows "4" with "or free") and a frosted text box with readable contrast.
  2. Mosjes are always full art, with foil only on ★★★★★ or the `foil` flag, and show 3 level rows with the current Level lit (L1 in hand and deck builder).
  3. Piecies show their tag first (Food / Gear / Substance / Pet, else MP / Attack / Utility), a STAYS chip and a "Needs:" line only when they have a requirement; Snelle show "Instant · any turn"; Places show cost and "Good for · Bad for".
  4. Quests use their stack colour with the dice need top-left, "Rolls:" + band, WIN / LOSE in the footer and 2 fail pips on the field tile.
  5. The Phase 7 §A10 unit tests and Playwright screenshots at 1920×1080 pass.

**Tests to add**: A10 unit tests (frame tier, foil, Piecie label, cost 0) and A10 Playwright screenshots.
**Known gap CLOSED in 62-03** (was: pre-existing, found in Phase 55): `tests/ui/cards/cardv1-hand.spec.js` 230px text-collision check fails for mosje_martin_historian, mosje_martin_senor_west, piecie_bowie_stormey, piecie_tony, piecie_gekke_vogels (long 2.0 texts); fix with the 2.0 card faces.
**Known gap (found in 62-07, for Gandalf)**: `tests/ui/cards/hand-animation-perf.spec.js` is red (hand hover p95 frame time 66.7 ms vs < 25 in headless software rendering). Green on 907734c (16.7 ms), already 50.1 ms on 0355d80 (hover dock + 150% hand); the Phase 62 frosted `backdrop-filter` adds on top. Without blur 50.0, without dock 50.0, without both 16.7. Needs a design call (blur radius / dock cost); the test is untouched.
**Notes**: Decide per unmerged UI branch (`ui/arena-hover-spotlight`, `ui/card-frame-v1`, `ui/rarity-tiers`) whether to bring it into `obby-2.0` first.
**Mobile-ready rule (from backlog 999.2)**: card faces scale from ONE size token (container-relative units, no fixed-px layout) and stay free of text collisions from the hand size (~230 px) down to roughly 100 px wide; text that no longer fits is covered by the large detail view, not by shrinking fonts forever. Fixing the existing 230 px collisions (Known gap above) is the first step. Phone layout itself is Phase 65.
**Plans**: 7 plans (linear waves 1-7, one plan at a time)

Plans:

- [x] 62-01-PLAN.md — needsText data + Card List guard, pure face helpers, frame tier from getFrameTier (foil, rarity diamonds), A10 unit tests
- [x] 62-02-PLAN.md — shared 2.0 pop-up face (cost, frosted text box, level rows, footer, clamp, 150 px collapse) + Mosje face; zone-collision helper
- [x] 62-03-PLAN.md — Piecie + Snelle faces (Needs line, tag-first label, STAYS, Instant · any turn, or free); 230 px Known gap closed
- [x] 62-04-PLAN.md — Place face (cost, verbatim Good for · Bad for) + Quest face (stack colour, need, Rolls, WIN/LOSE, placeholder art)
- [x] 62-05-PLAN.md — 2.0 field tiles for every type (Power/MP, STAYS, Quest 2 fail pips); hover popup reads tile hooks
- [x] 62-06-PLAN.md — hover/detail panel (flavour, rarity, Limit 1, reminder), no V4 card text left, ?cardv1=off + legacy face code removed
- [x] 62-07-PLAN.md — phase sweep: A10 Playwright screenshots + contrast pixel sample, 183-card collision sweep, full card suite, docs

**UI hint**: yes

### Phase 63: 2.0 Board and Player Actions

**Goal**: A human player can play every part of a 2.0 turn on the 2.0 board.
**Depends on**: Phase 62 (and the engine phases 54–60)
**Requirements**: UI-01, UI-02, UI-03, UI-05
**Success Criteria** (what must be TRUE):

  1. At 1920×1080, each player has one row of 3 Piecie slots + 2 Mosjes, the middle shows the Place, the 3 Quests with their stacks and fail tokens, and End Turn, and the hand sits at the bottom.
  2. Each player shows 6 Energy crystals that fill each turn, drop on payment and cap at 6.
  3. Field Mosje tiles show Power, LVL chip and MP; sideways Mosjes are rotated 90°; Fresh and Protected badges appear at the right times; Level 3 reads "LVL 3 · HOLD"; a Tactician-set MP shows the temporary MP with the real MP small.
  4. The player can attack (pick attacker, then target, invalid targets disabled), try Quests, play Places and answer reaction prompts, and a cooldown-turn banner blocks everything except placing Piecies.

**Tests to add**: U1, U2, U3, U4, U5, U6, U7, U8, U9, U10, U12 (plus the A10 badge / level-row screenshots on the live board).
**Mobile-ready rules (from backlog 999.2; cheap now, expensive to retrofit later)**: (a) every player action (attack, Quest, Place, Activate, End Turn, reaction answers) is reachable by click/tap; hover spotlight and hover zoom are extras, never the only way. (b) The board is laid out on ONE scalable root (size tokens, no hard-pixel positions), so a single scale can fit any viewport. (c) The hand never covers an action control (this also fixes the Phase 57 gap listed under Phase 64). (d) Interactive controls are at least 44 px at the scale where they would show on a phone. Phone layout and gestures themselves are Phase 65.
**Plans**: 8 plans (linear waves 1-8, one plan at a time)

Plans:
**Wave 1**

- [x] 63-01-PLAN.md — layout shell: --bu tokens, always-drawn 5 slots per row, 3-column middle strip, End Turn moved, status strip slot, hand clearance; U12 geometry

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 63-02-PLAN.md — 6 Energy crystals + spend preview, deck / discard / Welloe piles, graveyard preview cherry-pick (748d44e); U1

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 63-03-PLAN.md — Quest tiles on visible stacks with live fail pips, Place tile + owner chip, Place-coloured felt, Place leaves the top bar; U5, U7

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 63-04-PLAN.md — tile states: live Power, Fresh / Protected / Sideways / ACTED badges + toasts, LVL 3 · HOLD, Tactician temp MP, status strip (cooldown / hold / bot-turn); U3, U4 + A10, U10

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 63-05-PLAN.md — action tray + attack targeting (preview, Confirm) + Quest choosing on tiles, flow presets, boardTaps helpers (additive); U2

**Wave 6** *(blocked on Wave 5 completion)*

- [x] 63-06-PLAN.md — cut-over: remove top-bar Attack / Quest and tile Ability / Activate buttons, migrate every helper and spec to the tap flow

**Wave 7** *(blocked on Wave 6 completion)*

- [x] 63-07-PLAN.md — End Turn hint + confirm, cooldown greying, mobile-ready reaction prompt, clickEndTurn migration; U6, U8, U9

**Wave 8** *(blocked on Wave 7 completion)*

- [x] 63-08-PLAN.md — sweep: tap-only turn, 44 px floor + no-overlap at 1920 / 1280, place-play at 1280 (57 gap), full card suite, handoff docs, UI-01/02/03/05 ticked

**UI hint**: yes

### Phase 64: Lobby, Full Games, Simulation and Deploy

**Goal**: Anyone can open eightytwenty.nl/obbycardgame2 and play a full 2.0 game against the bot with one of the 3 Example Decks.
**Depends on**: Phase 61, Phase 63
**Requirements**: SHELL-01, SHELL-02, SHELL-03, TEST-03, TEST-05
**Success Criteria** (what must be TRUE):

  1. The 2.0 lobby offers Play vs Bot and Watch Bots, each with a picker of the 3 Example Decks; online play, login, collection, store and deck builder are hidden (code kept).
  2. Bot-vs-bot games for every pairing of the 3 decks play to an end with no console errors, and Playwright specs U1–U12 all pass.
  3. `npm run test:sim` runs the 2.0 rules with the 3 Example Decks with 0 crashes and a timeout rate under 25%.
  4. A push to `obby-2.0` deploys to eightytwenty.nl/obbycardgame2 through its own workflow (same FTP secrets), a push to `main` still deploys only V4, and the 2.0 site shows an `APP_VERSION` starting with `2.0-`, bumped per shipped change.

**Tests to add**: U11 (`full-game-2.0.spec.js`); 2.0 sim scenarios.
**Known gap from Phase 57 (57-07)**: below 1920 wide (e.g. 1280) the hand overlay covers the Piecie Activate button (place-play spec fails at 1280). Fix with the 2.0 board layout; judge at ≥1920×1080 but don't break smaller windows.
**Notes**: Compare sim shape with the desk sim (median ~15 rounds, ~74% attacks, seat 1 ~55%) as a rules sanity check only; balancing is parked. Firebase is not needed for slice A. Never merge `obby-2.0` into `main` (Gandalf's call).
**Mobile-ready rule (from backlog 999.2)**: the lobby and every modal/prompt follow the same rules as the Phase 63 board (no hover-only actions, tap targets, scales to the viewport). Add a report-only 390×844 touch-emulation canary: lobby → game starts → no page-level horizontal scroll, no console errors, screenshots of the board for Phase 65. Failures here do not block Phase 64.
**Plans**: 8 plans (waves 1-7; executed one plan at a time)

Plans:
**Wave 1**

- [x] 64-01-PLAN.md — feature flags, flag-gated mode list, lobby choices / start target / launch / prefs, generic deck-tile builders (pure, vitest)
- [x] 64-02-PLAN.md — deploy-obby2.yml (obby-2.0 only, placeholder Firebase config, extended exclude list), APP_VERSION 2.0-A.1, workflow + version guards

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 64-03-PLAN.md — two-mode 2.0 lobby in index.html (deck tiles, remembered prefs, noindex), V4 account lobby hidden behind its test params, lobby spec

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 64-04-PLAN.md — U11 full-game-2.0 (9 ordered matchups) + shared seeded harness; Watch Bots human-id halt reproduced and fixed; stale V4 specs deleted

**Wave 4** *(blocked on Wave 3 completion)*

- [x] 64-05-PLAN.md — 2.0 game-over screen (mode headline, engine stats, no Munten), Play again / Back to Lobby, URL param validation, game.html noindex

**Wave 5** *(blocked on Wave 4 completion)*

- [x] 64-06-PLAN.md — `npm run test:sim` rewritten for 2.0 (90 games, crash / timeout gate, report-only shape + desk-sim sanity) and run

**Wave 6** *(blocked on Wave 5 completion)*

- [x] 64-07-PLAN.md — mobile canary (report only), live-smoke script, docs, final full sweep (U1-U12, card library)

**Wave 7** *(blocked on Wave 6 completion)*

- [x] 64-08-PLAN.md — first live deploy: pre-push report, Gandalf's go + orchestrator push (checkpoint), curl + live smoke checks
**UI hint**: yes

### Phase 64.1: UI follow-up: place-here slot tiles and board clipping fixes (piles, count badges, hover lifts and shadows) (INSERTED)

**Goal:** Gandalf's live bot-vs-bot test of the 2.0 site found two board problems: empty field slots do not clearly say "place here", and the board clips things that are painted outside a tile. This small subphase fixes both on the existing fixed board (2 Mosje + 3 Piecie tiles per player, no rule change).
**Requirements**: TBD (follow-up to UI-01 / UI-02 from Phase 63)
**Depends on:** Phase 64
**Success Criteria** (what must be TRUE):

  1. Both rows always show 2 Mosje tiles + 3 Piecie tiles; an empty slot has a clearly visible border and a faint fill with no hover needed.
  2. While a playable card is held or selected, the slots it can go into highlight and say "Place here".
  3. Nothing painted outside a tile is cut off by the board at 1920x1080 and at smaller heights: the deck and graveyard count badges and stack layers, the hover lift of tiles and piles, and tile shadows (a Playwright spec measures it).
  4. No spec is weakened; U1-U12, U11 and the Phase 63 board specs stay green.

**Notes**: Root cause of the clipping (measured 2026-10-27): `.game-board` has `overflow: hidden` and the layout leaves only about 6 px under the bottom row, while the pile count badge hangs 8 px below the tile and the stack layers reach 5-8 px. Mobile-ready rules (63 D-21) apply: nothing hover-only, 44 px floor.
**UI hint**: yes
**Plans:** 2/2 plans complete

Plans:
- [x] TBD (run /gsd-plan-phase 64.1 to break down)
 (completed 2026-10-28)

### Phase 65: Mobile Play (touch UX and phone layout)

**Goal**: Gandalf can play a full 2.0 game against the bot on his own phone at eightytwenty.nl/obbycardgame2 (lobby, board, game over; portrait).
**Depends on**: Phase 64 (every screen exists and is deployed to a URL a real phone can open)
**Requirements**: MOB-01, MOB-02, MOB-03, MOB-04, MOB-05, MOB-06, MOB-07, MOB-08, MOB-09
**Context**: `65-CONTEXT.md` (22 decisions D-01..D-22, Gandalf answered 3 AskUserQuestion rounds 2026-10-28; MOB-01..09 written in that discuss, origin backlog 999.2)
**Success Criteria** (what must be TRUE; refined in discuss-phase):

  1. In portrait from 360×740 up the whole table is visible at once without sideways scrolling or clipping: each side on 2 lines (2 Mosjes, 3 Piecies), Place, 3 Quests with stacks and pips, Energy and piles; the opponent's side shrinks first when height is tight.
  2. The hand is a swipe-up drawer behind a bottom bar (count, Energy, End Turn); a tap on a hand card raises it with the gold "Place here" slot plus Play and Details buttons; no accidental plays, and the marked slot is never covered.
  3. Attack, Quest, Place, Activate, End Turn and reaction prompts are all reachable by touch with targets of at least 44 px; nothing needs hover or long-press; every prompt and picker is a bottom sheet and the detail view fits the phone.
  4. Lobby, header and game-over are phone-ready (no truncated buttons, safe areas, version badge overlaps nothing); a phone held sideways shows a "turn your phone upright" notice; the site can be added to the Home Screen and opens full-screen.
  5. Desktop at 1920×1080 / 1920×950 does not change and the desktop table fits at 1280×800 and up; Playwright touch-emulation specs (isMobile + hasTouch, 390×844 and 360×740) pass, and a short real-device checklist (`65-HUMAN-UAT.md`) is done by Gandalf on his phone.

**Notes**: Earlier ideas (branch `feature/mobile-hand`, 2026-06-13): swipe-up hand drawer kept; zoom-to-fit board replaced by a real reflow (7 tiles cannot be read at 390 px); tap = quick-play replaced by tap-raise + Play button; long-press dropped (Details button instead). Swipes cannot be proven by screenshots: touch emulation plus synthetic swipes, then a real-device checklist. Cheap Obby process applies. Landscape layout deferred (rotate notice instead).
**Plans**: 11 plans (linear waves 1-11, one plan at a time; phone breakpoint 700 px; each plan bumps APP_VERSION 2.0-A.4 .. 2.0-A.14)

Plans:

- [x] 65-01-PLAN.md - phone breakpoint, viewport-fit + touch hygiene, rotate notice, phone header, version caption; desktop layout lock recorded on untouched code (D-01, D-02, D-07, D-18)
- [x] 65-02-PLAN.md - desktop table fits at 1280x800 and up (short-window tile token), 1920x1080 / 1920x950 untouched (D-03)
- [x] 65-03-PLAN.md - bottom bar + swipe-up hand drawer + End Turn in the bar, CDP swipe specs (D-08, D-09)
- [x] 65-04-PLAN.md - phone table sides: 2-line rows, one tile token, Energy gems + piles side cell, Welloe pill (D-04, D-06)
- [x] 65-05-PLAN.md - phone middle strip + opponent-first whole-table fit rule (pure solver, vitest) (D-05, D-06)
- [x] 65-06-PLAN.md - tap-raise hand card: pure state + reasons, raise dock in the bar, Play / Details, slot hint (D-10, D-12)
- [x] 65-07-PLAN.md - Place here never covered on touch (hit-test + geometry at both sizes), tap the gold slot to play (D-10, D-11)
- [x] 65-08-PLAN.md - bottom sheets for every modalManager prompt, phone-sized centred detail view (D-14)
- [x] 65-09-PLAN.md - tray / banner / toast clamp on 360 px, full phone turn by touch (D-13)
- [x] 65-10-PLAN.md (code committed dd246ac; manifest, icons and meta tags still uncommitted; no SUMMARY) - phone lobby + game-over, Add to Home Screen manifest + icons + iOS meta tags (D-16, D-17)
- [ ] 65-11-PLAN.md - canary promoted to asserting, full sweep, 65-HUMAN-UAT.md, docs, version 2.0-A.14 (D-19, D-20, D-21)

**UI hint**: yes

### Phase 66: UI Finishing Touches

**Goal**: The table looks as finished as the hand: every board tile shows its card's tier.
**Depends on**: Phase 63 (board), Phase 65 (phone layout settled)
**Requirements**: TBD (write in discuss-phase)
**Success Criteria** (draft, refine in discuss-phase):

  1. Board tiles show the 5 tiers: tier 1-3 as the picture in a bordered window, tier 4 full-bleed with a tier-coloured edge, tier 5 with the foil shimmer; same tier rules as the faces (`getFrameTier`), at the 240×176 tile size and on the phone layout.
  2. Any other small polish Gandalf collects while playing Phases 63-65 (timings, spacing, glows).

**Origin**: Gandalf, 2026-10-23, during Phase 63 discuss: "only the hand for now, the field we can touch up as last phase (finishing touches phase for UI)". Today every tile is the same landscape picture tile and the tiers show only on hand, hover dock and detail faces. Missing card art (gradient placeholders, Phase 7 section B) is Gandalf's side, not this phase.
**Plans**: TBD
**UI hint**: yes

### Phase 67: Online Play (Google/email accounts and 1v1 rooms, PC vs phone)

**Goal**: Two real people, each signed in with a Google or email account, can play a full 2.0 game against each other online: one on a PC, one on a phone, in different places.
**Depends on**: Phase 64 (deployed site and lobby), Phase 65 (phone layout). May run before Phase 66.
**Requirements**: TBD (write in discuss-phase; this is slice 2.0-B plus the login part of 2.0-C)
**Success Criteria** (draft, refine in discuss-phase):

  1. A second Firebase project exists for 2.0 (Gandalf creates it and adds the `FIREBASE_CONFIG_2` secret) and the 2.0 deploy writes the real config from it. V4 accounts, collections and leaderboard are never touched.
  2. A player can sign up or sign in with a Google account or an email and password on the 2.0 site; the name comes from the account. Playing vs the bot still works without signing in.
  3. Player 1 creates a room (4-digit code as in V4) and picks one of the 3 Example Decks; player 2 joins from another device with the code and picks a deck; the game starts for both.
  4. Both clients play the full game in sync using the existing V4 sync (the room holds the game state; each screen shows only its own player's hand and face-down cards, as V4 does); reaction windows, pending choices, the cooldown turn and the win all work across the two devices. Stricter data-level hiding is optional hardening, decided in discuss-phase.
  5. A dropped or closed connection is handled (reconnect, or a clear forfeit after a timeout), and the game-over screen is the same 2.0 screen for both players.
  6. Playwright specs with two browser contexts play a game end to end (PC viewport and 390×844 touch), and Gandalf plays one real PC + phone game.

**Origin**: Gandalf, 2026-10-25, during Phase 64 discuss, correcting the same-device assumption: player 1 on a PC and player 2 on a mobile "somewhere else", "entirely different people with a google account or email-made account", 2 real humans.
**Notes**: Reuse first. V4 multiplayer already exists and `src/main.js` still carries its online path (about 20 `syncPush()` call sites, `listenToState`, `onRemoteState`, `registerDisconnectLoss`), plus `src/multiplayer/authManager.js` (email + Google sign-in), `roomManager.js` (4-digit rooms) and `syncManager.js`. No spec in `tests/` covers it, so the first job is to find out what still works on the 2.0 state (reaction windows, pending choices, Energy) before writing anything new. Open for discuss-phase: a second Firebase project (handoff §1, keeps V4 accounts untouched) vs the existing project with a separate rooms path (V4's `database.rules.json` already uses `rooms/$roomCode`, so 4-digit codes would collide without a new path). Probably one phase; two only if the 2.0 reaction / choice flows need real work. Never merge `obby-2.0` into `main`.
**Plans**: TBD
**UI hint**: yes

### Progress (v2.0)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 53. 2.0 Card Data and Example Decks | 7/7 | Complete | 2026-10-10 |
| 54. Energy, Levels and Getemt | 16/16 | Complete | 2026-10-11 |
| 55. Turn Flow, Setup and Protection | 7/7 | Complete | 2026-10-11 |
| 56. Attacking and Quests | 9/9 | Complete | 2026-10-12 |
| 57. Piecies, Snelle, Places and Reaction Windows | 7/7 | Complete | 2026-10-12 |
| 58. Mosje Abilities and Synergies | 12/12 | Complete | 2026-10-15 |
| 59. Piecie Effects | 8/8 | Complete | 2026-10-16 |
| 60. Snelle, Places and Hidden Information | 8/8 | Complete | 2026-10-17 |
| 61. Bot 2.0 | 9/9 | Complete | 2026-10-18 |
| 61.1. Bot 2.0 follow-up | 4/4 | Complete | 2026-10-20 |
| 62. 2.0 Card Faces | 7/7 | Complete | 2026-10-23 |
| 63. 2.0 Board and Player Actions | 8/8 | Complete | 2026-10-25 |
| 64. Lobby, Full Games, Simulation and Deploy | 8/8 | Complete | 2026-10-28 |
| 64.1. UI follow-up: place-here slots and board clipping | 2/2 | Complete | 2026-10-28 |
| 65. Mobile Play | 10/11 | Parked on ui/mobile-play-65 | - |
| 66. UI Finishing Touches | 0/TBD | Deferred | - |
| 67. Online Play | 0/TBD | Deferred | - |

---

## Milestone v1.0 (previous)

Everything below is the v1.0 roadmap (Phases 1–52), kept as history. Requirements archived at `.planning/milestones/v1.0-REQUIREMENTS.md`.

**22 phases** | **~43 unique cards + multiplayer features + deck reworks** | **Sequential execution**

---

## Phase Overview

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | Implement Mosje Abilities | All 4 Mosjes have working abilities | IMPL-PF-M1, M2, AR-M1, M2 | 4 abilities working |
| 2 | Implement Piecies | All 26 unique Piecies functional | IMPL-PF-P1:12, AR-P1:13 | 26 Piecies resolve effects |
| 3 | Implement Snelle Piecies | All 6 unique instant cards functional | IMPL-PF-S1:4, AR-S1:4 | 6 instant effects work |
| 4 | Implement Places | All 5 unique Places functional | IMPL-PF-PL1:3, AR-PL1:3 | 5 places resolve correctly |
| 5 | Implement Quests | All 14 unique Quests functional | IMPL-PF-Q1:7, AR-Q1:5 | 14 quests work (rolls, rewards) |
| 6 | Integration & Launch | Testing, lobby, deployment | IMPL-TEST, LOBBY, SIM, REG | Both decks playable in lobby |
| 7 | Leaderboard | Global player leaderboard with win/loss/streak stats | LB-STATS, LB-PAGE, LB-NAV, LB-PROFILE, LB-DISCONNECT | Leaderboard page live, stats update after every match |
| 8 | Complete Partial Cards | Every card marked partial/deferred in card-reference.md fully working in the browser game | CARD-COMP-1 through CARD-COMP-N | All partial cards resolve correctly, no stubs remaining |
| 9 | UI & Engine Bug Fixes | Fix 5 playtesting bugs: quest roll threshold, Dubbele Dosis lifecycle, Senor West MP floor, Lucky Coin activation order, DJ Lucky Mixer turn modifier | BUG-01 through BUG-05 | All 5 bugs fixed, tests pass, no regressions |
| 10 | Deck Balance | Fix game stalling � insufficient MP generation across all 3 decks causes games to end in deck-out or stalemate instead of someone reaching Level 3 | BAL-01 through BAL-N | All 3 decks can reliably progress to Level 3; deck-out eliminated; game length reduced to target range |
| 11 | Bot Opponent | Add a basic AI opponent for offline single-player matches. Bot plays Piecie cards, activates Places, attempts Quests, levels its Mosje, and uses Mosje abilities. Players opt in via "Play Offline" checkbox in room creation. | BOT-01 through BOT-05 | Player can start and complete a full game against the bot; bot makes valid moves every turn; no Firebase required for offline mode |
| 16 | Eendjes Voeren Place | Transform Eendjes Voeren from a Piecie into a Place: resilience aura (all resilient traits max ??? while active) + Michelle +10 MP each End Phase. | EEV-01 through EEV-05 | place_eendjes_voeren in places.js; getMosjeTrait maxes resilient; Physical Force deck updated; piecie retired to booster-only |
| 17 | Place Recovery Mechanics ? | Unified per-player graveyard (Places + Mosjes + Piecies all go to owner's discard). Rework Slecht Gezet (ownership-aware: return own / destroy opponent's), rework Huisbaas (return Place from own discard), add new snelle Chillingsvoorbij! | PLACE-REC-01/02/03 + ENGINE-01/02/03 | DONE � 821 tests pass, 0 sim crashes. Engine unified, 3 recovery cards live |
| 18 | Dead-Flag Card Fixes ? | Wire 6 cards whose effect flags were set but never consumed. Wave 1 (engine + persistence): Tweede Kans reroll, Battle Concert redirect, Those Eyelashes Snelle-block � all persist on field. Wave 2 (UI-pick): Ronald Master Plan (play Piecie from discard), Ming Future Sight (quest peek/bottom), Tuk Perfect Placement (peek 5 take 2, face-down removed). | DEADFLAG-01 through 06 | DONE � 837 tests pass, 0 sim crashes. All 6 cards match their descriptions; no dead flags remain |
| 19 | UI-Modal Card Completions ? | Wire the 2 remaining "deferred � needs UI" Mosje abilities to existing modals (the reveal flags `opponentHandPeeked` + `_ronaldPeek` were dead). Plan 01 � **FPS West**: Geen Raad-style guess-a-card-type-in-opponent's-hand game, correct +70 MP / wrong -20 MP (old text archived). Plan 02 � **Ronald Chef**: pay 20 MP to pick an opponent hand card and LOCK it (unplayable) until your next turn, 3-turn cooldown. (Geen Raad was already implemented � card-reference was stale. Emergency Swap ? reworked into Leipe Swap, Phase 20.) | UICARD-01/02 | DONE � 850 tests pass, 0 sim crashes. FPS West guess game (+70/-20) live; Ronald hand-card lock + 3-turn cooldown enforced across all 4 play paths; both dead flags gone |
| 20 | Leipe Swap (temporary MP swap) ? | Rework the unused Emergency Swap into **Leipe Swap** (*leip* = Dutch slang for sick/crazy; rarest tier ???? = 1 per deck; no MP cost; stays on field 1 turn). On your turn, pick one of your Mosjes + an opponent Mosje and swap their MP; at the END of your turn swap the *current* MP back. Levels banked off the borrowed progress stick; leftover MP is handed to the other Mosje (double-swap). Imperative engine: effect + endTurn revert + target modals; rename old emergency_swap refs across both card systems + docs. | LEIPE-01 | DONE � 856 tests pass, 0 sim crashes. Leipe Swap swaps/reverts MP, banked levels persist, max-rarity deck cap set, old refs renamed |
| 21 | Quest Behaviors + Cleanup ? | **Bucket C** � wire 3 engine-doable quest behaviors via static quest-def fields read by `resolveQuest`: draw-on-success (Artistic Expression + Late Night Questing draw 2), Elimination Challenge (opponent -30 MP on success), Hack Mainframe Hacker/FPS -1 threshold id fix. **Bucket A** � delete dead `effect_jensen`/`effect_lucky_coin` stubs + tidy the unrun `.js` test, refresh stale `card-reference.md` rows (Geen Raad, Huisbaas, the 4 wired quests). (Bucket D � 3-way outcomes + turn-action gates � deferred.) | QUEST-01/02/03 + CLEAN-01 | DONE � 867 tests pass, 0 sim crashes. Draw-on-success + Elimination -30 MP + Hack FPS bonus wired; dead stubs removed; card-reference rows corrected |
| 22 | Call of the Welloes | Implement the full Call of the Welloes Piecie effect: summon a Mosje from the Welloe pile into a free active slot (level+MP restored from welloe record); Piecie stays on field as the anchor � if the Piecie leaves play the summoned Mosje immediately returns to the Welloe pile. Requires: UI pick (showOptionSelect), new `returnMosjeToWelloe` engine helper, end-of-turn sweep check, `linkedMosjeCardId` field on piecieSlot, `summonedByPiecie` field on mosjeSlot. No free slot ? effect silently cancelled. Welloe pile empty ? effect silently cancelled. | CALLW-01 through CALLW-04 | effect_call_of_welloes functional; summon + return lifecycle correct; 0 sim crashes; all tests pass |
| 26 | Debug Logging System | Add structured in-game event logging so MP changes, level-ups, and quest resolutions are clearly visible during play. Every MP gain/loss shows its source (card/effect), every level-up logs before/after state, quest rolls log threshold vs result. Output appears in the existing game log panel. Pure observability layer — no engine changes. | DBLOG-01 through DBLOG-03 | MP changes show source in log; level-ups show before/after; quest rolls show threshold vs result; log panel displays all events during a real game |
| 28 | Visual UI Tests | 10 Playwright tests covering the most historically buggy and mechanically complex areas: Dubbele Dosis lifecycle, Leipe Swap revert, quest MP floor, quest threshold display, Youri ability (single-piecie + 3-use cap), Not Today! interrupt, Laat me chillen! lifecycle, quest 2/2 cap. Every test asserts MP before/during/after. | VIS-01 through VIS-10 | All 10 tests pass headed; MP assertions cover every effect; log assertions confirm every action; no existing tests broken |
| 25.1 | Animation Overflow Fix | Animations (quest success flash, fail shake, level-up celebration) get clipped by overflow:hidden on .card and inner containers. Fix: apply animation classes to the slot wrapper (.mosje-slot) instead of the card element — slot wrappers have no overflow clip so glows and bursts render freely. ~5 lines JS + CSS selector update. | ANIMFIX-01 | All card animations visible outside card boundaries; no clipping on any slot type; node --check clean; 920+ tests pass |
| 25 | UI Polish & Feel | (E1) Quest result animations — distinct visual feedback for quest success (green flash + MP float), fail (red shake), and level-up (celebratory event); (E2) Deck archetype identities — one-line identity label per starter deck shown on deck select screen; (E3) End-game stats screen — after game ends, show quests attempted/succeeded, peak MP, biggest single gain, Mosjes lost. Pure UI/UX, no engine changes. | UIPOL-01 through UIPOL-03 | Quest results have distinct animations; deck select shows archetype identity; end-game stats screen renders correctly after win/loss |
| 24 | Interrupt Modal System | Add a "Damage Interrupt" modal so the human player can react when the bot would damage or eliminate their Mosje. Three cards hook in: (1) Not Today! — negateNextElimination flag triggers an interrupt prompt before bot elimination resolves; (2) Emergency Healings — playable as interrupt when opponent/bot deals damage; (3) Laat me chillen! — fix MP_LOSS_REDUCTION consumption from quest/card damage + fix lifecycle (stay on board until end of turn). Also fix stale "welloe pile" reference in Not Today! card text. | INT-01 through INT-05 | Interrupt modal fires when bot would eliminate or damage human Mosje; Not Today! / Emergency Healings / Laat me chillen! all trigger correctly; Laat me chillen! stays on field for its full turn; tests pass; 0 sim crashes |
| 34 | Account Starter-Deck Onboarding & Active Deck ✓ | New signed-in player with 0 decks hits a BLOCKING "choose your starter deck" modal (5 duo decks only) → deck saved, set active (profile.activeDeckId), and its exact card multiset granted to collection. Lobby: signed-in users get an active-deck panel + "Change deck" switcher modal; guests keep a dropdown listing only the 5 duo decks. Bot picks a true-random duo deck. Removes the stale DIGITAL_CONTROL auto-seed. 3 originals stay in STARTER_DECKS as bot/test fixtures (data unchanged). | ONBOARD-01 through ONBOARD-06 | DONE — 469 tests pass (+5 new), 7/7 Playwright specs green (onboarding modal + active-deck lobby + duo-only guest dropdown), 30-game bot-vs-bot sim clean. Blocking picker on first login; pick grants deck + exact-count cards + active deck; signed-in lobby shows active deck + switcher; guest dropdown = 5 duo only; bot uses duo decks; all 5 duo decks' card IDs validate |

---

## Phase Details

### Phase 1: Implement Mosje Abilities

**Goal:** Get all 4 Mosje abilities working (Physical Force: Alyssa + Jeffrey, Artistic Rhythm: DJ 80/20 + Jisca)

**Requirements:**

- IMPL-PF-M1: Alyssa the Bulldozer ability
- IMPL-PF-M2: Jeffrey the Strongman ability
- IMPL-AR-M1: DJ 80/20 ability
- IMPL-AR-M2: Jisca the Maestro ability

**Approach:**

- Read card-spec.md for each Mosje's ability description
- Implement ability function in `/src/cards/mosjes/[type]/[mosje-name].ts`
- Use existing effect primitives (gainMP, drawCards, applyBuff, etc.)
- Add unit tests for each ability
- Verify no existing tests break

**Success Criteria:**

1. All 4 abilities defined and exported
2. Each ability resolves without errors
3. Effect primitives called correctly
4. Unit tests pass

**Timeline:** ~2 hours

---

### Phase 2: Implement Piecies

**Goal:** Implement all 26 unique Piecies across both decks

**Requirements:**

- IMPL-PF-P1 through IMPL-PF-P12 (Physical Force Piecies)
- IMPL-AR-P1 through IMPL-AR-P13 (Artistic Rhythm Piecies)

**Approach:**

- Group Piecies by effect type (momentum-gaining, attack, utility, substance, etc.)
- Implement each Piecie in `/src/cards/piecies/[type]/[piecie-name].ts`
- Use existing effect primitives
- Add unit tests for each
- Verify registry properly exports all

**Success Criteria:**

1. All 26 Piecies defined and callable
2. Each effect resolves correctly
3. No card ID conflicts
4. Tests pass

**Timeline:** ~4 hours (bulk of work)

---

### Phase 3: Implement Snelle Piecies

**Goal:** Implement all 6 unique instant response cards

**Requirements:**

- IMPL-PF-S1 through IMPL-PF-S4 (Physical Force Snelle)
- IMPL-AR-S1 through IMPL-AR-S4 (Artistic Rhythm Snelle)

**Approach:**

- Implement in `/src/cards/snelle-piecies/[snelle-name].ts`
- Ensure instant timing (no async delays)
- Use existing effect primitives
- Add unit tests

**Success Criteria:**

1. All 6 Snelle Piecies defined
2. Instant execution (no timing delays)
3. Tests pass

**Timeline:** ~1.5 hours

---

### Phase 4: Implement Places

**Goal:** Implement all 5 unique Place cards

**Requirements:**

- IMPL-PF-PL1 through IMPL-PF-PL3 (Physical Force Places)
- IMPL-AR-PL1 through IMPL-AR-PL3 (Artistic Rhythm Places)

**Approach:**

- Implement in `/src/cards/places/[place-name].ts`
- Handle passive effects and turn-end triggers
- Add unit tests

**Success Criteria:**

1. All 5 Places defined
2. Passive effects trigger correctly
3. Tests pass

**Timeline:** ~1.5 hours

---

### Phase 5: Implement Quests

**Goal:** Implement all 14 unique Quest cards with roll mechanics and rewards

**Requirements:**

- IMPL-PF-Q1 through IMPL-PF-Q7 (Physical Force Quests)
- IMPL-AR-Q1 through IMPL-AR-Q5 (Artistic Rhythm Quests)

**Approach:**

- Implement in `/src/cards/quests/general/[quest-name].ts` or `/personal/` as needed
- Handle roll conditions (trait requirements, success thresholds)
- Calculate rewards based on success/failure
- Add unit tests for each quest's logic

**Success Criteria:**

1. All 14 Quests defined
2. Roll mechanics work correctly
3. Trait bonuses applied
4. Reward logic executes
5. Tests pass

**Timeline:** ~2.5 hours

---

### Phase 6: Integration & Launch

**Goal:** Wire everything together, run full tests, enable in lobby

**Requirements:**

- IMPL-TEST: Full test suite passes (536+ tests)
- IMPL-LOBBY: Both decks selectable in lobby
- IMPL-SIM: Simulation runs without crashes
- IMPL-REG: All cards properly registered

**Approach:**

- Add deck selector options to index.html (Physical Force, Artistic Rhythm)
- Run full test suite
- Run simulation (100 games each deck)
- Fix any remaining issues
- Create commit with integration

**Success Criteria:**

1. All tests pass
2. Both decks appear in lobby dropdown
3. Simulation completes without crashes
4. No regressions in existing functionality

**Timeline:** ~1.5 hours

---

### Phase 7: Leaderboard

**Goal:** Global player leaderboard showing ranked win/loss/streak stats, accessible from the lobby.

**Requirements:**

- LB-STATS: Track wins, losses, currentStreak, bestStreak per player in RTDB at users/{uid}/stats
- LB-PAGE: Leaderboard HTML page showing ranked table (rank, name, wins, losses, win rate %, current streak)
- LB-NAV: Nav button on index.html below Deck Builder / Store links
- LB-PROFILE: Store displayName in RTDB at users/{uid}/profile/displayName on login
- LB-DISCONNECT: Disconnect = loss for the leaving player via RTDB onDisconnect hook

**Plans:** 3 plans

Plans:

- [ ] 07-01-PLAN.md � Stats data layer: statsStore.js, leaderboardStore.js, matchRewards.js stats hook, accountSetup.js profile seeding, RTDB rules
- [ ] 07-02-PLAN.md � Leaderboard UI: leaderboard.html, leaderboard.css, leaderboard.js, index.html nav button
- [ ] 07-03-PLAN.md � Disconnect loss hook: registerDisconnectLoss + cancelDisconnectHooks in syncManager.js

**Success Criteria:**

1. Leaderboard page accessible from lobby nav
2. Stats update after every completed match (win/loss/streak)
3. Disconnect records a loss for the leaving player
4. Anonymous players excluded from leaderboard
5. No regressions in existing tests

---

### Phase 8: Complete Partial Cards

**Goal:** Every card marked `partial` or with deferred behaviour in `docs/card-reference.md` is fully working in the live browser game (`src/abilities/piecieEffects.js`, `src/abilities/snelleEffects.js`, `src/abilities/mosjeAbilities.js`, `src/data/quests.js`).

**Requirements:**

- CARD-COMP-MOSJE: All partial Mosje abilities implemented (Binti, Cless, Coert, Martin, Tuk, Ronald, Chris variants, etc.)
- CARD-COMP-SNELLE: All partial Snelle Piecies with deferred behaviours completed (blensen, counter-strikka, drain-reversal, frenssen, jammertje-gepakt, jantje-jantje, jensen, jeweetniet, perfect-dodge)
- CARD-COMP-PIECIE: All partial Piecies with simplified/deferred logic completed (zie-je-die-dingetjes, call-of-the-welloes, dingetje-toch, double-trigger)
- CARD-COMP-QUEST: All partial Quests audited � functional quests upgraded to `implemented`; OR-condition / interactive-pick quests documented with specific deferred reasons naming the blocking primitive (UI selection primitive does not exist yet � deferred to UI phase per Phase 5 decision)
- CARD-COMP-PLACE: place_synergy_chamber duration extension and ability-cost reduction

**Plans:** 6 plans

Plans:

- [ ] 08-01-PLAN.md � Mosje ability fixes: Tuk Architect deck reorder, Ronald Mastermind sort-to-top, Jeffrey quest-bonus fix, Ronald Chef/FPS West peek flags (src/abilities/mosjeAbilities.js)
- [ ] 08-02-PLAN.md � Snelle bug fixes: Jantje�3 const/let crash, Blensen free-cost flag (src/abilities/snelleEffects.js)
- [ ] 08-03-PLAN.md � Piecie stub completions: Zie Je Die Dingetjes two-call keep pattern, Dingetje Toch flag documentation (src/abilities/piecieEffects.js, src/engine/turnManager.js)
- [ ] 08-04-PLAN.md � Snelle flag enforcement in loseMP: drainReversal, negateNextAttack, negateNextPiecie, dierenasiel; Synergy Chamber JSDoc (src/engine/mpManager.js, src/abilities/placeEffects.js)
- [ ] 08-05-PLAN.md � Verification: npm test, simulation run, card-reference.md status updates (docs/card-reference.md)
- [ ] 08-06-PLAN.md � Quest audit: classify all partial quests as implemented or deferred-with-reason; add DEFERRED comments in quests.js (src/data/quests.js, docs/card-reference.md)

**Success Criteria:**

1. No card function in any ability file returns early with a "pending UI" or "deferred" stub comment
2. All cards in card-reference.md with status `partial` are updated to `implemented` or `advanced`
3. Existing 588+ tests still pass
4. Simulation runs without new crashes

---

### Phase 9: UI & Engine Bug Fixes

**Goal:** Fix 5 playtesting bugs found in the live browser game: quest roll threshold display, Dubbele Dosis Piecie card lifecycle, Senor West MP floor + level-degrade fallback, Lucky Coin activation guard, DJ Lucky Mixer turn modifier redesign.

**Requirements:**

- BUG-01: Quest roll threshold displays wrong tier � Strategy Puzzle shows 3+ instead of 2+ when player has Mental ??? (stat level 3)
- BUG-02: Dubbele Dosis Piecie discards immediately after activation instead of persisting until end of turn
- BUG-03: Senor West wrong-guess penalty drives MP to -10 when player is at 0 MP (floor not respected); should degrade level -1 or block activation if already at minimum level
- BUG-04: Lucky Coin coin flip resolves before checking Piecie slot availability � player can flip risk-free with full slots; slot check must run first and block activation if no slots free
- BUG-05: DJ Lucky Mixer reroll effect does nothing on Quest dice rolls; redesign to a +2 turn-scoped Quest dice modifier using same end-of-turn lifecycle as BUG-02 fix

**Plans:** 5/5 complete - 2026-05-25

Plans:

- [x] 09-01-PLAN.md -- BUG-03: Senor West MP floor fix + activation guard
- [x] 09-02-PLAN.md -- BUG-04: Lucky Coin pre-flip slot guard
- [x] 09-03-PLAN.md -- BUG-02 + BUG-05: Dubbele Dosis lifecycle + DJ Lucky Mixer quest modifier
- [x] 09-04-PLAN.md -- BUG-01: Quest threshold verification
- [x] 09-05-PLAN.md -- Verification: full test suite, simulation, card-reference.md updates

**Success Criteria:**

1. Quest roll modal shows the correct threshold tier for the player's stat level
2. Dubbele Dosis Piecie stays in play until end of turn, then moves to discard
3. Senor West cannot drive MP below 0; wrong-guess at 0 MP degrades level instead (or blocks if already min level)
4. Lucky Coin activation is blocked when all Piecie slots are full; flip never triggers
5. DJ Lucky Mixer adds +2 to all Quest dice results for the duration of the current turn
6. All existing tests still pass; no regressions

---

### Phase 10: Deck Balance

**Goal:** Fix game stalling � insufficient MP generation across all 3 starter decks causes games to end in deck-out or stalemate before anyone reaches Level 3. Fix by reworking underused cards, adjusting deck compositions, and/or tweaking rules. Prefer reworking existing cards over adding new ones.

**Requirements:**

- BAL-01: Digital Control stalling � too many draw-only cards, not enough reliable MP gain; Coert's draw ability bleeds MP
- BAL-02: Physical Force � adequate direct MP but lacks fallback when quests fail; emergency_healings only delays stalls
- BAL-03: Artistic Rhythm � post-bug-fix state unknown; verify balance after Phase 8 fixes
- BAL-04: Quest cost vs reward economy � quests require MP upfront; if failing quests, net negative
- BAL-05: Deck-out vulnerability � 15-17 card decks run dry before game ends

**Success Criteria:**

1. Digital Control can reliably reach Level 3 without deck-out
2. All 3 decks have at least 2 clear paths to MP generation per game
3. Games end with a winner (Level 3) rather than stalemate/deck-out
4. Quest economy feels fair � attempting quests is never a pure drain
5. Changes are backwards-compatible with existing card implementations

**Plans:** 5 plans

Plans:

- [x] 10-01-PLAN.md � Prerequisite: add subtype to Mosje slots (turnManager.js) + test scaffolds
- [x] 10-02-PLAN.md � Quest economy: all successMP +20, failMP capped at -20 (quests.js)
- [x] 10-03-PLAN.md � Equipment effect scaling + Tikker bug fix (piecieEffects.js)
- [x] 10-04-PLAN.md � Deck-out engine rule: reshuffle + skipNextTurn (turnManager.js)
- [x] 10-05-PLAN.md � Deck compositions + docs + full verification

---

### Phase 11: Bot Opponent

**Goal:** Add a basic AI opponent so players can practice or play offline without needing a second human. The bot uses simple heuristics (no ML, no tree search) and drives the same engine action functions a human player calls.

**Requirements:**

- BOT-01: Bot decision loop � on bot's turn, pick and execute actions using heuristics (play Piecies, activate Places, attempt Quests, use Mosje ability)
- BOT-02: Offline room mode � "Play Offline" checkbox on the lobby form bypasses Firebase room creation and starts a local-only game immediately
- BOT-03: Bot identity � bot gets a name, a starter deck selection, and a player slot (player_2) in the engine state
- BOT-04: Bot turn driver � after the human ends their turn, automatically drive the bot's turn without any UI input (with a short delay so moves are readable)
- BOT-05: Full game loop � offline game runs through win conditions (Level 3 / knockout) and shows the result screen

**Success Criteria:**

1. "Play Offline" checkbox appears in the lobby and starts a game without Firebase
2. Bot takes valid turns (no engine errors, no infinite loops)
3. Bot plays at least one Piecie, attempts at least one Quest, and uses its Mosje ability over the course of a game
4. Game ends with a proper win/loss screen
5. Existing online multiplayer is completely unaffected

**Plans:** 5 plans

Plans:

- [x] 11-01-PLAN.md -- botDriver.js: pure driveBotTurn function + unit tests
- [x] 11-02-PLAN.md -- Offline lobby: Play Offline vs Bot checkbox + session storage
- [x] 11-03-PLAN.md -- Offline game init: detect ?offline=true, skip Firebase, start game immediately
- [x] 11-04-PLAN.md -- Bot turn driver: wire driveBotTurn into End Turn handler with 600ms delay
- [x] 11-05-PLAN.md -- Win condition + result screen: offline FINISHED detection + smoke tests

---

### Phase 12: Implement Unfinished Mechanics & Stubs

**Goal:** Eliminate all silent no-ops in the engine � status effects that are pushed but never read, stub functions that return early, snelle flags set but never consumed, and partial card mechanics deferred to UI. Every card that claims to protect, halve, or modify MP must actually do so.

**Requirements:**

- STUB-01: MP_LOSS_HALVED � wire into loseMP() in mpManager.js (5 cards: Bowie & Stormey, Tony, Gekke Vogels, KatjeGang, ViannaPoes)
- STUB-02: MP_LOSS_REDUCTION � wire into loseMP() (3 consumers: Laat me chillen, FF Haaltje Nemen, The Protector snelle flag)
- STUB-03: WELLOE_SHIELD � implement no-knockout protection check in victoryChecker.js (1 card: Mosje Shield)
- STUB-04: negateNextSearch � wire into deck draw logic in turnManager.js (1 card: Jammertje Gepakt)
- STUB-05: doubleNextPiecie � implement double-activation executor logic (1 card: Double Trigger)
- STUB-06: FF Haaltje Nemen undefined variable � fix console.log referencing undefined `reduction`
- STUB-07: Dingetje Toch � wire _dingetjeTochActive flag consumption in piecie requirement checker
- STUB-08: SNOEIERTJE_COST � cleanup: push is never consumed (questBonusMP handles the real logic); remove the dead push or document clearly
- STUB-09: Dierenasiel cost-waiver � move 0-MP PET ability cost-waiver from UI-only to engine guard
- STUB-10: Synergy Chamber cost/duration reduction � integrate into ability activation caller
- STUB-11: Bagga of Greed discard-one-of-two � wire the `_baggaDiscard = true` flag into UI selection handler (draw 2, discard 1 is currently only flagged, not enforced)
- STUB-12: Emergency Swap � implement ability-copy selection or document as deferred with explicit reason
- STUB-13: Huisbaas � implement Place search from deck or document as deferred with explicit reason
- STUB-14: Welloe Force redirect � implement damage redirect or document as deferred with explicit reason
- STUB-15: MP Adjuster hardcoded 50 � wire UI exact-value selection or document as deferred
- STUB-16: FPS West + Ronald Chef hand reveal � wire opponentHandPeeked flag to actual UI hand reveal

**Success Criteria:**

1. Every status effect type that is pushed to statusEffects is either checked in loseMP/turnManager/victoryChecker OR explicitly documented as deferred with a named blocking primitive
2. No function in any ability file returns early with a silent no-op where real behaviour was intended � all are either implemented or tagged `// DEFERRED: <reason>`
3. All snelle flags that are set have corresponding read-points in the engine
4. 664+ tests pass, 0 simulation crashes
5. card-reference.md updated: all items that are now implemented changed to `implemented`; all remaining deferred items given a specific reason naming the missing primitive

**Plans:** 5 plans

Plans:

- [x] 12-01-PLAN.md � Engine wiring: MP_LOSS_HALVED, MP_LOSS_REDUCTION, WELLOE_SHIELD checks wired into loseMP() and markMosjeDefeated(); fix FF Haaltje Nemen ReferenceError; restore push site values
- [x] 12-02-PLAN.md � Flag wiring: negateNextSearch in phaseDrawCard, STUB-05 verification, dingetjeToch documentation, SNOEIERTJE_COST dead push removal
- [x] 12-03-PLAN.md � Place mechanics: Dierenasiel 0-MP guard and Synergy Chamber cost reduction in useMosjeAbility
- [x] 12-04-PLAN.md � UI-gated interactions: Bagga of Greed discard picker, Welloe Force redirect target, MP Adjuster value picker (via existing modal functions)
- [x] 12-05-PLAN.md � Deferred docs: Emergency Swap and Huisbaas DEFERRED comments, FPS West/Ronald Chef flag comments, card-reference.md full update

---

### Phase 13: Action Animation Feedback

**Goal:** Add visual animation feedback to game actions so players can clearly see what happened � MP gains, MP losses, attacks, quest results � without reading the log.

**Status:** COMPLETE (implemented by gvandyck, 2026-05-31)

**Plans:** 1 plan
Plans:

- [x] 13-01-PLAN.md � Action animation system: actionAnimations.js module, boardRenderer wiring, CSS animations for MP gain/loss/attack/quest events

---

### Phase 14: Physical Equipment Cards & Boxing Ring

**Goal:** Add a Physical equipment Piecie suite (mirroring the Digital Keyboard/Mouse/Controller set), a new Boxing Ring place, and update The Gym to give CLESS-tagged Mosjes a bonus � giving Fighting/Physical decks a proper item identity and making Gandoe + Cless cards meaningfully stronger in themed setups.

**Requirements:**

- PHYS-01: Dumbbells (?, PHYSICAL-EQUIPMENT) � Physical Mosje on field: +20 MP; Physical ???: also draw 1 card
- PHYS-02: Boxing Gloves (??, PHYSICAL-EQUIPMENT) � Physical ??+ Mosje: +25 MP; GANDOE tag: +40 MP + apply MP_LOSS_HALVED 1 turn
- PHYS-03: Skipping Rope (?, PHYSICAL-EQUIPMENT) � Physical Mosje: +1 next Quest roll + draw 1 card; no Physical Mosje: draw 1 only
- PHYS-04: Protein Shake (??, PHYSICAL-EQUIPMENT + FOOD) � +25 MP to active Physical Mosje; +35 MP if Boxing Ring is active place
- PHYS-05: Boxing Ring (???, Place) � ON_QUEST: Physical Mosjes +15 MP any outcome; GANDOE tag: +25 MP instead; END_PHASE: FIGHTING type +10 MP, non-FIGHTING -5 MP
- PHYS-06: Gym update � Add CLESS-tag bonus: +20 MP at END_PHASE when any CLESS Mosje is on field (regardless of physical trait level)

**Success Criteria:**

1. All 4 PHYSICAL-EQUIPMENT Piecies have card definitions, effect functions, and tests
2. Boxing Ring place has definition, effect function triggered at ON_QUEST and END_PHASE, and tests
3. The Gym updated: CLESS-tagged Mosjes gain +20 MP at END_PHASE
4. Boxing Gloves correctly applies MP_LOSS_HALVED for GANDOE-tagged Mosjes
5. Protein Shake checks activePlace === 'place_boxing_ring' for the bonus tier
6. All existing tests still pass; new cards have at least 2 tests each
7. card-reference.md updated for all new and modified cards

**Plans:** 3 plans

Plans:

- [x] 14-01-PLAN.md � Physical Equipment Piecies: Dumbbells, Boxing Gloves, Skipping Rope (data + effects + tests)
- [x] 14-02-PLAN.md � Protein Shake + Boxing Ring place (data + effects + tests)
- [x] 14-03-PLAN.md � Gym patch (CLESS bonus) + card-reference.md update + simulation check

---

### Phase 15: Starter Deck Reworks

**Goal:** Redesign all three starter decks around real-life relationships and thematic identities. Add 4 new IRL-themed cards (Toennoe place, Tesla place, Kickboxing Bootcamp quest, Tijd voor Winston Jaaa quest) with dedicated engine wiring. Every card in every deck earns its slot.

**Final deck compositions:**

Physical Force � Gandoe Destroyer + Michelle Iron Tuk (couple IRL, boxing theme):
Piecies: Boxing Gloves, Bowie & Stormey, Eendjes Voeren, Laat me Chillen, Kannetje Melk, Protein Shake, Affoe �2, Dubbele Dosis, Tikker
Snelle: Not Today!, Emergency Healings, Jensen!, Lucky Coin
Places: Boxing Ring, Toennoe (NEW)
Quest: Kickboxing Bootcamp (NEW personal quest)

Digital Control � Coert Tech + Binti Sharp Tongue (couple IRL, food-double synergy + Tesla loop):
Piecies: Kannetje Melk �3, Varkenspootjes, Pot of Weed, Dubbele Dosis �2, Bong Hit Demolition, Redbull, Keyboard, Controller
Snelle: Jensen! �2, Lucky Coin, Counter Strikka
Places: Tesla (NEW), Bank Chilling
Quest: Tijd voor Winston Jaaa (NEW personal quest)

Artistic Rhythm � Youri Speedrunner + Chris DDR (gaming + dancing, wired synergy):
Piecies: Kannetje Melk �2, Affoe �2, Pot of Weed, Dubbele Dosis �2, Controller, Synergy Field, Grammetje Pieter
Snelle: Lucky Coin �2, Jensen!, Ff Haaltje Nemen
Places: Quest Haven, Bank Chilling
Quest: quest_improvise

**New cards (4):**

- DECK-NEW-01: place_toennoe � END_PHASE: GANDOE Mosje +20 MP, MICHELLE/TUK Mosje +15 MP, both active: +10 bonus each. New effect function in placeEffects.js.
- DECK-NEW-02: quest_personal_kickboxing_bootcamp � requiredMosjeId: mosje_michelle. Physical roll 4+ alone, 2+ with Gandoe on field. If Gandoe active: questLogic adds +2 diceBonus. Success: +80 MP. Fail: -20 MP.
- DECK-NEW-03: place_tesla � Requires Coert active to play (activation guard in main.js). TURN_START: COERT +20 MP, BINTI +20 MP, both active: +10 each. Coert defeated: Tesla destroyed ? sent to player discard (hook in victoryChecker.js).
- DECK-NEW-04: quest_personal_winston_tijd � requiredMosjeId: mosje_binti. Requires place_tesla active. Tesla returns to player hand. Auto-succeed: +100 MP. Recover piecie_varkenspootjes from player discard if present. Logic in questLogic.js.

**Requirements:**

- DECK-01: Physical Force mosjes ? mosje_gandoe_destroyer + mosje_michelle
- DECK-02: Physical Force piecies � full list as above (Boxing Gloves, Bowie & Stormey, etc.)
- DECK-03: Physical Force places ? Boxing Ring + Toennoe (NEW)
- DECK-04: Physical Force quest ? quest_personal_kickboxing_bootcamp (NEW)
- DECK-05: Digital Control mosjes ? mosje_coert_tech + mosje_binti
- DECK-06: Digital Control piecies � full list as above (Kannetje Melk �3, Varkenspootjes, etc.)
- DECK-07: Digital Control places ? Tesla (NEW) + Bank Chilling
- DECK-08: Digital Control quest ? quest_personal_winston_tijd (NEW)
- DECK-09: Artistic Rhythm mosjes ? mosje_youri + mosje_chris_ddr
- DECK-10: Artistic Rhythm piecies � full list as above (Controller replaces F1 Telemetry)
- DECK-11: Artistic Rhythm quest ? quest_improvise (replacing quest_personal_lucky_crescendo)
- DECK-12: Engine � Tesla activation guard in main.js (Coert required to play card)
- DECK-13: Engine � victoryChecker.js: Coert defeated ? Tesla destroyed, sent to discard
- DECK-14: Engine � questLogic.js: Kickboxing Bootcamp +2 diceBonus when Gandoe active
- DECK-15: Engine � questLogic.js: Winston quest auto-succeed, Tesla to hand, recover Varkenspootjes
- DECK-16: placeEffects.js: effect_toennoe (GANDOE/MICHELLE/TUK tag checks)
- DECK-17: placeEffects.js: effect_tesla (COERT/BINTI tag checks, Coert guard)
- DECK-18: mosjes.js: mosje_dj_8020.synergyWith ? add mosje_chris_ddr; mosje_youri.synergyWith ? add mosje_chris_ddr; mosje_gandoe_destroyer.synergyWith ? add mosje_michelle; mosje_michelle.synergyWith ? add mosje_gandoe_destroyer
- DECK-19: quests.js: fix isBoosterOnly: false on all personal quests in starter decks
- DECK-20: simulation/starter-decks.ts: align all three simulation decks with final compositions

**Success Criteria:**

1. All three starterDecks.js deck objects match the final compositions exactly
2. place_toennoe and place_tesla exist in places.js with correct fields; effects implemented in placeEffects.js
3. quest_personal_kickboxing_bootcamp and quest_personal_winston_tijd exist in quests.js; engine logic in questLogic.js
4. Tesla activation blocked in main.js when Coert not on field
5. Tesla destroyed and sent to discard when Coert is defeated (victoryChecker.js)
6. Kickboxing Bootcamp gives +2 diceBonus when Gandoe is on field
7. Winston quest auto-succeeds with Tesla active; Tesla returns to hand; Varkenspootjes recovered from discard
8. All Mosje pairs in starter decks have mutual synergyWith entries
9. All existing 721 tests still pass; new cards have tests

**Plans:** 3 plans

Plans:

- [ ] 15-01-PLAN.md � Physical Force rework: Gandoe+Michelle pair, deck composition, Toennoe place, Kickboxing quest + questLogic
- [ ] 15-02-PLAN.md � Digital Control rework: Coert+Binti pair, deck composition, Tesla place + engine hooks, Winston quest + questLogic
- [ ] 15-03-PLAN.md � Artistic Rhythm rework: Youri+Chris DDR pair, deck composition, synergyWith updates, isBoosterOnly fixes, simulation alignment, docs

---

---

### Phase 22: Call of the Welloes

**Goal:** Implement the full Call of the Welloes Piecie effect � summon a Mosje from the owner�s Welloe pile into a free active slot at restored MP/Level; the Piecie is the anchor, and when it leaves play the summoned Mosje returns to the Welloe pile. Two new tracking fields only (`piecieSlots[i].linkedMosjeCardId`, `activeSlots[i].summonedByPiecie`).

**Requirements:**

- CALLW-01: effect_call_of_welloes � silent cancel guards + welloe-pick pending flag
- CALLW-02: returnMosjeToWelloe engine helper � push to welloe[] + null slot, no defeat side-effects
- CALLW-03: End-of-turn sweep � return summoned Mosjes whose anchor Piecie has left play
- CALLW-04: confirmCallOfWelloes summon executor + main.js showOptionSelect UI flow

**Plans:** 3 plans

Plans:

- [x] 22-01-PLAN.md � Engine return path: returnMosjeToWelloe helper + endTurn sweep hook (TDD)
- [x] 22-02-PLAN.md � Summon path: effect_call_of_welloes + confirmCallOfWelloes + description fix (TDD)
- [x] 22-03-PLAN.md � UI wiring: main.js _callOfWelloesPending modal branch + card-reference.md (human-verify)
- [x] 22-04-PLAN.md � Gap closure: mechanic revision (Level 1/50 MP, defeat-on-sweep, persistence guard) (TDD)
- [x] 22-05-PLAN.md � Gap closure: bidirectional destroy � Piecie discarded immediately when linked Mosje defeated (TDD)

**Success Criteria:**

1. effect_call_of_welloes functional; summon + return lifecycle correct
2. Summoned Mosje restores welloe-recorded MP/Level (not Level 1 / 0 MP)
3. Empty Welloe pile or no free slot ? effect silently cancelled (no UI, no error)
4. All tests pass; 0 simulation crashes

---

### Phase 23: Graveyard System

**Goal:** Normalize the graveyard (discard pile) into a clean, modular system ready for graveyard-themed card mechanics. Fix silent-removal bugs in Klaar met Jou and Those Eyelashes. Standardize all entries as typed objects. Rename "discard pile" ? "Graveyard" in all UI labels and card descriptions.

**Requirements:**

- GRAV-01: Fix Klaar met Jou � discarded hand card must go to opponent's graveyard
- GRAV-02: Fix Those Eyelashes � discarded hand cards must go to owner's graveyard
- GRAV-03: Normalize graveyard entry format � all entries as `{ cardId, name, type, ...meta }` objects (no bare strings)
- GRAV-04: Rename `player.discard` ? `player.graveyard` across engine, UI, and tests
- GRAV-05: Rename "Graveyard" in all UI labels, card descriptions, and docs (discard pile ? Graveyard)
- GRAV-06: Graveyard viewer shows card names, types, and counts clearly; ready for future filtering

**Plans:** 2 plans

Plans:

- [x] 23-01-PLAN.md — graveyardUtils.js + player.discard rename + Klaar met Jou + Those Eyelashes fixes (TDD) — COMPLETE: 912 tests pass
- [x] 23-02-PLAN.md — UI rename (Graveyard label + modal) + card descriptions + docs — COMPLETE: 912 tests pass

**Success Criteria:**

1. No card removal bypasses the graveyard � every destroyed/discarded card is visible
2. All graveyard entries are typed objects with at minimum `{ cardId, name, type }`
3. UI label reads "Graveyard" everywhere; card descriptions updated
4. All existing tests pass; 0 regressions

---

### Phase 25: UI Polish & Feel

**Goal:** Make the game look and feel polished through three independent UI improvements that add no engine complexity.

**Requirement IDs:** UIPOL-01, UIPOL-02, UIPOL-03

- UIPOL-01: Quest result animations — green flash + MP float on success; red shake on fail; celebratory level-up event distinct from normal MP gain
- UIPOL-02: Deck archetype identities — each starter deck gets a one-line identity shown on deck select screen (e.g. "High risk, high reward questing")
- UIPOL-03: End-game stats screen — after game ends, render: quests attempted, quests succeeded, peak MP reached, biggest single MP gain, Mosjes lost

**Plans:** 3 plans\n\nPlans:\n- [ ] 25-01-PLAN.md � Quest result animations (CSS + boardRenderer + actionAnimations wiring)\n- [ ] 25-02-PLAN.md � Deck archetype identities (tagline field + lobby tagline div + change listener)\n- [ ] 25-03-PLAN.md � End-game stats screen (gameStats accumulator + rewardOverlay extension)

**Success Criteria:**

1. Quest success shows a green animated flash + floating MP number
2. Quest fail shows a red shake animation
3. Level-up has a visually distinct celebratory moment
4. Deck select screen shows a one-line archetype identity per deck
5. End-game stats screen appears after win/loss with all 5 stat categories
6. All 920+ tests pass; 0 sim crashes; node --check clean

---

### Phase 24: Interrupt Modal System

**Goal:** Add a "Damage Interrupt" modal so the human player can react when the bot would damage or eliminate their Mosje. Three cards hook in: Not Today! (negateNextElimination reactive use), Emergency Healings (proactive interrupt heal), and Laat me chillen! (lifecycle fix + MP_LOSS_REDUCTION coverage). Also fix stale "Welloe pile" text in Not Today! description.

**Requirements:**

- INT-01: Interrupt modal fires before bot steps that eliminate or deal >= 30 MP damage to human Mosje
- INT-02: After human plays a Snelle Piecie in the interrupt window, bot steps are re-computed from modified state
- INT-03: Laat me chillen! stays on field (persistUntilEndOfTurn: true) until end of turn
- INT-04: Not Today! description text fixed: "Welloe pile" -> "graveyard"
- INT-05: effect_snelle_emergency_healings heals unconditionally (remove mp <= 0 guard)

**Plans:** 2 plans

Plans:

- [ ] 24-01-PLAN.md -- Data fixes: persistUntilEndOfTurn, Not Today! text, Emergency Healings guard (TDD)
- [ ] 24-02-PLAN.md -- Interrupt modal system: async playBotSteps, humanTakesDamageOrElimination, showDamageInterruptModal (human-verify)

**Success Criteria:**

1. Interrupt modal fires when bot would eliminate or deal >= 30 MP damage to human Mosje (offline mode)
2. Not Today! and Emergency Healings are offered as options in the interrupt modal
3. Playing Not Today! during interrupt prevents Mosje elimination
4. Laat me chillen! stays on field until end of turn after activation
5. All 912+ tests pass; 0 simulation crashes

---

## Build Order Rationale

1. **Mosje abilities first** � Foundation for deck synergies and playstyles
2. **Piecies second** � Most of a deck, bulk of effects
3. **Snelle Piecies third** � Instant responses, fewer interdependencies
4. **Places fourth** � Environmental effects, moderate complexity
5. **Quests fifth** � Most complex (roll mechanics), depends on other systems
6. **Integration last** � After all cards work individually

---

## Code Organization

**One file per card, pure functions:**

```
src/cards/mosjes/fighting/alyssa-the-bulldozer.ts
src/cards/piecies/attack/te-hard-gaan.ts
src/cards/snelle-piecies/snelle-jensen.ts
src/cards/places/place-the-gym.ts
src/cards/quests/general/quest-endurance-test.ts
```

**Each file exports:**

- Card definition (metadata)
- Ability/effect function (pure, no mutations)
- Tests in `[card].test.ts`

---

*Last updated: 2026-06-06*

---

### Phase 27: Youri Ability + Chris Synergy Fix

**Goal:** Fix Youri Speed Activate to match its card description (20 MP cost → activate a face-down piecie on field → draw 1 card, max 3 uses per game), and implement the Chris+Youri passive synergy (both on field = piecies played from hand go directly to active state, no waiting turn).

**Requirements:** YCS-01, YCS-02, YCS-03

**Plans:** 3 plans\n\nPlans:\n- [ ] 27-01-PLAN.md � Fix ability_youri_speed_activate engine logic + youriAbilityUses counter\n- [ ] 27-02-PLAN.md � Wire Youri ability UI in main.js: slot selector modal + activatePiecie + card draw\n- [ ] 27-03-PLAN.md � Chris+Youri passive synergy in playPiecie + test suite

**Success Criteria:**

1. Youri ability costs 20 MP, activates a face-down piecie on field, then draws 1 card
2. Youri ability is blocked if player has < 20 MP or no face-down piecies on field
3. Youri ability use-count is tracked and capped at 3 per game
4. When both Chris and Youri are on the field, playing any piecie from hand skips the face-down waiting turn and activates immediately
5. node --check clean, npm test passes

---

### Phase 26: Debug Logging System

**Goal:** Pure observability layer — every MP change shows its source, every level-up shows before/after, every quest roll shows threshold vs result. No engine changes.

**Requirements:** DBLOG-01, DBLOG-02, DBLOG-03

**Plans:** 3 plans

Plans:

- [ ] 26-01-PLAN.md — MP source logging: add source-attributed log.add calls at quest cost and resolution sites in main.js
- [ ] 26-02-PLAN.md — Level-up log type: patch logStateOutcome to emit 'level' type for level-change lines
- [ ] 26-03-PLAN.md — Quest roll logging: extend showDiceRoll callback to pass roll+threshold, wire log entries at both call sites

**Success Criteria:**

1. MP changes show source in log panel (quest name, ability name)
2. Level-ups display with ⬆️ icon and before/after level numbers
3. Quest rolls display "rolled N, needed M+ → Success/Failed"
4. node --check clean, npm test passes

---

### Phase 28: Visual UI Tests

**Goal:** 10 Playwright tests covering the most historically buggy and mechanically complex areas of the game. Every test asserts MP before, during, and after an effect/ability/quest resolves, making regressions immediately visible in a real browser.

**Requirements:**

- VIS-01: Dubbele Dosis stays on field until end of turn, then moves to graveyard (+20 MP during, retained after)
- VIS-02: Leipe Swap reverts MP at end of turn (own + opponent MP swap back; banked levels stick)
- VIS-03: Quest success grants correct MP; log shows "rolled N, needed M+"
- VIS-04: Quest fail MP never goes below 0 (floor enforced by loseMP)
- VIS-05: Youri ability — single face-down piecie auto-activates, no modal, Youri MP -20, hand +1
- VIS-06: Youri ability — 3-use cap blocks 4th use, no MP deducted on blocked attempt
- VIS-07: Not Today! interrupt modal fires when bot would eliminate human Mosje; Mosje survives at 5 MP
- VIS-08: Laat me chillen! stays on field for full turn; MP_LOSS_REDUCTION active during bot turn
- VIS-09: Quest 2/2 cap — third general quest attempt blocked, MP unchanged
- VIS-10: Helpers extracted — smoke.spec.js imports from helpers.js, all 6 smoke tests still pass

**Plans:** 1 plan

Plans:

- [ ] 28-01-PLAN.md — All 10 tests + helpers extraction

**Success Criteria:**

1. `tests/ui/helpers.js` contains all shared test utilities
2. `tests/ui/mechanics.spec.js` contains 9 named tests (VIS-01 through VIS-09)
3. Every test asserts MP before, during, and after the effect resolves
4. Every test has at least one log assertion confirming the action appeared in-game
5. `npm run test:ui:headed` passes all 15 tests (6 smoke + 9 mechanics)
6. `npm test` still passes (no unit test regressions)

---

### Phase 30: Defeat at 0 MP

**Goal:** Implement the canonical ruling (phase0-rulings.md:118) that a Mosje dies when a damaging effect reduces its MP below 0 at Level 0. Currently the engine floors MP at 0 and Mosjes are effectively immortal. A Mosje never holds negative MP: Level>0 regresses a level (overflow carry), Level 0 is killed → discard/Welloe. Summoned-at-0 Mosjes and MP-cost payments are never lethal.

**Requirements:**

- DZ-01: loseMP + all 3 applyDamage copies flag `_pendingDefeat` on Lv0-below-0
- DZ-02: `applyPendingDefeats` sweep in checkVictory routes flagged Mosjes via markMosjeDefeated
- DZ-03: Summoned/placed-at-0 Mosjes survive (no reduction path = no flag)
- DZ-04: MP-cost payments stay gated/non-lethal
- DZ-05: ~30 tests migrated; Ronald Kip stacking test re-run
- DZ-06: TS declarative engine reconciled (in_welloe semantics match)
- DZ-07: Simulation crash-free + bot-vs-bot KNOCKOUT re-baseline

**Plans:** 1 plan

Plans:

- [ ] 30-01-PLAN.md — Defeat-at-0 sweep + 4 reduction-site flags + test migration + sim

**Success Criteria:**

1. Lv0 Mosje reduced below 0 by any damaging effect → graveyard/Welloe via markMosjeDefeated; KNOCKOUT fires if last Mosje
2. No Mosje ever holds negative MP; Lv>0 regression unchanged
3. Mosjes summoned/placed at 0 MP are not killed on placement
4. MP-cost payments never kill the paying Mosje
5. npm test green (incl. Ronald Kip); typecheck:source green
6. Simulation crash-free, timeout <25%; bot-vs-bot 30 games pass, no negative-MP anomalies

---

### Phase 31: MP 0–100 Cap Invariant

**Goal:** Enforce that a Mosje's MP is always 0–100 (never exceeds 100). Only Quests permanently level up; piecies/places/abilities/snelles cap at 100 (some abilities/piecies may temporarily level — out of scope). Lower bound (defeat below 0) already done in Phase 30; this is the upper bound + quest-only-leveling.

**Requirements:**

- MPCAP-01: clampMosjeMp sweep in checkVictory caps every active Mosje at 100
- MPCAP-02: applyMPGain caps at source (Math.min(100, ...))
- MPCAP-03: audit gainMP callers — only Quests level; non-quest callers cap
- MPCAP-04: flip card-chains "piecie MP gain caps at 100" expected-failure to passing; add mp-cap unit tests
- MPCAP-05: Ronald Kip stacking test + full sim + bot-vs-bot (no MP > 100)

**Plans:** 1 plan

Plans:

- [ ] 31-01-PLAN.md — central clamp sweep + source cap + leveling audit + tests + sim

**Success Criteria:**

1. No Mosje ever holds MP > 100 (or < 0) after any action
2. Only Quests permanently level up; non-quest gains cap at 100
3. Quest rewards still level correctly (≥100 → Level+1, MP resets)
4. card-chains cap test passes; mp-cap unit tests pass
5. npm test + test:cards green; Ronald Kip green
6. Simulation crash-free; bot-vs-bot shows no MP > 100

---

### Phase 32: On-field Mosje Info + Quest Dice Modal Redesign

**Goal:** Surface the meta info players need at a glance on their own on-field Mosjes (Level, traits, ability, active-only synergy) and fully redesign the Quest dice-roll/result modal for better UX. Pure UI/UX — no engine, MP, or quest-logic changes.

**Requirements:**

- ONFIELD-01: Own on-field Mosje cards show a compact info layer directly on the board card — Level badge, trait star-pips, and a short ability snippet — with full detail still available on click (detail modal).
- ONFIELD-02: Synergy is displayed on a Mosje only when the synergy is currently ACTIVE (partner on field); hidden otherwise.
- ONFIELD-03: Remove the useless "Active on field" description text from on-field Mosje cards (main.js toMosjeCards).
- ONFIELD-04: Opponent on-field Mosjes stay minimal (no enriched layer); still clickable for the detail modal.
- ONFIELD-05: Add Level to the click detail modal (showCardPreview) for Mosjes.
- DICE-01: Full visual redesign of showDiceRoll — animated die face, staged requirement→rolling→result flow, themed colors, prominent success/fail reveal with MP delta. Preserve all logic: diceBonus, forceReroll (Je Weet Niet), skiffaRerolls, window.__forceDiceRoll test override, onResolved contract.

**Plans:** 2 plans

Plans:

- [ ] 32-01-PLAN.md — on-field own-Mosje meta layer (Level/traits/ability/active-only synergy) + remove "Active on field" + detail-modal Level chip
- [ ] 32-02-PLAN.md — full Quest dice-modal redesign (animated pip die, staged flow, themed success/fail + MP delta)

**Success Criteria:**

1. Own on-field Mosjes show Level + trait pips + ability snippet on the card; opponent Mosjes unchanged
2. Synergy shows only when active; never shown inactive
3. "Active on field" text no longer appears anywhere on-field
4. Detail modal shows Level for Mosjes
5. Dice modal redesigned; all existing reroll/bonus/test-override behavior preserved
6. node --check clean on touched UI files; npm test + test:cards green; quest dice visual tests pass (no regressions)

**Win-clarity UX (added on this branch, 2026-06-20 — beyond the original UI-only scope; commit a3fe3b3):**

- WIN-01: Reaching Level 3 declares the win instantly (resolveQuest → checkVictory); checkLevelUp caps level at 3 so Mosjes never overshoot to Level 4. *(Engine change — the one exception to "UI-only".)*
- WIN-02: Plain-language win/defeat reason (describeWin) replaces the raw enum in the battle log and reward overlay; `data-win-reason` attribute for tooling.
- WIN-03: The win/defeat modal embeds the colour-coded battle log + a Copy Log button so the match can be reviewed before leaving.
- WIN-04: 13 inline raw-enum "Match Finished" popups deduped into one idempotent handleGameOver.
- WIN-05: "How to Win" top-bar panel listing the 4 win conditions.
- WIN-06: Dice-roll modal shows the attempting Mosje's stats (level/MP/trait stars, rolled trait highlighted).
- Repro/guard tests: tests/engine/instant-win-level3.test.ts; full-game LEVEL_3 spec rewritten as a real instant-win + battle-log guard.

### Phase 35: Places Text-vs-Engine Reconciliation (Round 1) — COMPLETE

**Goal:** Reconcile all 21 Place cards so each card's text matches engine behavior. Round 1 of the full-game ability-text audit (Places first). Audit complete: 9 clean, 12 flagged and ruled interactively with Gandoe (5 bug fixes + 7 design reworks). This phase implements the 12 rulings, one card at a time (TDD), MP-touching cards re-run Ronald Kip + sim. **Post-research scope amendment (2026-07-14):** Drain Zone and The Void are not ready for gameplay this round — both are hidden from all player-facing pools instead of having their new mechanics implemented; see `35-CONTEXT.md` Plan-Phase Scope Amendments.

**Requirements:**

- PLACE-01 (Bank Chilling): loop all active slots — every Social ★★+ Mosje +15 at turn start (was first-slot only); also fix the `trigger: "TURN_START"` → `"START_PHASE"` dispatch bug (card never fired at all in live play — found in research).
- PLACE-02 (Obby #1): loop all active slots — every Physical/Resilient ★★+ Mosje +20 success / −10 fail.
- PLACE-03 (Arcade): loop all active slots — every Technical ★★+ Mosje +15 on success.
- PLACE-04 (De Box): +15 to any Michelle/Tuk Mosje (id includes 'michelle' or 'tuk'); extend both-together +10; fix "Toennoe" logs.
- PLACE-05 (Drain Zone): **DESCOPED — hide from player-facing pools** (deck-building, boosters, starter decks) instead of implementing "ATTACK Piecies deal +10 damage" (requires editing ~11 separate Piecie effect functions, out of scope for a Places-only phase). Still remove the untexted +5-to-all-gains bug (mpManager.js:38) since it's dead-code cleanup independent of the hide decision. Card data/effect code stays in the codebase for a future round to finish.
- PLACE-06 (Delluft): **mpCost clause moved to Phase 36** (folded into the game-wide MP cost model redesign — see `.planning/phases/36-.../36-CONTEXT.md` D-09). This phase only keeps draw-1 (already correct, untouched).
- PLACE-07 (Dierenasiel): **mpCost clause moved to Phase 36** (same fold as PLACE-06, D-09). This phase only drops the +25% protection clause + its typo'd inert code (`dienasielActive`/`dierenasielActive` mismatch).
- PLACE-08 (Coert's Caravan): trigger → END_PHASE; all Mosjes −10 at end of turn except Coert variants; drop +15 buff + inert free-activation flag.
- PLACE-09 (Digital Gaming Stop): DIGITAL-EQUIPMENT Piecies +10 MP while active; drop auto-succeed + dead questAutoSuccess.
- PLACE-10 (Skiffa): trigger → ON_QUEST; Social quests +2 dice roll for all players; drop SUBSTANCE/discard theme; also remove the undocumented `getSkiffaRerolls` mechanic (main.js) found in research — unrelated to the new design, would silently stack with it.
- PLACE-11 (Synergy Chamber): once/turn activate a synergy ability without its partner; drop the 3 undocumented bonuses + consumers.
- PLACE-12 (The Void): **DESCOPED — hide from player-facing pools** instead of implementing the "one card activation per turn" cap (ambiguous which of 9 play/activate functions it should gate — not resolvable without a full design pass). Still remove the untexted quest-MP-nullify (questLogic.js:338) since it's dead-code cleanup independent of the hide decision. Card data/effect code stays in the codebase for a future round to finish.

**Success Criteria:**

1. Each of the 10 implemented cards' text matches its engine behavior; the 9 clean Places untouched; Drain Zone and The Void are unreachable from any player-facing deck/booster/starter pool.
2. Per-card tests added (card-test-library and/or engine unit tests); npm test + test:cards green.
3. node --check clean on any touched UI/main files.
4. MP-touching changes: Ronald Kip stacking test green; simulation crash-free, timeout < 25%.
5. PLACE-01/08/10 trigger-dispatch fixes proven through `resolvePlaceEffect`/`startTurn`/`endTurn`, not just the raw effect function (guards against the "TURN_START never fires" class of bug).

**Plans:** 8/8 plans executed

Plans:

- [x] 35-01-PLAN.md — Bank Chilling (loop-all + trigger fix) + Obby #1 (loop-all)
- [x] 35-02-PLAN.md — Arcade (loop-all) + De Box (Tuk widen + log fix)
- [x] 35-03-PLAN.md — Delluft (regression test only) + Dierenasiel (drop +25% clause + typo cleanup)
- [x] 35-04-PLAN.md — Coert's Caravan (replace + trigger fix) + Digital Gaming Stop (rework)
- [x] 35-05-PLAN.md — Skiffa (rework: Social +2 dice bonus, remove getSkiffaRerolls)
- [x] 35-06-PLAN.md — Synergy Chamber (remove 3 dead bonuses, add once/turn partner waiver + UI) — human-verify checkpoint APPROVED
- [x] 35-07-PLAN.md — Drain Zone + The Void dead-code cleanup + hide both from player-facing pools
- [x] 35-08-PLAN.md — docs/card-reference.md update + full-suite phase-gate verification

**Context:** `.planning/phases/35-places-text-reconciliation/35-CONTEXT.md`
**Ruling record:** `.planning/audits/2026-07-14-places-text-audit.md`

### Phase 37: General Quest attempt affordability gate — block attempting a General Quest when the chosen Mosje cannot afford the 20 MP attempt fee (mirror Phase 36's Welloe Force affordability gate). Prevents a Mosje self-destructing by attempting a quest it can't pay for. Reproduce-in-browser first per project rules.

**Goal:** A player can no longer START a General or Personal Quest attempt with a Mosje that cannot afford the flat 20 MP attempt fee — the attempt control is a disabled/greyed picker option (mp < 20), so no Mosje self-destructs from an unaffordable attempt. The single-Mosje General-Quest path (which bypassed the affordability-gating picker) is routed through `showMosjeSelect` like the multi-Mosje path already is. The 20 MP fee and its below-0 lethality stay canonical (phase0-rulings.md:126) — only the pre-attempt gate is added. Reproduced-in-browser-first per CLAUDE.md.
**Requirements**: GATE-01 (General single-Mosje attempt affordability gate, mp >= 20, disabled control — D-02/D-03/D-06), GATE-02 (Personal-Quest gate verified + regression-tested, not regressed — D-01/D-05), GATE-03 (failing-first browser repro spec of the single-Mosje self-destruct — CLAUDE.md reproduce-first), GATE-04 (MP-gate phase verification — Ronald Kip stacking + full sim). Multi-Mosje General picker not regressed — D-04.
**Depends on:** Phase 36
**Plans:** 2/2 plans complete

Plans:
**Wave 1**

- [x] 37-01-PLAN.md — Repro-first fix: failing browser spec -> route single-Mosje General-Quest path through showMosjeSelect -> make spec pass -> Personal-Quest regression test (GATE-01/02/03)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 37-02-PLAN.md — MP-gate phase verification: node --check, npm test, Ronald Kip stacking, repro spec, full sim, docs sync (GATE-04)

---

## ▶ DECK COMPLETION TRACK (2026-07-18 — reprioritization)

Driven by the five-deck functional audit (`.planning/audits/2026-07-18-five-deck-functional-audit.md`).
**Goal: make all 5 player-facing duo decks demonstrably functional first.** The audit found the
deck-relevant gaps are a small subset of phases 38–43, and that most of Phase 39's original scope
(Cless Teacher, FPS Coert/West, Chris DDR+DJ 8020, Synergy Chamber waiver) touches cards in **no**
player-facing deck. So the mechanism-phases are re-sequenced into a deck-first queue; non-deck items
are deferred.

**Ordered deck-completion queue (do in this order):**

1. **Phase 38** — Alyssa↔Jisca synergy (Jisca & Alyssa deck). *In verification.*
2. **Phase 39** — Gandoe↔Michelle synergy (The Box deck). *Narrowed to this one deck item.*
3. **Phase 40 (deck slice)** — Chris, Jisca, Coert KasteLuck abilities (3 of the 9). *Complete.*
4. **Phase 41** — Coert's Caravan passive Quest-damage shield (Winston's Kitchen deck).
5. **Phase 43** — Dierenasiel real mechanic (Jisca & Alyssa deck's dead Place).

**Deferred (no player-facing deck — do after the decks ship):** Phase 39 remainder (Cless Teacher,
FPS Coert/West, Chris DDR+DJ 8020, Synergy Chamber waiver); Phase 40 remainder (Ming Natural,
Jeffrey Gambler, Tuk Healer, Coert Kastelein, FPS Coert). **Remaining unknown:** behavior-vs-text
correctness of the 32 wired deck Piecies + 4 Quests — a deep behavioral pass, deferred until the
known gaps above are closed.

---

### Phase 38: Alyssa-Jisca synergy design and implementation — design + wire the DUO_JISCA_ALYSSA starter deck headline synergy (currently declared but null on all three cards). Interactive design session required. Add pair to synergy-text-clarity test table.

**Goal:** The DUO_JISCA_ALYSSA starter deck's headline "party amplifier" synergy is live on-card and engine-wired: while Jisca is on your field each Alyssa (bulldozer + fissa) gains +10 MP at the start of each of your turns, and while an Alyssa is on your field Jisca's first Piecie played each turn gives +10 MP (once per turn). Convention-compliant card text, bot-aware, sim-verified.
**Requirements**: D-01 (party-amplifier fantasy), D-02 (Alyssa +10/turn), D-03 (Jisca first-Piecie +10, once/turn), D-04 (play-reward NOT cost-discount), D-05 (~+15 in-line power)
**Depends on:** None (independent - self-contained synergy design)
**Plans:** 2/2 plans executed — COMPLETE

Plans:

- [x] 38-01-PLAN.md - Repro-first RED card-test + synergyEffect text on 3 cards + hasAlyssaJiscaSynergy detection helper (wave 1)
- [x] 38-02-PLAN.md - Engine wiring: Alyssa start-of-turn +10 + Jisca first-Piecie +10 once/turn (turnManager) + full MP-gate verification (wave 2). Repro spec GREEN; sim 153/160, 0 crashes.

### Phase 39: Gandoe↔Michelle synergy (The Box deck) — wire the DUO_GANDOE_MICHELLE headline synergy, dead in BOTH directions. Deck-completion track item.

**Goal:** The Box deck's two-way Mosje synergy is live: while Gandoe the Destroyer is on your field, Michelle's Tough Gamble rolls that hit the synergy threshold also grant Gandoe +10 MP; while Michelle is on your field, Gandoe's Physical Quests give +15 bonus MP (wire into `PARTNER_QUEST_SYNERGIES`, mirroring West+AZN Cless). Resolve the card-text 5-6 vs engine 4-6 Tough-Gamble threshold mismatch as part of the ruling. Repro-first per CLAUDE.md, sim-verified.
**Requirements**: TBD (interactive ruling — carry the 4-6/5-6 threshold decision)
**Depends on:** None (independent)
**Plans:** 2/2 plans executed - COMPLETE

**Scope note (2026-07-18):** narrowed from the original "all remaining unwired synergy pairs" to the single deck-relevant pair. The non-deck remainder — Cless Teacher/AZN Cless shared-effect, FPS Coert/FPS West stale synergy, Chris DDR+DJ 8020 & Chris+Youri Synergy-Chamber-waiver reach — is **deferred to a later booster-card synergy-fidelity phase** (see Deck Completion Track above). Source inventory: `.planning/todos/pending/2026-07-15-remaining-mosje-synergies-and-cless-teacher-fix.md`.

Plans:
**Wave 1**

- [x] 39-01-PLAN.md — Repro-first RED: browser card-test + engine unit test proving both synergy directions are dead today (wave 1). Browser spec RED as expected (2 failed, 2 passed); engine spec RED as expected (3 failed, 2 passed).

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 39-02-PLAN.md — Wire both directions in questLogic.js (D-05 PARTNER_QUEST_SYNERGIES row + D-01..D-04 Tough Gamble +10 Gandoe kicker). 39-01 specs GREEN; full MP-gate verification complete; docs synced. Sim 154/160, 0 crashes, 3.75% timeout/click-overlay failures.

### Phase 40: 9-Mosje ability-text to engine reconciliation — resolve the 9 Mosjes (Ming Natural, Jeffrey Gambler, Chris All-Rounder, Jisca, etc.) whose card text describes a different effect than the engine performs. Per-card ruling with Gandoe (code wins / text wins / third design). No batch-fixing.

**Goal:** Verify and close the 3 player-facing deck Mosje reconciliations already landed in the live JS engine: Chris All-Rounder Perfect Setup, Jisca Perfect Combo, and Coert KasteLuck Morning Luck. Keep the non-deck remainder deferred.
**Requirements**: D-01 (Chris gated free activation), D-02 (Jisca 5-6 free field activation), D-03 (KasteLuck turn-start same-turn allowance), D-04 (live-browser proof), D-05 (docs and GSD closeout)
**Depends on:** None (independent)
**Plans:** 1/1 plans executed - COMPLETE

**Deck-completion ordering (2026-07-18):** do the **3 deck-Mosje abilities FIRST** — Chris All-Rounder "Perfect Setup" (dead flag `instantPiecieThisTurn` nothing reads → DUO_CHRIS_YOURI), Jisca "Perfect Combo" (divergent stub, redesign → DUO_JISCA_ALYSSA), Coert KasteLuck "Morning Luck" (text≠engine → DUO_COERT_BINTI). The other 6 (Ming Natural, Jeffrey Gambler, Tuk Healer, Coert Kastelein, FPS Coert + the Chris DDR note) are non-deck and deferred. All rulings + reuse-pattern map already captured in `.planning/todos/pending/2026-07-12-ability-text-engine-reconciliation.md`.

Plans:

- [x] 40-01-PLAN.md - Audited the already-landed implementation commits; focused engine/browser coverage and full validation are green; docs synced. The completed Phase 39 sim remains the broad baseline for the same runtime (154/160, 0 crashes).

### Phase 41: Coert's Caravan passive Quest-damage shield — standalone redesign for the Place-card divergence found by accident during the 2026-07-13 audit. The stale Binti discount is intentionally not restored.

**Goal:** Rework Coert's Caravan into a passive Coert-family Quest-damage shield. The stale Binti discount does not return.
**Requirements**: D-01 (passive place), D-02 (Coert-only shield), D-03 (prevent up to 40 MP Quest damage per Coert Mosje per turn), D-04 (Quest costs still paid), D-05 (non-Quest MP loss not prevented), D-06 (data/docs synced)
**Depends on:** None (independent — already diagnosed, ship anytime)
**Plans:** 1/1 plans executed - COMPLETE

Plans:

- [x] 41-01-PLAN.md - Reworked Coert's Caravan from end-phase drain to passive Quest-damage shield; focused and full validation are green.

### Phase 42: Full-game ability-text vs engine audit — systematic pass over EVERY card's text vs actual effect across mosjes.js, piecies.js, snellePiecies.js, places.js. Per-card interactive rulings, reuse-pattern research first. DEPENDS ON Phase 40 (9-Mosje reconciliation) shipping first.

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** Phase 40 (9-Mosje reconciliation must ship first — this is the systematic sweep it seeds)
**Plans:** 0 plans

Plans:

- [ ] TBD (run /gsd-plan-phase 42 to break down)

### Phase 43: Dierenasiel real mechanic ruling — place_dierenasiel is a confirmed full no-op (text honestly reads 'no mechanical effect'). Decide + implement a real passive mechanic for it. Interactive design decision required.

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** None (independent design ruling)
**Plans:** 0 plans

Plans:

- [ ] TBD (run /gsd-plan-phase 43 to break down)

### Phase 44: The Void real implementation ruling — decide + implement the intended mechanic for The Void (per its pending todo). Interactive design decision required.

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** None (independent design ruling)
**Plans:** 0 plans

Plans:

- [ ] TBD (run /gsd-plan-phase 44 to break down)

### Phase 45: TS Bulldozer Comeback text/engine reconciliation — resolve the ts-bulldozer-comeback divergence per its 2026-06-11 todo. Ruling from Gandoe (code wins / text wins / third design).

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** None (independent reconciliation ruling)
**Plans:** 0 plans

Plans:

- [ ] TBD (run /gsd-plan-phase 45 to break down)

### Phase 46: Thematic Piecie Cards for Specific Mosjes

**Goal:** Add 4 new thematic Piecie cards, each tied to a Mosje that currently lacks a dedicated item. Shared design principle (locked in 46-CONTEXT.md): generic base effect anyone can use + a small kicker when the named Mosje's tag-family is on the field — nothing hard-gated, so future Mosjes in those families benefit automatically. All 4: `mpCost: 0`, `requirement: "any"`, UTILITY subtype, `isBoosterOnly: true` (booster pool only, no starter-deck slots), placeholder art.

**Locked card specs (user-approved 2026-07-19):**

| Card | Mosje | Rarity | Effect |
|---|---|---|---|
| Loaded Dice | Jeffrey | ★★ | Your next Quest roll this turn gets +1. JEFFREY-tagged Mosje on field: +2 instead. |
| Boosterpackkie | Coert KasteLuck | ★★ | Draw 1 card, then roll 1d6 — on 5-6 draw 1 additional card. COERT-tagged Mosje on field: also gain 10 MP. |
| Perfect Rhythm | Dancing/DDR Chris | ★ | Your next Piecie activation this turn also draws 1 card. `mosje_chris_ddr` on field: also gain 10 MP. |
| Dikke Plaat | DJ 80/20 | ★★ | Your next Quest roll this turn gets +1. DJ-tagged Mosje on field: +2 instead. |

**Requirements:**

- THEME-01: Loaded Dice — data entry + `effect_loaded_dice` (questPrepBonus setter, JEFFREY tag scan)
- THEME-02: Boosterpackkie — data entry + `effect_boosterpackkie` (draw + 1d6 bonus draw, COERT tag scan for +10 MP)
- THEME-03: Perfect Rhythm — data entry + `effect_perfect_rhythm` (one-shot draw-on-next-Piecie-activation flag, DDR Chris check for +10 MP)
- THEME-04: Dikke Plaat — data entry + `effect_dikke_plaat` (questPrepBonus setter, DJ tag scan)
- THEME-05: Docs — card-reference.md rows for all 4 new cards + note that Keyboard is Coert Hawaiian Tech Savant's thematic item (existing card, no code change)
- THEME-06: No-work confirmations — Coert Kast-elein stays hidden (`disabled: true` already set); Chris All-Rounder deliberately gets no item

**Depends on:** Phase 45
**Plans:** 3/3 plans complete

Plans:
**Wave 1**

- [x] 46-01-PLAN.md - Added four thematic booster-only Piecies, effect wiring, Perfect Rhythm one-shot draw hook, focused tests, browser registry coverage, docs, and verification.

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 46-02-PLAN.md - Gap closure: gate Boosterpackkie 5-6 bonus draw behind a COERT Mosje, make Perfect Rhythm draw on every later Piecie activation this turn, and extend Dikke Plaat's DJ bonus to exact [Alyssa] Fissa Fissa! (3 UAT design changes).

**Success Criteria:**

1. All 4 Piecies defined in piecies.js with locked effects/rarities; effect functions in piecieEffects.js
2. Kickers detect tag families (JEFFREY/COERT/DJ), not exact cardIds — except Perfect Rhythm's DDR-Chris check
3. Existing passives (Perfect Combo Chain, Lucky Beats, Morning Luck, Brute Force) untouched
4. All 4 cards drop from boosters and appear in deck-builder; none added to starter decks
5. card-reference.md updated (4 new rows + Keyboard pairing note)
6. Full verification sequence green: node --check, npm test, Ronald Kip stacking, sim 0 crashes

### Phase 47: Milestone planning ledger reconciliation and verification backfill routing

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** Phase 46
**Plans:** 1/1 plans complete

Plans:

- [x] TBD (run /gsd-plan-phase 47 to break down) (completed 2026-07-20)

### Phase 48: Original requirement verification backfill for Phases 01-06 and 09 using live code, tests, and honest traceability evidence

**Goal:** Every one of the 64 original milestone requirements (28 IMPL-PF-*, 27 IMPL-AR-*, 4 cross-cutting IMPL-*, 5 Phase-9 BUG-*) has an honest, evidence-backed disposition (VERIFIED / SUPERSEDED / GAP-DESCOPED) in a single consolidated traceability matrix, backed by real passing tests that fail if the mechanic breaks — retiring the milestone audit's 0/64 traceability finding. Tests-only: no runtime/src changes (D-04).
**Requirements**: 64 original ids — IMPL-PF-M1/M2, IMPL-PF-P1..P12, IMPL-PF-S1..S4, IMPL-PF-PL1..PL3, IMPL-PF-Q1..Q7, IMPL-AR-M1/M2, IMPL-AR-P1..P13, IMPL-AR-S1..S4, IMPL-AR-PL1..PL3, IMPL-AR-Q1..Q5, IMPL-TEST/LOBBY/SIM/REG, BUG-01..05
**Depends on:** Phase 47
**Plans:** 6/6 plans complete

Plans:
**Wave 1** *(parallel — each owns distinct test + fragment files)*

- [x] 48-01-PLAN.md — Physical Force Piecies map + gap-fill (IMPL-PF-P1..P12)
- [x] 48-02-PLAN.md — Artistic Rhythm Piecies map + gap-fill (IMPL-AR-P1..P13)
- [x] 48-03-PLAN.md — Snelle Piecies (both decks) map + gap-fill (IMPL-PF-S1..S4, IMPL-AR-S1..S4)
- [x] 48-04-PLAN.md — Places + Quests + cross-cutting map (6 Places, 12 Quests, IMPL-TEST/LOBBY/SIM/REG)
- [x] 48-05-PLAN.md — Mosje abilities + BUG-01..05 gap-fill + 09-VERIFICATION.md backfill (IMPL-*-M1/M2, BUG-01..05)

**Wave 2** *(blocked on Wave 1)*

- [x] 48-06-PLAN.md — Consolidate 64-row 48-VERIFICATION.md, tick REQUIREMENTS.md with evidence, full phase-gate verification

### Phase 49: Legacy execution evidence closure for plans without summaries and off-roadmap phase artifacts

**Goal:** Close the legacy execution-evidence debt catalogued by the Phase 47 reconciliation manifest — 9 historical plans that never got a SUMMARY.md, 9 off-roadmap phase directories (+2 duplicate-directory routes), and the stale pending todos — giving every item ONE honest, evidence-backed disposition (SUPERSEDED / INSUFFICIENT-EVIDENCE-PRESERVED / GENUINELY-UNFINISHED), without fabricating any historical SUMMARY.md and without deleting or renaming any legacy directory.
**Requirements:** Docs/evidence-only; dispositions trace to 47-RECONCILIATION-MANIFEST.md rows + CONTEXT decisions D-01..D-08. No REQUIREMENTS.md ticks (that was Phase 48's scope); validate.health may legitimately remain "degraded" (D-01 forbids fabricating summaries).
**Depends on:** Phase 48
**Plans:** 2 plans

**Status:** Complete (2/2 plans)

Plans:

- [x] 49-01-PLAN.md — Evidence-verified closure ledger (49-VERIFICATION.md): 9 plans-without-summaries + 9 off-roadmap dirs + 2 duplicate routes + 8 todos, each disposition backed by a live git/test existence check
- [x] 49-02-PLAN.md — Discoverability closure markers (9) + honest todo hygiene (close 2 shipped, subset-record 2, leave 4 open-phase untouched) + post-closure health appendix

---

### Phase 36: Piecie/Snelle Piecie/Place/Personal Quest MP Cost Model Redesign — default all costs to 0, add explicit tribute payment only for cards whose text requires it

**Goal:** Every Piecie and Snelle Piecie's `mpCost` matches what its own printed text actually
promises — audited card-by-card against the existing "text wins" convention — with exactly one
card (Welloe Force) keeping a real, player-chosen, affordability-gated tribute payment. Places and
Personal Quests are confirmed (via full audit) to need no cost/tribute work of their own; the one
narrow Place-text dependency (Delluft/Dierenasiel referencing now-corrected Piecie costs) is
explicitly ruled, not silently left inconsistent.

**Requirements:**

- COST-01: Full text audit — all 70 Piecies, ruling table (36 currently nonzero-cost cards read in full; expected outcome 35 correct to `mpCost: 0`, 1 (Welloe Force) keeps its cost)
- COST-02: Full text audit — all 20 Snelle Piecies, ruling table (10 currently nonzero-cost cards read in full; expected outcome all 10 correct to `mpCost: 0`, including an explicit ruling for `snelle_blensen`'s conditional-cost phrasing)
- COST-03: Personal Quest audit closure — confirm (and document) that none of the 6 Personal Quests require tribute; no code change
- COST-04: Resolve Delluft/Dierenasiel's Place-text dependency on the corrected Piecie costs (checkpoint decision + implementation)
- COST-05: Build the reusable tribute-payer-picker + affordability-gate helper (generalizes `showMosjeSelect`)
- COST-06: Rework Welloe Force (`piecie_welloe_force`) to use the new picker + affordability gate, fixing its hardcoded-payer and missing-affordability-check bugs
- COST-07: Wire tribute into any additional cards the full audit confirms need it (expected: none beyond Welloe Force)
- COST-08: Correct every Piecie/Snelle Piecie `mpCost` field to match the final ruling
- COST-09: Full sim + Ronald Kip stacking test re-run + docs update (phase gate) after the combined data + engine changes land

**Depends on:** Phase 35
**Plans:** 4/4 plans complete

Plans:
**Wave 1**

- [x] 36-01-PLAN.md — Full audit ruling doc + mpCost corrections (Piecies + Snelle Piecies) + regression test (COST-01, COST-02, COST-03, COST-07, COST-08)

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 36-02-PLAN.md — Tribute-payer picker + Welloe Force rework + engine/browser test coverage (COST-05, COST-06)
- [x] 36-03-PLAN.md — Checkpoint: Delluft/Dierenasiel Place-text fate decision (COST-04)

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 36-04-PLAN.md — Apply Delluft/Dierenasiel decision + docs/card-reference.md update + full phase-gate verification (COST-04, COST-09)

**Success Criteria:**

1. Every Piecie/Snelle Piecie's `mpCost` matches its own printed text; `piecie_welloe_force` is the sole nonzero-cost card
2. Welloe Force lets the player choose the payer and blocks entirely when unaffordable — its two prior bugs (hardcoded payer, no affordability check) are fixed
3. Personal Quest audit closed (no tribute found); Delluft/Dierenasiel's text matches an explicit, recorded ruling
4. docs/card-reference.md fully current; full verification sequence (node --check, npm test, npm run test:cards incl. Ronald Kip, npm run test:sim) green with 0 crashes, timeout < 25%

### Phase 50: Rarity-tier card redesign (4 tiers: boxed ★–★★★, full-art ★★★★)

**Goal:** Card faces show rarity as a visual tier (star count of `card.rarity`): tiers 1–3 boxed art with escalating frame (soft line / type-colour line / rainbow foil + cosmos dots), tier 4 full art with holographic shine. Every card type can be any tier. Built on the card-frame-v1 branch work.
**Requirements:** Spec in `.planning/RARITY-TIERS-DESIGN.md`; reference board in `docs/design/rarity-tiers/`. No changes to Quest cards, game logic, drop weights or copy limits. 745-test suite stays green.
**Depends on:** card-frame-v1 (unmerged, branch ui/card-frame-v1)
**Plans:** TBD — implement tier 4 first, then tiers 1–3, with a visual approval gate after each.

**Status:** Discuss/plan pending

### Phase 51: Card refinement — hand cards, field tiles and remaining card sizes in the tier style

**Goal:** Refine how the rarity-tier card design (Phase 50) looks at hand size, as field tiles on the board, and in any other place cards render (opponent area, graveyard, deck builder, detail views), so each size reads well and feels like the same card family.
**Requirements:** Scope and details to be set in discuss-phase. Builds on Phase 50 (branch ui/rarity-tiers). No changes to game logic, drop weights or copy limits.
**Depends on:** Phase 50
**Plans:** TBD

**Status:** Discuss pending

## Backlog

Unsequenced ideas (captured 2026-10-18, outside the Obby 2.0 phase sequence 61-64). Explore with `/gsd-discuss-phase 999.N`, promote with `/gsd-review-backlog`.

### Phase 999.1: Multi-card combo win condition (BACKLOG)

**Goal:** A Yu-Gi-Oh "FINAL"-style multi-card combo: collect several specific combo cards and, once the full set is active, win the game or get a big bonus.
**Idea (Gandalf, 2026-10-18):**

- Each turn the player may grab one card of the combo from their deck, then the deck is reshuffled.
- Example: Piecies like "Weed" (a bud of weed) plus a combo card "Dikke Jonko" (already exists, to be rewritten) that needs several specific Piecies in hand or on the field to declare victory, or to give a significant bonus.
- Open: the exact trigger (hand vs field), win vs bonus, how many combo cards, limits per deck, how it interacts with the 2.0 Energy/getemt rules, and how the bot plays it.

**Requirements:** TBD
**Plans:** 0 plans

Plans:

- [ ] TBD (promote with /gsd-review-backlog when ready)

_Backlog 999.2 (Mobile-first UI/UX rework) was promoted to Phase 65 (Mobile Play) on 2026-10-18._
