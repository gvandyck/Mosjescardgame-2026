---
phase: 63-2-0-board-and-player-actions
verified: 2026-10-25T03:10:00Z
status: human_needed
score: 8/8 must-haves verified
overrides_applied: 0
re_verification: false
gaps: []
deferred:
  - truth: "On a touch-only (hover: none) device the hand is sunk like on desktop, and the three rows fit above the hand below ~1000 px window height"
    addressed_in: "Phase 65"
    evidence: "ROADMAP Phase 65 SC2: 'Every card on the field ... can be seen and read on a phone without overlapping the action controls; the board scales or pans to the viewport'; SC1 owns the phone hand (swipe, one-tap play)"
  - truth: "Board tiles show their card's rarity tier (tier 1-3 bordered window, tier 4 full-bleed, tier 5 foil)"
    addressed_in: "Phase 66"
    evidence: "ROADMAP Phase 66 goal: 'The table looks as finished as the hand: every board tile shows its card's tier'; 63-CONTEXT Deferred (Gandalf 2026-10-23)"
  - truth: "The opponent chip on the Place tile and the opponent name show a human opponent instead of 'BOT'"
    addressed_in: "Phase 64"
    evidence: "ROADMAP Phase 64 'Lobby, Full Games, Simulation and Deploy' owns human opponents / P2P; accepted by Gandalf's brief for this verification"
human_verification:
  - test: "Look at the new board by eye at 1920x1080: tests/ui/screenshots/board-2-0/final-board.png, u12-1920x1080.png, u4-states.png, u2-tray.png, u2-preview.png, u8-cooldown.png, u3-sideways.png (git-ignored, local; my run regenerated them)"
    expected: "Layout, crystals, tile states, tray, strip and cooldown look right and match Gandalf's idea of the Phase 63 board (mock-up '0c')"
    why_human: "Visual quality and taste cannot be asserted by DOM/geometry checks"
  - test: "Answer the open UI-SPEC points (Approval: pending Gandalf): (1) Energy colour #7DD3FC, (2) the optional ACTED badge (implemented, ON), (3) empty slots always drawn so rows keep one width, (4) tiles shrink once (about 240 to 209 px wide, 153 px high at 1920x1080) when the first Welloe card arrives, (5) one status-strip message by priority"
    expected: "Each point accepted or sent back as a change request"
    why_human: "Each one is a product/design decision"
  - test: "Play one real turn with your own mouse on your own screen (attack, Quest, Place, Piecie Activate, End Turn with and without a Mosje left, a bot attack that opens the Reaction prompt)"
    expected: "The tray, the Confirm banner, the End Turn confirm and the Reaction sheet feel clear and are never in the way"
    why_human: "Feel and clarity of the tap flow"
  - test: "Hover a hand card at 1920x1080 and judge the overlay"
    expected: "The hovered 150% hand card un-sinks and rises over the Quest row and the Piecie slots, and the right-hand hover dock covers End Turn, the piles and part of the hand while it is shown (my screenshot H-hover-hand-2, scratchpad). This is the Phase 62 hover behaviour (card-v1.css rule identical at e2211cb) and is hover-only, so I did not fail rule (c); say if it should be tamed"
    why_human: "Design call about a transient hover overlay"
---

# Phase 63: 2.0 Board and Player Actions Verification Report

**Phase Goal:** A human player can play every part of a 2.0 turn on the 2.0 board.
**Verified:** 2026-10-25
**Status:** human_needed (all 4 ROADMAP criteria and the 4 Mobile-ready rules verified; no blocking gaps; Gandalf has a visual sign-off and the open UI-SPEC points to answer)
**Re-verification:** No, initial verification
**Branch / HEAD:** obby-2.0 @ 38eb728 (8 plan commits b16729b, 4b88728, 7bfbb0f, 5495ed3, ea16fab, 31498f5, 92e75ed, 38eb728, each with the Co-Authored-By line)

## Goal Achievement

The goal is achieved in the code that runs the game. I did not rely on the SUMMARYs. I read the controller, skeleton, renderer, status-strip and tile code, ran `npm test`, ran 27 Phase-63 and neighbouring Playwright spec files (88 tests) headless myself, ran the whole card library (431 tests), and wrote three independent scripts (outside the repo) that drive the real game with their own selectors, geometry, coordinate taps and hit tests. All runs were headless at 1920x1080 through a temporary config (deleted), with the one server I started stopped.

### Observable Truths (ROADMAP Success Criteria and Mobile-ready rules)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | At 1920x1080 each player has one row of 3 Piecie slots + 2 Mosjes; the middle shows the Place, the 3 Quests with stacks and fail tokens, and End Turn; the hand sits at the bottom | VERIFIED | `buildBoardSkeleton.js` (data-zone opponent / middle / player), `fillSlotOutlines.js` draws the empty slots. Independent script B1-B6, at 1920x1080 AND 1920x1200: each zone has exactly 2 `[data-slot-kind=mosje]` + 3 `[data-slot-kind=piecie]`; middle order `#board-place` (x 132) < `#quest-stacks` (380) < `#btn-end-turn` (1700); 3 `[data-quest-stack]` with counts 12 / 12 / 11; min tile height 176 px; no horizontal scroll; player row bottom 729 <= hand top 745 (865 at 1200 high); `elementFromPoint` at the bottom edge of every tile and at End Turn hits the control, not the hand; status strip 44 px reserved above the opponent zone; top bar has no Attack / Quest / End Turn / Place name. Live fail pips: a failed Quest (dice 1) gives engine `questStacks.FIGHTING.tokens = 1` and exactly 1 `[data-cv1-pip=filled]` (D1). Spec `board-layout-2.0` U12 at 1920x1080, 1920x1200, 2560x1440 + the 8-column Welloe case, `quest-stacks` U5 (3), `place-play` U7 all green. Seen in `u12-1920x1080.png`, `u12-2560x1440.png` (board centred) |
| 2 | Each player shows 6 Energy crystals that fill each turn, drop on payment and cap at 6 | VERIFIED | `buildEnergyCrystals.js` (6 gems, clamps at 6, `data-energy` / `data-energy-max` / `data-crystal`), `renderEnergy` in `boardRenderer.js` reads `state.players[id].energy` via `toBoardViewModel`. Independent C1-C3: both rows have 6 `.energy-gem` and a "n/6" count (2/6 and 3/6 on the opponent / me at start); `runTurnBoundary('start')` 2 -> 3 gives 3 full gems; Energy 6 stays 6/6 with 6 gems after a turn start; playing a cost-2 Mosje from hand drops DOM 6 -> 4 = engine 4. Spec `energy-pool` U1 (6 tests) green incl. the "4/6 -> 1/6" spend preview. Seen in `u1-energy.png` and, for the "6/6 -> 4/6" spend preview, in my hover screenshot H-hover-hand-2 (scratchpad) |
| 3 | Field Mosje tiles show Power, LVL chip and MP; sideways Mosjes are rotated 90 degrees; Fresh and Protected badges appear at the right times; Level 3 reads "LVL 3 · HOLD"; a Tactician-set MP shows the temporary MP with the real MP small | VERIFIED | `toMosjeTileCards.js` (live `getPower`, `sideways`, `levelUpProtected`, `isFresh`, Tactician `tempMp` with `mp` = real), `getTileBadges` / `buildTileBadges`, `appendTileState` in `boardRenderer.js`. Independent C4-C7: sideways tile computed transform = 90 deg rotation, visual height 176.0 = empty slot height, row height 176 before and after, upright "SKIPS TURN" pill; Level 3 leaf chip text is exactly `LVL 3 · HOLD`, `data-cv1-level="3"`, box-shadow `rgb(232,185,79)` ring + glow, strip kind `hold` "Alyssa is at Level 3: TestPlayer wins at the start of their next turn"; Fresh badge shows for `entryProtected` and clears at the owner's `runTurnBoundary('start')`; Protected shows for `levelUpProtected` and clears the same way; Tactician (`botUseAbility` mp 25): tile shows 25 at 20 px next to a 11 px "real 60" (`::before "real "`), `data-cv1-mp` stays the REAL 60. Specs `getemt-sideways` U3, `level-up-protection` U4 + A10 (real Quest-win level-up gives PROTECTED, attack onto it errors, MP unchanged), `win-hold-level3` U10 (win only at the owner's next turn start), D-18 Tactician all green. Seen in `u4-states.png`, `u3-sideways.png`, `a10-badge-*.png`, `a10-level3-hold.png` |
| 4 | The player can attack (pick attacker, then target, invalid targets disabled), try Quests, play Places and answer reaction prompts; a cooldown-turn banner blocks everything except placing Piecies | VERIFIED | `createBoardController.js` state machine (idle / selected / choose-target / preview / choose-quest) calls `runMosjeAction(runAttackFlow, ..., { slotIndex, targetPlayerId, targetSlotIndex })` and `runQuestFlow` presets, so the existing `attackMosje` + `settleReactions` path runs. Independent A1-A10 (touch context) and D1-D5, E, F, G: tray Attack / Quest / Details; choose-target marks the Fresh enemy `data-target=invalid` with a visible "Fresh" badge and reason "Fresh Mosjes can't be attacked", the other `valid`; tap target -> preview "Alyssa hits Gandoe: -20 MP (leaves 40)"; Confirm -> enemy MP 60 -> 40 = Power 20 in engine state; Esc returns to idle; Quest by tap with dice 6 gives +25; Place played by tapping its hand card (Energy 6 -> 3, in `#board-place`); End Turn "0 actions left" ends with no prompt, "2 actions left" asks "A Mosje can still act: end turn anyway?" (End turn / Keep playing, 56 px, Keep leaves the turn); the bot's turn ran and control returned; a bot attack opens "Reaction: Gandoe attacks Alyssa: -10 MP", "The Protector · 0 Energy", "No reaction", all rows >= 56 px, no cancel button. Cooldown (D5): strip `cooldown` "Cooldown turn: you can only place face-down Piecies", Attack / Quest chips `aria-disabled` with a /Cooldown turn/ toast, a hand Place does not play, a hand Piecie still places face-down. Specs `attack-action` U2 (10), `snelle-reaction` U6 (7), `cooldown-turn` U8, `empty-field-summon` U9, `turn-flow` incl. U11, `tap-only-turn` green |
| 5 | Mobile-ready (a): every player action reachable by click/tap; hover is an extra | VERIFIED | Independent run in a hasTouch context (`matchMedia('(hover: none)')` true) with `page.touchscreen.tap` at coordinates, each tap hit-tested with `elementFromPoint`: attack (tray -> target -> Confirm), Quest (tray -> Quest tile -> modals), Place from hand, End Turn, Reaction "No reaction" all worked; 0 `pointerType=mouse` pointer events, 0 page errors. `grep btn-attack|btn-quest|mosje-ability-btn` over `game.html`, `src`, `tests`: nothing. Spec `tap-only-turn` (hasTouch, no hover, 4x stable per its summary; green in my run). Caveat: the D-12 spend preview needs hover/focus (an extra) |
| 6 | Mobile-ready (b): ONE scalable root with size tokens, no hard-pixel positions | VERIFIED (with caveat) | `styles/board-2-0.css`: `.game-board` is a size container; `--field-tile-w/h`, `--bu`, `--row-w`, `--crystal-col` are registered `@property` lengths on `.game-board > *`; strips, chips, badges, stack edges are `calc(N * var(--bu))`; nothing sits in a hover media query. Measured: tile 196.6 x 144.2 px at 1600x1000 (bu 0.819), 240 x 176 (bu 1) at 1920x1080 / 2560x1440 / 3200x1800, no row overflow and the row clears the hand at every size. Caveat: a 170 px width floor, 8 px gaps and a `100vh` height budget remain (Known Gap: below ~1000 px height) |
| 7 | Mobile-ready (c): the hand never covers an action control | VERIFIED at the judged size (accepted gaps below) | At rest, 1920x1080 and 1920x1200: row bottom 729 < hand top 745 / 865; tray bottom 538-539 < hand top at 1080 and 1200 for Mosje, Piecie and Place trays; toast and preview strip above the hand. Spec `place-play` (Phase 57 gap: Activate under the hand) passes at 1920x1080 AND 1280x800 with `elementFromPoint` at the Activate chip. Not true on a touch-only device or below ~1000 px height: see Known Gaps |
| 8 | Mobile-ready (d): interactive controls are >= 44 px | VERIFIED | Independent E1-E4: with a real 5-card hand and the Fresh / sideways / Welloe states, every `#btn-end-turn`, `[data-action]`, `[data-confirm]`, `[data-cancel]`, `[data-pile]`, `.tile-badge` (incl. its `::after` hit area), `.quest-stack` is >= 44 x 44 (tray chips 95x44, 88x44, 97x44; Confirm 113x44, Cancel 102x44; End Turn >= 160x56); Reaction and End-turn-confirm rows 56 px once the modal has settled. Spec `board-layout-2.0` D-21 c/d at 1920x1080 and 1280x800 (its summary records a mutation check) green |

**Score:** 8/8 truths verified

### Plan-level must-haves (63-01 .. 63-08)

All 34 truths from the eight PLAN frontmatters are covered by the rows above or by their own specs; none failed. Notable direct checks: End Turn left the top bar and keeps `id="btn-end-turn"` (game.html line 87, outside `.topbar-actions`; the listener survives every render, End Turn worked in A8/A9); `--field-slots` 7 -> 8 on the first Welloe card (D4: tile 209 px wide, min height 153 px, no overflow, tapping the pile opens "Bot's Welloe pile (1 cards)"); the Place leaves the top bar (`#topbar-place` gone) and a Place in play shows `data-place-owner` + chip "YOU · 0 turns" and a `--place-tint` felt wash; 748d44e's graveyard preview is in `modalManager.js` (2 `graveyard-card-option` hits) and `graveyard-card-preview` passes; Ability and Activate exist only as tray chips; every chip uses `aria-disabled` and never the `disabled` attribute (A1).

### Phase 62 deferred items (the three handed to this phase)

| Item | Status | Evidence |
|------|--------|----------|
| Fresh / Protected badge tests (A10 on the live board) | CLOSED | `level-up-protection.spec.js` (3 tests) and my C6a-d |
| Quest fail pips fed from engine state (`state.questStacks[x].tokens`) | CLOSED | `buildQuestStacksHtml.js` feeds `failTokens`; my D1 (tokens 1 -> 1 filled pip); `quest-stacks.spec.js` (2nd fail replaces the Quest with a fresh one, 0 pips) |
| Tactician `tempMp` wired to the board | CLOSED | `toMosjeTileCards.js` `tempMp` / real `mp`; my C7; `win-hold-level3` D-18 |

### Decisions D-01 .. D-22

| D | Status | Note |
|---|--------|------|
| D-01 | Honored | `hand-animation-perf` untouched and still red (Known Gap 1) |
| D-02 | Honored | one 240x176 tile token, hand 150% sunk 47%, hand-peek reserved, dock kept |
| D-03 | Honored | one tap pattern: Mosje Attack · Quest · Ability · Details, Piecie Activate · Details, Place Details; off-turn or opponent taps open details |
| D-04 | Honored | glow / dim + badge, one-line preview in the strip, Confirm or second tap, Cancel / Esc / empty felt |
| D-05 | Honored | Quest tiles glow in stack colour or dim with a badge; existing picker and roll modals reused |
| D-06 | Honored | short badges on dimmed things, full reason by tap toast, `title` on hover |
| D-07 | Honored | top bar = turn label, How to Win, Battle Log; flows reused through presets; specs rewritten, expectation counts never dropped (no file lost an `expect(`), no skips added |
| D-08 | Honored | Place tile left, 3 Quests centre, End Turn right; chip says "YOU / BOT · N turns" (UI-SPEC wording) rather than the owner's name |
| D-09 | Honored | stack edges + "N left", fail pips from engine tokens, replaced Quest slides in |
| D-10 | Honored | `--place-tint` set from the Place's `goodFor`, felt wash in `table.css`, fades 600 ms |
| D-11 | Honored | "N actions left" hint + confirm only when useful |
| D-12 | Partly honored | 6 crystals + "n/6", fill / drop / cap all verified; the payment preview dims on hover or focus (hand card, Ability / Activate chip) but a tap on a hand card plays it at once, so there is no "picked" preview on touch (hand gestures are Phase 65). Gems are 22x21 not 22x26 (documented in 63-02) |
| D-13 | Honored | deck + discard always, Welloe only with cards, count shown |
| D-14 | Honored | cherry-pick of 748d44e merged and its spec moved to the 2.0 board |
| D-15 | Honored with deviation | badges are icon + word at the tile's right but just UNDER the name line, not at the very top edge (63-04 deviation, so long names never clip); tap / Enter / hover read the reason |
| D-16 | Honored | rotated 90 deg, scaled to the slot, row height unchanged, upright "SKIPS TURN"; the hover dock shows the sideways Mosje upright and large (my screenshot H-dock-sideways, checked by eye) |
| D-17 | Honored | `LVL 3 · HOLD`, gold glow, strip message |
| D-18 | Honored | temp MP big, real small |
| D-19 | Honored | strip for the whole cooldown turn, controls greyed with the reason; the deck-out recycle banner stays but starts under the strip (`deckout-banner-strip` spec) |
| D-20 | Honored | context line, "<Name> · N Energy" rows, "No reaction", >= 56 px, no cancel, bottom sheet under 600 px (spec g) |
| D-21 | Honored (a, b, d); (c) with accepted gaps | see rows 5-8 |
| D-22 | Honored | one commit per plan with the trailer, SUMMARYs 8 lines each and uncommitted, no probe files in `tests/`, helpers in `tests/helpers/`, hooks only inside the `testMode` block (`window.__testHooks` is undefined on a normal URL: `tap-only-turn` T-63-13 test), `node --check` clean on every changed `src` file and the CLAUDE.md step-1 list |

Decisions not fully honored: D-12 (partly) and D-15 (position). Neither blocks a ROADMAP criterion.

### UI contract (63-UI-SPEC) deviations seen

| # | Deviation | Severity |
|---|-----------|----------|
| 1 | End Turn uses the native `disabled` attribute off-turn and after game over; the spec says greyed with the reason on tap. The strip says "<Bot>'s turn", so the reason is visible, and 63-07 kept `disabled` because many specs wait on `#btn-end-turn:not([disabled])` | Info |
| 2 | The discard pile is a clickable `div` with no `tabindex` / role (the Welloe pile is a real `<button>` with an aria-label); the spec calls the piles "buttons". Click and tap work; keyboard does not reach the discard | Info |
| 3 | Gem size 22x21 and badge position (see D-12, D-15) | Info, documented by the executors |
| 4 | Hovering a hand card on a desktop lifts it over the Quest row and the dock covers End Turn while shown (pre-existing Phase 62 hover look, hover-only) | Info, in human verification |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/ui/board/*.js` (40 files) | pure builders + DOM renderers + controller, one export each | VERIFIED | all `node --check` clean; read `createBoardController`, `buildBoardSkeleton`, `toMosjeTileCards`, `pickStatusMessage`, `getTrayActions`, `getMosjeTrayActions` in full: substantive, no stubs; wired from `boardRenderer.js` / `main.js` |
| `styles/board-2-0.css` (436 lines), `styles/board-actions.css` (212 lines) | token model, slots, strip, tray, targets | VERIFIED | linked last in `game.html` (lines 19-20) |
| `tests/ui/board-layout-2.0.spec.js`, `energy-pool`, `quest-stacks`, `getemt-sideways`, `level-up-protection`, `win-hold-level3`, `attack-action`, `cooldown-turn`, `empty-field-summon`, `tap-only-turn`, `board-cutover`, `deckout-banner-strip`, `graveyard-card-preview` | U1-U10, U12 + Mobile-ready proofs | VERIFIED | all green in my run, assertions are real (computed styles, hit tests, engine state) |
| `tests/helpers/boardTaps.js`, `clickEndTurn.js` | tap helpers | VERIFIED | used by `tests/ui/helpers.js` and the migrated specs |
| `docs/developer-handoff.md` "Board (Phase 63)" | docs | VERIFIED | heading at line 44 |
| `REQUIREMENTS.md` UI-01, UI-02, UI-03, UI-05 | ticked, Traceability Complete | VERIFIED | ticked in the working tree (uncommitted, commit_docs false) |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `boardRenderer.renderBoard` | `buildBoardSkeleton`, `fillSlotOutlines`, `buildEnergyCrystals`, `buildWelloePile`, `renderPlaceTile`, `renderQuestStacks`, `buildTileBadges` | direct calls | WIRED |
| `main.js` | `createBoardController` | `onTileTap` / `onQuestTap` extras, `afterRender()` after every `renderBoard`, `getStripMode()` into `pickStatusMessage` | WIRED |
| controller `handlers.attack` / `handlers.quest` | `runAttackFlow` / `runQuestFlow` | `runMosjeAction(flow, label, presets)` spreads presets into the flow call (main.js 1342-1350, 595) | WIRED |
| `main.js` End Turn listener | `confirmEndTurn` + `countActionsLeft` (-> `getTrayActions`) | awaited before `endTurn` (line 1303) | WIRED |
| `renderFromState` | `renderStatusStrip` / `--place-tint` / `renderEndTurnButton` | lines 1439-1455 | WIRED |
| `handRenderer` | `setEnergyPreview`, `isCooldownBlocked` + `showToast` | hover / focus; cooldown guard on tap | WIRED |
| `promptReaction` | `describeReactionContext` | prompt line | WIRED (spec f) |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| Energy crystals | `energy` | `state.players[id].energy` -> `toBoardViewModel` | Yes (C1-C3 DOM = engine) | FLOWING |
| Quest stacks, count, pips | `deck.length`, `tokens` | `state.questStacks` | Yes (D1) | FLOWING |
| Tile Power / MP / badges | `getPower`, `slot.*` | `toMosjeTileCards(state, id)` | Yes (A4: preview Power = engine drop) | FLOWING |
| Tactician temp MP | `slot.tacticianSet` | engine | Yes (C7) | FLOWING |
| Welloe pile | `welloePile` | engine | Yes (D4) | FLOWING |
| Status strip | `pickStatusMessage(state, ...)` | engine state + controller mode | Yes | FLOWING |

### Behavioral Spot-Checks and Test Runs (all mine, headless 1920x1080)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Unit suite | `npm test` | 185 files / 2373 tests passed (30.1 s) | PASS |
| Syntax | `node --check` on every changed `src` .js + the CLAUDE.md step-1 list | no output | PASS |
| Phase 63 specs (15 files) | `playwright test` (temp config) energy-pool, attack-action, getemt-sideways, level-up-protection, quest-stacks, snelle-reaction, place-play, cooldown-turn, empty-field-summon, win-hold-level3, board-layout-2.0, tap-only-turn, graveyard-card-preview, board-cutover, deckout-banner-strip | 51 passed, 0 failed (3.4 min) | PASS |
| Touched older specs (12 files) | attack-and-quest-2-0, turn-flow-2-0, entry-protection, piecie-activate-headless, mosje-ability-flow, onfield-ability-clamp, deckout-banner, deckout-hang-repro, hover-dock, board-row-scroll, mechanics, full-game | 37 passed, 0 failed (5.2 min) | PASS |
| Full card library | `playwright test tests/ui/cards/` | 430 passed, 1 failed = `hand-animation-perf` (Known Gap 1) (31.0 min) | PASS (only the accepted red) |
| Independent script, whole turn by touch | `verify63-independent.mjs` section A, rechecked in `verify63-recheck.mjs` | 12/12 after fixing my own pointer-event counter | PASS |
| Independent script, layout / hand clearance 1920x1080 + 1920x1200 | section B | 12/12 | PASS |
| Independent script, tile states, cooldown, fail pips, targeting, 44 px, End Turn confirm, reaction prompt | sections C-G + rechecks | all pass (see note) | PASS |
| Scaling and real-hand tray geometry | `verify63-recheck2.mjs` | 16/17; the miss is "min tile height >= 150" at 1600x1000 (144 px), a size below the judged 1920x1080 (the spec gates 1920x1080 and larger) | PASS (informational) |
| Hover overlay | `verify63-recheck3.mjs` | hover lifts a hand card over the Quest row; dock covers End Turn while shown; tray chips stay on top (H4 pass); the dock shows a sideways Mosje upright and large (by eye) | INFO |

Note on my first independent run: it scored 34/40. The 6 misses were flaws in my script, not in the game, and I fixed and re-ran each: (1) the touch run put a Place in hand before attacking, which on `hover: none` stands over the tile (that is Known Gap 4, now recorded as its own evidence check); (2) the sideways check compared against a tile that was mid-hover (`transform`), fixed by comparing against an empty slot; (3) the Level 3 check took the first element containing "LVL 3" (a container), fixed to a leaf; (4) the Tactician check queried a pseudo-element on a wrong selector, fixed with font sizes; (5) `injectWelloeMosje` needs a re-render (`rerender` hook); (6) the End-turn confirm rows measured 52 px during the modal's `modal-in` animation and 56 px once settled. A first "zero hover events" counter also counted the compat mouse events a browser fires after every touch tap; it now counts `pointerType === 'mouse'` (0).

### Probe Execution

No probes declared by any plan and none apply (UI phase). SKIPPED.

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|--------------|-------------|--------|----------|
| UI-01 | 63-01, 63-02, 63-03, 63-08 | per player one row of 3 Piecie slots + 2 Mosjes, Place / 3 Quests with stacks and fail tokens / End Turn in the middle, hand at the bottom at 1920x1080 | SATISFIED | Truth 1 |
| UI-02 | 63-02, 63-08 | 6 Energy crystals per player, filled = available | SATISFIED | Truth 2 |
| UI-03 | 63-04, 63-08 | Power, LVL chip, MP; sideways 90 deg; Fresh / Protected; "LVL 3 · HOLD"; Tactician temp MP | SATISFIED | Truth 3 |
| UI-05 | 63-03, 63-05, 63-06, 63-07, 63-08 | attack, Quests, Places, reaction prompts from the UI; cooldown banner blocks everything but placing | SATISFIED | Truth 4 |

All four IDs from the PLAN frontmatters (UI-01, UI-02, UI-03, UI-05) appear in `.planning/REQUIREMENTS.md` and are mapped there to Phase 63. No orphaned requirements: REQUIREMENTS.md maps no other ID to Phase 63 (UI-04 is Phase 62, TEST-03 and TEST-05 are Phase 64, which is why U11 and the sim are not here).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | | TBD / FIXME / XXX / HACK / PLACEHOLDER in lines added since e2211cb in `src`, `styles`, `game.html`, `tests`, `docs` | - | No unreferenced debt markers |
| `styles/cards.css`, `card-v1.css` | | field-tile `.hand-card__play-btn` CSS left although no tile has that button any more | Info | dead, harmless (63-06 notes it) |

No stubs found. Weakened-test scan: across all modified tests no file lost an `expect(` (831 added vs 55 removed lines, every removed one replaced by its tap-flow equivalent), no `skip` / `fixme` was added, and the `entry-protection` change replaces a stale hard-coded "0 MP" by the printed `startMP` from `MOSJES` while adding stricter preconditions (the spec was red at baseline on that line).

## Known Gaps (accepted by Gandalf, not failures of this phase)

1. **`tests/ui/cards/hand-animation-perf.spec.js` is red.** My run: p50 33.3 ms, p95 50.1 ms (limit 25), 75 of 97 frames over 25 ms, 31 over 40 ms. Same p95 as Phase 62's measurement; test untouched (D-01); Gandalf judges the hover feel on his own GPU. (`_perf.out`, an untracked file the spec rewrites, was overwritten by my run.)
2. **`tests/ui/quest-threshold-label.spec.js` (3 tests) and `tests/ui/simulation/binti-creator.spec.js` (1 test) are stale V4-era specs.** Both red in my run: the first waits 5 s for a V4 Personal Quest "button" inside `#piecies-player` that 2.0 never renders; the second waits for the V4 "1st FOOD" discard modal (`binti-creator.spec.js` only had its ability trigger moved to `abilityByTap` in 63-06; the V4 modal step is what fails). Recorded as KNOWN GAP in 63-06 / 63-08.
3. **Below ~1000 px window height the three rows cannot fit above the hand.** My measurement at 1280x800: player row bottom 568 vs hand top 504, a 64 px overlap (no horizontal page scroll). `place-play` still passes there (Activate chip hit-tested), the tray, strip and toast clear the hand. Phase 65 owns the small / phone layout.
4. **On a touch-only (`hover: none`) device the hand is not sunk.** Evidence check: in a hasTouch context with one card in hand, `elementFromPoint` at 20% / 60% of my own Mosje tile returns `.hand-strip` (covered). `tap-only-turn` keeps the hand empty until it taps the Place card and says so in its header. Phase 65 (phone hand).
5. **The opponent chip and name always read "BOT"** (human opponents are Phase 64).
6. **Board-tile tier look** is Phase 66 (Gandalf's call).

## Human Verification Required

### 1. Visual sign-off of the new board
**Test:** Open the screenshots listed in the frontmatter (and `tests/ui/screenshots/board-2-0/final-board.png`).
**Expected:** The board looks right and matches Gandalf's mock-up idea.
**Why human:** Taste and layout quality.

### 2. The open UI-SPEC points
**Test:** Decide the five points in the frontmatter.
**Expected:** Each accepted or changed.
**Why human:** Product decisions.

### 3. One real turn with the mouse
**Test:** Play a turn on the real screen.
**Expected:** The tap flow is clear and nothing is in the way.
**Why human:** Feel.

### 4. Hand-hover overlay
**Test:** Hover a hand card at 1920x1080.
**Expected:** Decide whether the raised card and the dock overlay are fine as a hover-only extra.
**Why human:** Design call.

## Gaps Summary

No blocking gaps. All four ROADMAP criteria, the four Mobile-ready rules, UI-01, UI-02, UI-03 and UI-05 are met in the code that runs the game, at 1920x1080 and larger. What remains is Gandalf's visual sign-off, the open UI-SPEC points, and the accepted Known Gaps (Phase 65 owns the small-height and touch-only hand cases, Phase 66 the tile tier look, Phase 64 human opponents).

Housekeeping for the orchestrator: `.planning/REQUIREMENTS.md` has the uncommitted UI-01 / UI-02 / UI-03 / UI-05 ticks, and `ROADMAP.md` still shows Phase 63 and its eight plans unticked in the working tree; I touched neither and committed nothing. Cleaned up: `pw-63v.tmp.config.js` deleted, the http-server I started on :5500 stopped (nothing listens), no worktree created. Left alone: `pw-board.tmp.config.js` and `_perf.out` (not mine), `test-results/` (git-ignored), the screenshots under `tests/ui/screenshots/board-2-0/` (git-ignored, regenerated by my run), and my scratch scripts and shots under the session scratchpad.

---

_Verified: 2026-10-25_
_Verifier: Claude (gsd-verifier)_
