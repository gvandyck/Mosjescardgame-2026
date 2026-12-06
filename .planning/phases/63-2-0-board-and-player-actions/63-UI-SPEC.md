---
phase: 63
slug: 2-0-board-and-player-actions
status: ready
shadcn_initialized: false
preset: not applicable
created: 2026-10-23
---

# Phase 63 — UI Design Contract: 2.0 Board and Player Actions

> Visual and interaction contract for the board. Written inline from `63-CONTEXT.md` (D-01..D-22), Phase 7 §A3/A7/A8 and the current board code (no researcher/checker agent, cheap Obby process; self-checked at the bottom). Judged at **1920×1080 or larger**. Tile size, hand size and the right-hand hover dock are fixed by 62-CONTEXT and are not redesigned here. Everything new is sized from ONE board token and never positioned in hard pixels (Mobile-ready rule b).

## Design System

| Property | Value |
|----------|-------|
| Tool | none: vanilla JS + CSS, `.js` only, one function per file in `src/ui/` (board pieces in a new `src/ui/board/` folder), styles in new small files (`styles/board-2-0.css`, `styles/board-actions.css`) |
| Component library | none; the generic option modal (`showOptionSelect`) is reused for pickers and prompts (CLAUDE.md "build once, reuse") |
| Icons | inline SVG only (crystal gem, sparkle, shield, sleep, check, swords) |
| Fonts | Sora 600/700/800 (buttons, numbers, labels), DM Sans 400/600/700 (strip text, toasts); local `assets/fonts/*.woff2` |
| Board token | `--bu = var(--field-tile-w) / 240` (one board unit). Strips, tray, crystals, badges, banners are `calc(N * var(--bu))`. `--field-tile-w/h` keep their current formula, extended by `--crystal-col` (64 ref px) and `--field-slots` = 7, or 8 while either player's Welloe pile has cards (both rows use the same value so tiles stay equal) |
| Tap floor | every control (buttons, tray chips, End Turn, Confirm/Cancel, pile buttons, badge hit areas) is `min-width/min-height: 44px` and does NOT shrink with `--bu` (Mobile-ready rule d) |

## Board geometry (1920×1080 reference)

Top to bottom. Heights are budgets, not magic numbers: the invariant is that **no row, strip, tray or banner overlaps the visible part of the hand** and the tile stays at least 150 px high (U12 asserts geometry at 1920×1080, 1920×1200 and 2560×1440).

| Zone | Height | Content |
|------|--------|---------|
| Top bar | 56 | turn label · How to Win · Battle Log only (Attack, Quest, End Turn and the Place name leave it, D-07) |
| **Status strip** | 44, always reserved | the one message slot, see "Status strip". Empty = transparent, so nothing jumps |
| Opponent zone | name 22 + row ~172 | crystals · 2 Mosje slots · 3 Piecie slots · deck · discard · [Welloe] |
| Middle strip | row ~172 + stack edge 21 | Place tile (left) · 3 Quest tiles on stacks (centre) · End Turn (right) |
| Player zone | name 22 + row ~172 | same order as the opponent row (not mirrored) |
| Hand | peek only (~300–330) | as built (150%, sunk 47%); the board reserves this height as space, the hand never overlaps a row |

- **Rows always draw 5 slot outlines** (2 Mosje + 3 Piecie, dashed `rgba(255,255,255,.18)`, radius like the tile) even when empty, so the row width is constant (U12: "3 slots + 2 Mosjes per row"). A face-down Piecie shows the card back. Empty slots are inert.
- Piles sit at the right end of the row, in this order: **deck, discard, Welloe (only when it has cards)**. Each pile is a tile-sized button with a count badge. Deck: card back stack. Discard: top card. Welloe: dark violet back with "WELLOE". Tapping discard or Welloe opens the existing list modal; cards in it are tappable and open the preview (cherry-pick of `ui/graveyard-clickable-cards`, D-14).
- When the first Welloe card arrives `--field-slots` goes 7 → 8 and every tile shrinks once (about 237 → 207 px wide). Accepted (D-13); a 200 ms width transition is allowed but optional.
- Middle strip is a 3-column grid `var(--field-tile-w) 1fr auto`: the Place tile aligns with the first tile column, End Turn with the last, the 3 Quest tiles are centred in the middle column with a `calc(12 * var(--bu))` gap.
- Horizontal overflow below 1920 keeps today's behaviour (row drag-scrolls, `board-row-scroll` spec); the status strip, End Turn and the tray are NOT inside the scrolling row.

## Components

### Energy crystals (UI-02, spec U1)
- 6 gems in a **vertical column** at the left end of the row, vertically centred on the row, then the number "4/6" (Sora 800, `18 * var(--bu)` min 14px) under the column. Gem `22 × 26` ref px, gap 4. Column width `--crystal-col` = 64.
- States: **full** (bright `--energy`), **empty** (1 px outline `rgba(125,211,252,.45)` + fill `rgba(125,211,252,.12)`), **spend-preview** (full gem with an amber ring and the number shows "4/6 → 1/6"). Preview shows while a hand card, a tray Ability/Activate chip or the play-confirm for a Snelle/Place is hovered or focused.
- Motion: gain fills a gem from the bottom in 300 ms (staggered 60 ms); payment fades the spent gems out in 250 ms. `prefers-reduced-motion`: no motion, state changes instantly.
- Source of truth is `state.players[id].energy`; the DOM exposes `data-energy`, `data-energy-max="6"` and per-gem `data-crystal="full|empty|spend"`. Cap at 6 is visible (never a 7th gem).

### Status strip (one message slot, D-04/D-17/D-19)
Fixed 44 high, full board width, radius 10, bg `rgba(5,5,5,.82)`, 1 px border `rgba(255,255,255,.14)`, text DM Sans 15/600 white. Exactly one message at a time, highest priority wins:

| Priority | Kind (`data-status-kind`) | Copy | Buttons |
|----------|--------------------------|------|---------|
| 1 | `choose-target` | "Choose a target for {Mosje} (Power {n})" | Cancel |
| 1 | `preview` | "{Attacker} hits {Target}: −{n} MP (leaves {m})" | **Confirm** (primary, rose) · Cancel |
| 1 | `choose-quest` | "Choose a Quest for {Mosje}" | Cancel |
| 2 | `cooldown` | "Cooldown turn: you can only place face-down Piecies" | none |
| 3 | `hold` | "{Mosje} is at Level 3: {Player} wins at the start of their next turn" | none |
| 4 | `bot-turn` | "{Bot}'s turn" | none |

No information is lost when a lower message is hidden: hold also shows as the tile's gold glow + chip, cooldown also shows as greyed controls with a reason on tap.

### Action tray (D-03, UI-05)
- Appears when an own card is tapped on your turn: a rounded bar of chips directly **above the selected tile**, centred on it, clamped to the board edges (flips below the tile only if there is no room above, which does not happen for the player row at 1080). It sits in the gap between the Quest row and the player row, above tiles and below modals.
- Chips are `min 88 × 44`, Sora 800 13 uppercase, tracking .08em, dark `rgba(5,5,5,.88)` with a 1 px white-20% border; the selected-state glow colour is white/ice (not gold, gold is the hold glow).
  - Mosje: **Attack · Quest · Ability · Details** ("Ability" chip reads "Ability · N Energy" when it costs Energy; the Mosje's real ability name is in the Details view and the hover dock).
  - Piecie: **Activate · N Energy · Details**. Place: **Details**.
- A chip that cannot be used stays tappable (`aria-disabled="true"`, never the `disabled` attribute), is dimmed to .45, and a tap shows the reason in a toast. So hover is never the only way to read a reason.
- Choosing Attack or Quest hides the tray and hands over to the status strip (Cancel lives there). Tray also closes on: tapping the selected card again, tapping empty felt, `Esc`, turn end.
- Selection look: the tile lifts 6 ref px, white ring `0 0 0 2px #fff` + soft white glow. Only one card selected at a time.

### Targeting and Quest choosing (D-04, D-05, D-06)
- **Attack:** valid enemy Mosjes get a rose glow (`#FB7185`, 2 px ring + 16 ref px soft glow, slow pulse); every other tile on the table dims to .6; invalid enemy Mosjes dim to .45 with their reason badge ("Fresh", "Protected", "Sideways" is allowed as a target, no badge needed). Tap a valid target → `preview` (target keeps the ring + a "−20" floating chip over its MP box, nothing else changes). **Confirm** or tapping the same target again resolves through the existing engine path (`attackMosje`, `settleReactions`). Tapping another valid target switches the preview. Tapping an invalid target shows its reason toast. Tapping empty felt, Cancel or `Esc` cancels the whole attack.
- **Quest:** the 3 Quest tiles glow in **their own stack colour** (orange / teal / magenta); unattemptable ones dim to .45 with a badge ("Can't pay", "Locked", "Acted") and a reason toast. Tapping a glowing tile opens the existing cost / dice picker (`pickQuestChoices`, cancellable); the roll result and post-roll picks stay modals.
- **Toast** (reasons, errors): bottom of the status-strip area, DM Sans 14/600, auto-dismiss 3 s, tap to dismiss, one at a time, `role="status"`.

### Quest stacks (D-09, spec U5)
- Each of the 3 centre slots = the 2.0 Quest tile (62 builder) on a **visible stack**: two edge layers peek out below it (7 and 14 ref px, `rgba(5,5,5,.9)` with a 1 px border in the stack colour at 40%). The front edge strip carries the count: "11 left" (DM Sans 10/800, stack colour tint, right-aligned); an empty stack shows "Empty" and the tile slot shows the dashed outline.
- The 2 fail pips are filled from `state.questStacks[stack].tokens` (feed `failTokens` to the tile builder); the replaced Quest after a win or 2 fails animates in with a 250 ms slide-up.
- Tap = Quest attempt while `choose-quest` is active, otherwise the detail view. Hooks: `data-quest-stack`, `data-stack-count`, pips keep `data-cv1-pip`.

### Place tile and felt tint (D-08, D-10)
- Place tile on the left of the middle strip; no slot is used. An **owner chip** at the tile's top-right: "YOU · 2 turns" / "BOT · 1 turn" (DM Sans 10/800 on `rgba(5,5,5,.82)`, 18 high). Nothing active → a dashed tile outline with "No Place in play".
- Felt tint: the existing `.page--game.place-active .bg-noise::after` in `styles/table.css` stays, but its colour becomes a token `--place-tint` set by `main.js` from the active Place's `goodFor`: exactly one stack → that stack colour (`#C2410C` / `#0E7490` / `#A21CAF`), none or several → warm `#B45309`. Same shape as today (centre 15% → 40% 5% → transparent at 70%), 600 ms fade in/out. It must never lower text contrast: strips, chips and tray carry their own dark backgrounds.

### End Turn (D-11)
- Right end of the middle strip, a `min 160 × 56` primary button (existing blue primary), Sora 800 16 uppercase "End Turn". **Keep the element id `btn-end-turn`.** Under the label, a small hint "N actions left" (DM Sans 11/700) when N ≥ 1, counting Mosjes that can still attack or Quest.
- If N ≥ 1 on tap: confirm modal (generic option modal) "A Mosje can still act: end turn anyway?" with two ≥ 56 px buttons **End turn** / **Keep playing**. N = 0: no prompt. Disabled (greyed, reason on tap) when it is not your turn or the game is over.

### Tile states (D-15..D-18, spec U3/U4/U10)
All badges are a pill `18 * var(--bu)` high with an inline SVG icon + word (DM Sans 10/800, tracking .08em, min rendered 10px) at the tile's **top-right**; the hit area is extended to 44 × 44 with an invisible `::after`. Tap or hover → toast/tooltip with the full reason.

| State | Visual | Reason copy |
|-------|--------|-------------|
| Fresh | sparkle + "FRESH", white on dark pill | "Fresh: can't attack, can't be chosen by opponent cards, ignores Places" |
| Protected | shield + "PROTECTED", `#3D8EF5` icon/border | "Levelled up this turn: can't be attacked" |
| Sideways | tile rotated 90° and scaled by 176/240 (≈ 0.733) so it exactly fits the slot (visual ≈ 129 × 176), "SKIPS TURN" pill centred on it (upright text) | "Hit at Level 1: skips its next turn. Can still be attacked" |
| Level 3 hold | chip reads "LVL 3 · HOLD"; gold ring `0 0 0 2px #E8B94F` + glow `0 0 18px rgba(232,185,79,.55)`, 2.4 s slow pulse (static in reduced-motion) | status strip `hold` message |
| Tactician temp MP | MP box shows the temporary MP big (34 ref) and the real MP small (14 ref) under it, "real" tinted 70% | "Tactician set MP to {t} until end of turn (real {r})" |
| Acted (optional marker) | check icon + "ACTED", neutral pill | "Already acted this turn" |

Fresh and Protected badges appear/clear at the engine moments (Fresh until the owner's next turn start; Protected the turn a Mosje levelled up). Row height never changes for any state.

### Reaction prompt (D-20, spec U6)
Stays the generic option modal (`promptReaction`), restyled: bottom-aligned sheet on narrow screens, centred card on desktop, option rows `min-height 56`. Content: title "Reaction"; a context line for attack moments "{Attacker} attacks {Target}: −{n} MP"; one row per eligible Snelle or reroll "{Name} · N Energy" with its description; last row **No reaction** (replaces "Pass"). No hover, no timers, no `allowCancel`.

## Interaction state machine (player turn)

`idle` → tap own card → `selected` (tray) → Attack → `choose-target` → tap target → `preview` → Confirm → engine resolves (reaction windows, settle) → `idle`. `selected` → Quest → `choose-quest` → tap Quest tile → picker modal → roll modal → `idle`. `selected` → Ability/Activate → existing flows (`runMosjeAbilityFlow`, `handleActivatePiecie`) → `idle`. From any non-modal state: `Esc`, Cancel, empty felt → `idle`. On the bot's turn: only detail views and piles work; the strip shows `bot-turn`. Hand play (cards, Snelle, Place) stays as built; Phase 65 owns hand gestures.

## Typography

| Role | Size | Weight | Line height |
|------|------|--------|-------------|
| Strip / toast text | 15 / 14 | DM Sans 600 | 1.3 |
| Button / chip | 13–16 | Sora 800, uppercase, tracking .08em | 1 |
| Crystal count | 18 (min 14) | Sora 800 | 1 |
| Badge / owner chip / stack count | 10 (never below 10) | DM Sans 800, tracking .08em | 1 |
| Player name | existing board header (0.68rem Sora, tracking .2em) | unchanged | |

2 families, 4 sizes in use for chrome (10, 13–16 buttons, 14–15 text, 18 numbers). Phone legibility of the 10 px labels is solved by tap-to-read, not by bigger text (Phase 65 may rescale).

## Color

| Role | Value | Usage |
|------|-------|-------|
| Felt (dominant) | `#161e2a` (`--table-felt`) | board background, unchanged |
| Chrome surface | `rgba(5,5,5,.82)` + 1 px `rgba(255,255,255,.14)` | strip, tray, chips, toasts, badges, owner chip |
| Text | `#fff` | all chrome text (≥ 12:1 on the surface) |
| Energy | `#7DD3FC` (new token `--energy`) | filled crystals and the count only. Same hex as the V4 leftover `--snelle-red`; 2.0 Snelle is gold, so this does not clash on 2.0 screens |
| Selection | white ring + soft white glow | selected own card |
| Attack target | `#FB7185` | valid-target glow, Confirm button fill `#E11D48` (destructive action) |
| Quest target | the Quest's stack colour | valid Quest tile glow |
| Protected | `#3D8EF5` | Protected badge only |
| Hold | `#E8B94F` (`--mosje-gold`) | Level 3 ring, glow, strip border |
| Place tint | stack colour or `#B45309` | felt wash only |

Accent is reserved for: Confirm, End Turn (existing blue primary), target glows. Never for body text. Type colours (Fighting/Digital/Artistic, Piecie, Snelle, Place) keep their Phase 62 meaning.

## Copywriting Contract

| Element | Copy |
|---------|------|
| Tray | `Attack` · `Quest` · `Ability · N Energy` · `Activate · N Energy` · `Details` |
| Choose target | "Choose a target for {Mosje} (Power {n})" |
| Preview | "{Attacker} hits {Target}: −{n} MP (leaves {m})"; Power 0: "{Attacker} has 0 Power: no effect" |
| Choose Quest | "Choose a Quest for {Mosje}" |
| Buttons | `Confirm` · `Cancel` · `End Turn` · `End turn` / `Keep playing` · `No reaction` |
| Short badges | `FRESH` · `PROTECTED` · `SKIPS TURN` · `ACTED` · `Can't pay` · `Locked` · `No Energy` |
| Reasons (toast) | reuse engine strings where they exist (`canMosjeTakeAction`, `checkQuestCondition`, `isValidAttackTarget`); otherwise: "Fresh Mosjes can't be attacked", "Level-up protected: can't be attacked this turn", "Already acted this turn", "Not enough Energy (need {n})", "Cannot pay: {costText}" |
| Cooldown | "Cooldown turn: you can only place face-down Piecies" |
| Hold | "{Mosje} is at Level 3: {Player} wins at the start of their next turn" |
| Place | owner chip "YOU · 2 turns"; empty "No Place in play" |
| Quest stack | "11 left" / "Empty" |
| Energy | visible "4/6"; aria-label "Energy 4 of 6" |
| End Turn hint / confirm | "2 actions left" / "A Mosje can still act: end turn anyway?" |
| Bot turn | "{Bot}'s turn" |
| Empty / error | no empty states beyond the dashed slots; engine errors surface as the toast with the engine message |

## Test hooks (contract between builders and U1–U12 / A10)

Keep `#btn-end-turn`, `#quest-stacks`, `.mosje-card--owned`, `.mosje-card--opponent`. New: `data-board`, `data-zone="opponent|middle|player"`, `data-slot-kind="mosje|piecie|pile"`, `data-energy`, `data-energy-max`, `data-crystal="full|empty|spend"`, `data-action-tray`, `data-action="attack|quest|ability|activate|details"` + `aria-disabled`, `data-status-strip` + `data-status-kind`, `data-confirm`, `data-cancel`, `data-target="valid|invalid"` + `data-reason`, `data-quest-stack` + `data-stack-count`, `data-place-owner`, `data-badge="fresh|protected|sideways|hold|acted"`, `data-actions-left`, `data-pile="deck|discard|welloe"` + `data-count`. Existing `attackViaUi` / `questViaUi` helpers are rewritten to the tap flow (never weakened). Playwright: headless, 1920×1080 (plus the 3 geometry sizes for U12), DOM/geometry assertions + saved screenshots, no pixel baselines. Geometry checks: no overlap between tray / strip / rows / hand; every control ≥ 44 × 44; tile ≥ 150 px high.

## Registry Safety

Not applicable: no component registry or third-party UI code; fonts are local files already in `assets/fonts/`.

## Checker Sign-Off

Self-checked 2026-10-23 (the ui-checker agent was skipped under the cheap Obby process):

- [x] Copywriting: every string comes from CONTEXT.md D-04..D-20, Phase 7 §A3/A7 or an existing engine/flow message
- [x] Visuals: one geometry table, one component per decision, one state machine; all four ROADMAP criteria are covered (layout, crystals, tile states, actions + cooldown)
- [x] Color: 1 new token (`--energy`), existing felt/chrome, glow roles are distinct (white select, rose attack, stack-colour Quest, gold hold, blue protected)
- [x] Typography: 2 families, chrome sizes 10 / 13–16 / 14–15 / 18, never below 10 px
- [x] Spacing: one board token `--bu`, tap floor 44 px independent of it, vertical budget given with an invariant (never overlaps the hand)
- [x] Registry safety: n/a

**Approval:** pending Gandalf (read at plan time; open points: (1) Energy colour sky-blue `#7DD3FC`, (2) optional "ACTED" badge, (3) empty slots always drawn so rows keep one width, (4) tiles shrink once when the first Welloe card arrives, (5) status strip shows one message by priority)
