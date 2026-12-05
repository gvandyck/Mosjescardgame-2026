# Obby Card Game 2.0 — Board redesign (Option B) + card tiers: handoff for Claude Code

Owner: Gandalf. Written 29 Oct 2026. This package is the single source for the 2.0 board and card-tier work.

**Why "2.0":** the core loop was rebuilt. MP is no longer spent; there are now three numbers (Energy, Power, MP), attacking (taksen) and getemt, and a new field structure. Everything below assumes the 2.0 rules (section 1).

## What is in this folder

| File | What it is |
|---|---|
| `HANDOFF-obby-2.0-board-and-tiers.md` | This document |
| `Obby Card Game 2.0 - Rules and Decisions.md` | The locked 2.0 rules (copy of the project doc, updated 29 Oct 2026) |
| `mockups/Arena.dc.html` | Desktop board mockup 1920×1080 (source) |
| `mockups/Phone.dc.html` | Phone board mockup 390×844 (source) |
| `mockups/Tiers.dc.html` | Board-tile tier ladder + every 2.0 state (source) |
| `../Card Tier Style Reference.md` + the PNG strips | Card frame spec (updated 29 Oct 2026) |
| `../PROMPT-mosje-tiers-4-5.md` | Detailed prompt for phase 1 |

The mockups are design-canvas files (`.dc.html`). They don't run on their own (they need the canvas runtime and its uploaded images), but **read their source for exact values**: every style string, size and colour is in there, and the `face()` function in the script block is a complete reference implementation of the 5-tier frame at any size (landscape tile and portrait card). Image URLs like `/_blob/…` map to the repo art: `assets/mosje-art/alyssa-fissa.jpg`, `coert-hawaiian-tech-savant.jpg`, `Gandoe The Unpredictable Wizard.jpeg`, `Michelle-Iron-Tuk.jpeg`, `assets/piecie-art/Broodje Döner.jpeg`, `Emergency Healings.jpeg`, `Te hard gaan.jpeg`, `assets/place-art/Place The Gym.jpeg`, `De box.jpeg`, and the wave pattern `assets/patterns/seigaiha.svg` (the mockup uses a small tiling version of it).

Live mockups (Gandalf can show them): https://claude.ai/artifact/VG3iSUiuYLu89HeMJtYzoq → page "Option B · MOSJES Arena": NOW (old board screenshot), NEW desktop, NEW phone, Board tiles · tier ladder + 2.0 states.

---

## 1. The 2.0 rules the UI must show (summary; full text in the rules doc)

- **Energy** (player): +1 at the start of every turn, unspent Energy carries over, max 6. Start with 2. Placing a card is free; **activating** costs Energy.
- **Power** (Mosje): an attack (**taksen**) makes the target lose MP equal to the attacker's Power. "This turn" boosts only.
- **MP** (Mosje): health and XP in one. 100 MP → next level, MP resets to 0. Win = reach Level 3 and hold it until the start of your next turn.
- **Getemt:** Level 2/3 at 0 MP → drop one level, back to 50 MP. Level 1 at 0 MP → card turns sideways and skips its next turn; hit again while sideways → Welloe pile (out).
- **One action per Mosje per turn:** taks OR Quest (or nothing).
- **Fresh Mosje:** can't attack and can't be taksed/destroyed until the start of its owner's next turn.
- **Field:** max 2 Mosjes + 3 Piecies per player; 1 Place and 3 face-up Quests (one per type) in the middle.
- **Piecies** are placed face-down for free and wait 1 turn before they can be activated. **Snelle** cards play from hand any time but need a free Piecie slot. **Place**: only 1 in play, can't be overwritten, only destroyed.
- Cards that give MP let you choose which of your Mosjes gets it (no "active Mosje").

## 2. Card rarity and frame tiers (ruled 29 Oct 2026 — do not re-open)

- **Every Mosje is ★★★★ or ★★★★★. Two-star (or one- or three-star) Mosjes must not exist** — not in the data, not in the renderer. ★★★★ = tier 4 (full art, no shine); ★★★★★ = tier 5 (full art + holo foil; the editor's `foil: true` flag can also give tier 5). Mosjes never use the boxed frame.
- Piecies, Snelle and Places: ★ to ★★★★★ (tiers 1–5). Quests: no rarity, always tier 1 in their stack colour.
- **Tier 3 simplified:** one thin (≈1.25u) rainbow outer ring only. **No** rainbow ring around the art window; the art window gets the same grey triple outline as tiers 1–2. Glow `0 0 24u rgba(255,190,120,.08)`.
- Rarity still drives copy limits and drop rates; Mosjes simply use the ★★★★ / ★★★★★ values.
- Full spec: `../Card Tier Style Reference.md`.

## 3. Board look — Option B ("Neon Arcade" table, real card frames)

Principle: **the table glows, the cards don't.** Cards keep their own tier frame (no outer outline, per the style reference); owner colour lives in the socket around each card.

| Token | Value |
|---|---|
| Table | `#07080f` + 48px grid lines `rgba(140,160,255,.055)` (1px, both directions) |
| Side tints | radial glow from the top edge in Bot colour (≈12 %), from the bottom edge in your colour (≈13 %) |
| Owner colour — you | `#3fd0ff` (cyan) |
| Owner colour — opponent / Bot | `#ff4d6d` (rose) |
| Fonts | Sora (UI, names, numbers) + DM Sans (body text) — same as the cards |
| Card type colours | from the style reference (Fighting `#C2410C`, Digital `#0E7490`, Artistic `#A21CAF`, Piecie `#15803D`, Place `#6D28D9`, Snelle `#A16207`) |
| Place buff accent | `#b79cff` text on chips, `#6D28D9` for the "+10" Power chip |
| Damage / taksen | `#ff4d6d` |
| Gold UI (How to Win, level-up) | `#ffc94d` |

**Layout (desktop 1920×1080, keep the current structure):** top bar 60px · Bot row · middle strip · your row · hand sunk at the bottom. Each player row: Energy column (88px) | 2 Mosje tiles | 3 Piecie tiles | deck | Welloe pile. Tiles 240×176, 12px gaps, first tile at x=140. Middle: Place tile | (empty column) | 3 Quest tiles | END TURN block. Row labels ("BOT", "GANDALF") sit above each row in the owner colour.

**Socket (every occupied slot):** `outline: 1px solid owner@32%; outline-offset: 5px; box-shadow: 0 16px 34px -12px owner@40%`. Hover → outline owner@75 %, lift `translateY(-6px)`. Selected attacker → `2px solid owner`. Valid target → `2px dashed #ff4d6d`. Empty slot → `1.5px dashed owner@35%` with a small label (`PIECIE SLOT`, `WELLOE PILE`).

**Top bar:** "MOSJES ARENA" (ARENA in cyan) · turn pill `YOU • MAIN PHASE` · centre: **race to Level 3** — three small squares per player (filled = reached), text `FIRST TO HOLD LVL 3 WINS` · right: `HOW TO WIN` (gold outline) and `BATTLE LOG` buttons.

**Energy column:** 6 hexagon crystals (22×24) stacked, filled from the bottom, owner colour + glow; empty `rgba(255,255,255,.08)`. Count under it (`4/6`). Own side only: a ghost crystal with `+1` for next turn. **Spend preview:** hovering a hand card (or a ready Piecie) with a cost turns the crystals that would be spent to owner@28 % and the label becomes `4/6 → 1/6`, sub-label `COST 3`.

**Deck pile:** stacked card backs (offset 4px/8px) + count chip in owner colour (your deck only, e.g. `26`). **Card back (proposal):** `#050505`, seigaiha at 12 %, soft white pinline, centred ring emblem with `OBBY`.

**END TURN:** angled cyan button (`clip-path` parallelogram), `END TURN` + `2 ACTIONS LEFT`, hint under it "Alyssa and Michelle can still taks or Quest". When an attacker is selected, a banner above it: `ALYSSA · CHOOSE A TARGET (POWER 20)` → on hovering a target `ALYSSA TAKST COERT · −20 MP`.

## 4. Board tiles (240×176) with tiers — proposal for Style Reference §6

Same 5-tier ladder as the cards, scaled to the landscape tile (unit `u = width / 240`). See `mockups/Tiers.dc.html`.

- **Tiers 1–3 (boxed, non-Mosje only):** art window inset `9u` left/right, `31u` top/bottom, radius 4u, grey triple outline; name top-left (Sora 800 15u); footer: type pill + tag (`PIECIE · FOOD`). Tier 1: white pinline (1px, 14 %, inset 4u). Tier 2: 2u ring in type colour (inset 3.5u). Tier 3: thin rainbow outer ring only (≈1.25u) + faint cosmos dots in the art.
- **Tiers 4–5 (full art, all Mosjes):** art inset 6u, top fade 64u, bottom fade 76u; name + subtitle over the top fade; footer over the bottom fade. Tier 5 adds holo wash + light sweep + 3 glints (animate only on hover; paused with reduced motion).
- **Lit diamonds** centred at the top (only lit ones drawn).
- **Mosje footer:** Power (left, with a `+10` chip when a Place buffs it) · `L1` chip in type colour · MP (right). **MP bar:** 3u bar along the bottom edge of the art window, white fill = MP %; a red segment shows a damage preview.
- **Quest tile (tier 1):** header `4+ NEED | name | two fail pips`; window = stack colour + tinted seigaiha + white die; footer `+50 WIN · FIGHTING QUEST pill · −30 LOSE`.
- **Phone sizes:** Mosjes 142×104, Piecies 118×86 (≈ the 120×88 target). Min font sizes keep text readable (names ≥11px).

## 5. Showing the 2.0 states (UI only — don't change rules)

Status chips hang **under** each slot (right-aligned, 13px below the edge, dark pill with coloured outline). Exact list:

| State | Where | Look |
|---|---|---|
| Ready to act | Your Mosjes that haven't acted | chip `READY` (owner colour) + a red `TAKSEN` button under the tile (left) |
| Choosing a target | Attacker | lifted, `2px` owner outline, chip `TAKSEN · PICK A TARGET`; button becomes `CANCEL` |
| Valid target | Opponent Mosjes (not fresh) | dashed red socket, chip `TARGET` |
| Damage preview | Hovered target | big `−20` over the art, MP number shows old (struck) + new in red, red segment on the MP bar |
| Fresh | Just-summoned Mosje | chip `FRESH · PROTECTED` with shield icon; not targetable |
| Getemt (Level 1) | Mosje at 0 MP | tile rotated 90°, desaturated, skips next turn |
| Level up | Mosje reaching 100 MP | gold socket, chip `LEVEL UP → L2` — make this the big moment (flash + sound) |
| Level drop | Getemt at L2/3 | chip `L2 → L1 · 50 MP` |
| Piecie waiting | Face-down Piecie placed this turn | card back + peek line (eye icon + name, owner only) + chip `WAITS 1 TURN` |
| Piecie ready | Face-up / activatable Piecie | chip `READY` |
| Place in play | Place tile | chip `YOU · 0 TURNS` (owner + turns in play) |
| Place effects | Affected cards | `+10` Power chip on buffed Mosjes; chip `THE GYM −10 MP / TURN` on drained Mosjes; chip `+1 DIE · THE GYM` on affected Quests |
| Quest stack | Quest tiles | chip `12 LEFT` |
| Can't play | Hand cards | small chip above the card with the reason: `PIECIE SLOTS FULL 3/3`, `NEEDS A FREE PIECIE SLOT`, `MOSJE SLOTS FULL 2/2`, `PLACE IN PLAY · DESTROY IT FIRST` |

**Found while mocking up:** in the test position from the screenshots (2 Mosjes, 3 Piecies, The Gym in play) **none of the 6 hand cards can be played** under the 2.0 rules, yet the current game offers Gandoe as playable (energy preview 4/6 → 1/6). Check the playability checks against rules 3, 8 and 9 and report what you find; don't silently change rules.

## 6. Hand and hover panel

- **Hand:** 6 real tier cards at exact 2:3 (desktop 280×420), fanned (±1.5° per step), sunk so only the top ~290px shows; hover lifts the card to fully visible with an owner-colour glow, and drives the Energy spend preview.
- **Hover/detail panel (docked right, x≈1530):** the real card at 360×540 (side labels `OBBY CARD GAME` visible at this size) + an info box: flavour text, rarity stars, `LIMIT 1 PER DECK` for ★★★★★, a one-line type reminder, and **context notes** in colour: Place buff/drain, fresh protection, "MP x / 100 to Level n · at 0 MP on Level 1 it is getemt", the taksen preview, why a hand card can't be played, "placed this turn: can be activated next turn for 2 Energy".

## 7. Phone (390×844) — the next step after desktop

Per side two lines: **line 1** = 2 Mosje tiles (142×104) + a small **side cell** (66px: Energy crystals 2×3, `4/6`, deck with count, Welloe pile); **line 2** = 3 Piecie tiles (118×86) full width. Middle: Place mini-tile (82×120) + 3 Quest mini-tiles (88×120). **Bottom bar** (80px): `Hand (6)` button (opens drawer) · Energy `4/6 · +1 NEXT TURN` · angled `END TURN / 2 ACTIONS LEFT`. **Hand drawer:** slides up behind the bar (420px; closed shows a 24px grab handle), horizontal scroll of real cards at 148×222 with the same can't-play chips. Touch targets ≥ 44px.

## 8. Motion and accessibility

Holo/sweep/glints and the rainbow ring rotation run only on hovered/zoomed cards; `prefers-reduced-motion` pauses everything (glints stay visible, static). Text contrast ≥ 4.5:1. Real `<button>`s for TAKSEN, END TURN, Hand, How to Win, Battle Log.

## 9. Order of work (each phase: plan → approval → implement → screenshots → approval; own branch; full suite green before merge)

1. `card/mosje-tiers-4-5` — rarity data + tier helper + editor guard + tier 3 simplification. Detailed steps in `../PROMPT-mosje-tiers-4-5.md`.
2. `ui/board-tile-tiers` — the 240×176 tile in 5 tiers + Quest tile + card back/deck pile (section 4).
3. `ui/board-option-b` — table look, sockets, Energy column, top bar race, END TURN, hand and hover panel (sections 3 and 6). Patch existing CSS; don't replace files wholesale.
4. `ui/state-feedback` — every state in section 5, driven by existing game state. Report gaps where the engine doesn't expose what the UI needs (e.g. "fresh", "acted this turn", turns-in-play) instead of inventing logic.
5. `ui/phone-layout` — section 7, only after desktop is approved.

Do not touch game rules, drop weights, copy-limit values or Quest card content. Ask when this document and the code disagree.
