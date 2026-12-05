# Phase 63: 2.0 Board and Player Actions - Context

**Gathered:** 2026-10-23
**Status:** Ready for planning (next: /gsd-ui-phase 63, then /gsd-plan-phase 63)

<domain>
## Phase Boundary

A human player can play every part of a 2.0 turn on the 2.0 board at 1920x1080. Requirements UI-01, UI-02, UI-03, UI-05; the 4 ROADMAP success criteria are the scope: (1) one row of 3 Piecie slots + 2 Mosjes per player, Place / 3 Quests with stacks and fail tokens / End Turn in the middle, hand at the bottom; (2) 6 Energy crystals per player; (3) field Mosje tiles with Power / LVL chip / MP, sideways, Fresh and Protected badges, "LVL 3 · HOLD", Tactician temp MP; (4) attack, Quest, Place, reaction prompts and the cooldown banner.

Tests to add: U1-U10 and U12 (plus the A10 badge / level-row screenshots on the live board). U11 is Phase 64.

Out of scope (other phases): lobby, full games, sim, deploy = 64; phone layout, swipes, long-press = 65; board-tile tier look = a last UI finishing-touches phase (see Deferred).

</domain>

<decisions>
## Implementation Decisions

### Phase 62 open items (answered by Gandalf 2026-10-23; do not re-ask)
- **D-01:** `hand-animation-perf` stays a KNOWN GAP (headless software rendering; Gandalf judges hover feel on his own GPU). No blur change, test untouched. Quest colour stays on art window / pill / tile with a near-black body. The 7 empty Quest bands, the hover panel overlaying the end of the hand, the Bowie & Stormey clamp, dim level rows at .55 and no cost on Piecie/Snelle/Place tiles are all accepted. The A10 screenshot sign-off is still pending (not a blocker).

### Sizes (carried from 62-CONTEXT, do not re-ask)
- **D-02:** Every table card is one landscape 240x176 tile (about 207x152 with a full row). The hand is 150% size, sunk 47%. The board reserves the hand's visible height as space under it, and the hover dock on the right stays. Judge at 1920x1080 or larger.

### Attack and Quest controls (tap-first; Gandalf: "decide for me, mobile friendly, think as a UX/UI designer")
- **D-03:** One tap pattern for every own card. Tapping your own card on your turn selects it (it lifts and glows) and opens an **action tray** next to it, above the hand, with buttons of at least 44 px. Mosje tray: **Attack · Quest · Ability · Details**. Piecie tray: **Activate · Details**. Place tray: **Details**. An action that cannot be used is greyed with its reason. Tapping an opponent's card, or your own card when nothing is being chosen, opens the detail view as today. No hover and no long-press is needed (long-press and swipes are Phase 65).
- **D-04:** **Attack.** After Attack, valid enemy Mosjes glow; invalid ones dim with an always-visible badge ("Fresh", "Protected"). Tapping a glowing target shows a one-line preview in a banner at the top of the board ("Alyssa hits Youri: -20 MP, leaves 30"). **Confirm** (or tapping the target again) resolves it through the existing engine path (`attackMosje`, reaction settle). Cancel = a Cancel button or tapping empty felt.
- **D-05:** **Quest.** After Quest in the tray, the 3 Quest tiles in the middle glow or dim with the reason (needs a Piecie, cannot pay, ...). Tapping a glowing tile opens the existing cost / dice picker (`pickQuestChoices`, cancellable). The roll result and the post-roll picks stay modals.
- **D-06:** **Why unavailable.** Short always-visible badge on the dimmed thing ("Fresh", "Protected", "Cannot pay"); tapping it shows the full reason in a small toast; hover shows it too. Hover is never the only way.
- **D-07:** Attack, Quest, End Turn and the Place name leave the top bar; it keeps the turn label, How to Win and Battle Log. `runAttackFlow` / `runQuestFlow` / `pickActingMosje` logic is reused (the new tray and targeting call the same engine functions and `settleReactions`). The existing specs (`attackViaUi`, `questViaUi`, `attack-and-quest-2-0`, `piecie-activate-headless`, `cardv1-activate-btn`) are rewritten to the new taps, never weakened.

### Middle strip
- **D-08:** Layout: the Place tile on the left (with its owner's name and "N turns active"; a Place takes no slot, handoff §2f), the 3 Quest tiles in the centre, **End Turn** on the right.
- **D-09:** Quests are the 2.0 Quest tile on a **visible stack**: a couple of card edges peeking out behind it and a count badge ("11 left"). The 2 fail pips fill from engine state (`state.questStacks[stack].tokens`, wired into the tile's `failTokens`). Replaced Quest after a win or 2 fails shows the next card.
- **D-10:** **Place-coloured felt** (Gandalf's mock-up idea, "yes"): a subtle colour wash on the felt while a Place is active, fading in on play and out on destroy. Colour is derived from the Place's `goodFor` stack colour (orange / teal / purple); a Place good for several or none gets a neutral warm tone. No new data field.
- **D-11:** **End Turn** asks "A Mosje can still act: end turn anyway?" (big buttons) only when a Mosje can still attack or Quest; no prompt when nothing useful is left. The button shows a small count hint ("2 actions left").

### Energy crystals and piles
- **D-12:** 6 Energy crystals per player at the **left end of each player's row** (next to their name), plus a "4/6" number. They fill each turn, drop with a short animation on payment and cap at 6. Picking or hovering a hand card dims the crystals it would spend (payment preview). Mine sits just above my hand, the opponent's top-left.
- **D-13:** Piles at the right end of each row: deck and discard always; the **Welloe pile only when it has cards**, with a count (engine `state.players[id].welloePile`). A normal row is 2 Mosjes + 3 Piecie slots + 2 piles = 7 tiles.
- **D-14:** Cherry-pick `ui/graveyard-clickable-cards` (commit 748d44e, +82 lines: tapping a card in the discard list opens its preview, plus `tests/ui/graveyard-card-preview.spec.js`). The planner folds it into the piles plan and updates its spec to the 2.0 board.

### Tile states and prompts
- **D-15:** **Fresh** and **Protected** badges (Phase 7 A3) are always visible as a small icon + word at the top-right of the tile; hover or tap gives the full reason. They show and clear at the right times (Fresh until the owner's next turn start, Protected the turn a Mosje levelled up).
- **D-16:** **Sideways** (getemt at Level 1): the tile is rotated 90 degrees and scaled to fit its slot exactly, so the row never changes height. A "skips a turn" badge. The hover dock and detail view show it large.
- **D-17:** **Level 3**: the LVL chip reads "LVL 3 · HOLD", the tile gets a gold glow, and a slim board banner says "<Mosje> is at Level 3: <player> wins at the start of their next turn" while any Mosje is on hold.
- **D-18:** **Tactician**: the MP box shows the temporary MP big and the real MP small under it (the face builders already accept `tempMp`; wire the live value from the board).
- **D-19:** **Cooldown turn**: a persistent strip across the board for the whole cooldown turn ("Cooldown turn: you can only place face-down Piecies"). Attack, Quest, Ability, Place and Snelle controls are greyed with the same reason on tap. Replaces today's one-time deck-out banner as the blocking message (the recycle notice may stay).
- **D-20:** **Reaction prompts** stay modals (`promptReaction`) but are restyled mobile-ready: the incoming attack (attacker -> target, damage preview), the eligible reactions with their Energy cost, and "No reaction", all as big buttons. No hover.

### Mobile-ready rules (from ROADMAP Phase 63, mandatory)
- **D-21:** (a) every player action (attack, Quest, Place, Activate, End Turn, reaction answers) is reachable by click/tap; hover dock and hover zoom are extras. (b) The board lays out on ONE scalable root with size tokens, no hard-pixel positions. (c) The hand never covers an action control; this also fixes the Phase 57 known gap (hand overlay covers the Piecie Activate button at 1280 wide, `place-play` spec). (d) Interactive controls are at least 44 px at the scale where they would show on a phone. Phone layout and gestures are Phase 65.

### How we work (STATE.md, Gandalf's calls)
- **D-22:** Cheapest process: no research agent, no plan-checker; planner writes short research; **sonnet executors, one plan at a time** on the main tree; one-line updates; phase verifier at the end. Executor prompts say: branch `obby-2.0`, no push by the agent, no `/_archive/`, never `npm run test:sim`, Playwright HEADLESS ONLY via a temporary config (never the default "visual" project), test at 1920x1080, run only specs for touched code (full card suite only in the phase's last plan), no probe files in `tests/`, helpers in `tests/helpers/*.js`, never weaken tests (KNOWN GAP + later phase instead), `node --check` each UI file separately, SUMMARY at most 15 lines, commits end with the Co-Authored-By line.

### Claude's Discretion
- Exact pixel spacing, animation timings and easing for crystals, the tray, glow and the felt tint; icon shapes for Fresh / Protected; the tray's exact anchor and flip rules near screen edges.
- Whether the Mosje Ability button also lives only in the tray (preferred) or keeps a tile button where a spec depends on it, as long as it stays click/tap reachable.
- Plan split and order (suggested: layout shell + hand clearance, crystals + piles + graveyard, Quest stacks + Place + felt, tile states, action tray + attack + Quest flows, End Turn + cooldown + reaction prompts, then the U-spec sweep). Small one-function `.js` files, per CLAUDE.md.
- Test mapping for U1-U10, U12 and the A10 live-board badge screenshots; new test hooks only behind `testMode=true`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Spec (the Card List wins over phase docs)
- `docs/obby-2.0/Obby Card Game 2.0 - Claude Code Handoff.md` §2c-2g (turn, attack, Quests, table, Fresh, Place, Welloe pile), §4 (board layout), §6c (U1-U12 specs)
- `docs/obby-2.0/Obby Card Game 2.0 - Phase 7 Card Frames and Art.md` §A3 (field tile, badges, sideways, Tactician), §A7 (Quest), §A8 (board pieces), §A10 (frame tests)
- `docs/obby-2.0/Obby Card Game 2.0 - Card List.md` (texts, Rulings section)
- `docs/obby-2.0/README.md` (working rules)

### Planning
- `.planning/ROADMAP.md` Phase 63 entry (4 success criteria, tests, Mobile-ready rules a-d) and Phase 64 "Known gap from Phase 57"
- `.planning/REQUIREMENTS.md` UI-01, UI-02, UI-03, UI-05
- `.planning/STATE.md` ("RESUME HERE", "How we work")
- `.planning/phases/62-2-0-card-faces/62-CONTEXT.md` (sizes, hover dock, deferred badges) and `62-VERIFICATION.md` (Deferred Items: Fresh/Protected tests, live Quest pips, Tactician temp MP)
- `.planning/phases/65-mobile-play-touch-ux-and-phone-layout-for-the-2-0-game/` (what Phase 65 builds on this board)

### Existing UI design
- `docs/arena-ui.md`, `docs/developer-handoff.md` ("Card faces (Phase 62)" section)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/ui/actions/runAttackFlow.js`, `runQuestFlow.js`, `pickActingMosje.js`, `pickQuestChoices.js`, `promptReaction.js`, `settleReactions.js`, `settlePendingChoice.js`, `legalCostChoices.js`: the full engine-facing flows already exist (modal pickers today). The new tray and targeting reuse their engine calls (`attackMosje`, `isValidAttackTarget`, `rollQuestAttempt`, `resolveQuestAttempt`, `checkQuestCondition`).
- `src/ui/cardV1/` 2.0 faces and field tiles (`buildFieldTile`, `buildFieldTileStats` with Quest pips reading `card.failTokens ?? card.tokens`; face builders accept `tempMp`, `level`, `power`, `mp`).
- `src/engine/turn/isCooldownBlocked.js`, `engine/fresh/isFresh.js`, `state.players[id].energy`, `state.questStacks[stack]` (`faceUp`, `tokens`), `welloePile` in `gameState.js`.
- `showDeckOutBanner` / `pulseDiscardPile` (actionAnimations.js), `cardSpotlight.js`, `hoverZoom.js` (right-hand dock), `modalManager.js` (`showOptionSelect`, detail modals).
- Test hooks (`window.__testHooks`: `setMosjeOnField`, `setHand`, `setEnergy`, `setQuestFaceUp`, `setNextDice`, `clearEntryProtection`, `getGameState`) and helpers in `tests/ui/helpers.js`.

### Established Patterns
- `boardRenderer.js` (671 lines) builds `board-zone--opponent`, `quest-stacks`, `board-zone--player` as V4 HTML; `styles/arena.css` sizes tiles from `--field-tile-w/h` and `--field-slots`; `styles/table.css` paints the felt. `main.js` `renderFromState` owns button enabling and the top bar (`btn-attack`, `btn-quest`, `btn-end-turn`, `topbar-place`) in `game.html`.
- Spec builder (data -> spec) separate from the HTML builder; one function per file; pure data in `src/data`.

### Integration Points
- `main.js` `runMosjeAction`, `renderFromState`, `handlePlayCard`, `handleActivatePiecie`, `handleUseAbility`; `boardRenderer.renderBoard(...)`; `renderQuestStacks.js` (still a text widget, replaced by Quest tiles on stacks); `toBoardViewModel` (main.js ~1818) feeds energy and live Mosje fields.
- Existing specs to rewrite or extend: `attack-and-quest-2-0.spec.js`, `place-play.spec.js`, `snelle-reaction.spec.js`, `turn-flow-2-0.spec.js`, `entry-protection.spec.js`, `piecie-activate-headless.spec.js`, `cards/cardv1-board.spec.js`, `cards/cardv1-activate-btn.spec.js`, `hover-dock.spec.js`, `board-row-scroll.spec.js`.

</code_context>

<specifics>
## Specific Ideas

- "Think as a UX/UI designer": one consistent tap model, big targets, no hover-only information, accidental taps made safe (attack Confirm, End Turn confirm only when something useful is left).
- Visual truth for the layout: the mock-up "0c · Alyssa with Power + Energie" (Board & Combat canvas) and the board mockups linked in Handoff §4. The Place-coloured felt is Gandalf's own mock-up idea.

</specifics>

<deferred>
## Deferred Ideas

- **Board-tile tier look** (Gandalf, 2026-10-23: "only the hand for now, the field we touch up in a last UI finishing-touches phase"): tier 1-3 tiles as a picture in a bordered window, tier 4 full-bleed with a tier-coloured edge, tier 5 with the foil shimmer. Today every tile is the same landscape picture tile and the 5 tiers show only on the hand, hover dock and detail faces. To be added as a last roadmap phase after Phase 65 ("UI finishing touches").
- Long-press for detail, swipes, phone layout: Phase 65.
- Art for cards still on gradient placeholders (most Piecies, many Snelle, a few Places and Mosjes): Gandalf's side, Phase 7 section B list.
- `deck-builder.js` still enforces the V4 `RARITY_COPY_LIMITS`: Phase 64 (hidden in slice A).
- Real-GPU judgement of the hover animation (`hand-animation-perf` KNOWN GAP): Gandalf, ongoing.

### Reviewed Todos (not folded)
Seven pending todos matched on keywords only (V4 / old-engine card-text reconciliations: Bulldozer comeback, ability-text audits, remaining synergies, The Void, Dierenasiel, place_skiffa flake). None concerns the 2.0 board; not folded.

</deferred>

---

*Phase: 63-2.0 Board and Player Actions*
*Context gathered: 2026-10-23*
