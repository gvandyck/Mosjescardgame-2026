# Obby Card Game 2.0 — Card Tier Style Reference

Written 2026-10-28 to give to Claude Design (and anyone else) as the source for a style guide. Everything here is **what the game draws today**, taken from the real renderer and its CSS, plus a few clearly marked **proposals** (things the game does not use). The pictures in this folder are real renders from the game, not mock-ups.

> **Update 29 Oct 2026 (Gandalf's ruling):** Mosjes are **always ★★★★ (tier 4) or ★★★★★ (tier 5)**. A Mosje with ★–★★★ does not exist. Piecies, Snelle and Places can be tier 1–5; Quests are always tier 1. Tier 3 is simplified: **one thin rainbow outer ring only**, no ring around the art window. The Mosje tier 1–3 columns in strips 01–03 are rejected.

How to read the pictures: one strip per card type, tier 1 on the left to tier 5 on the right, always the same card so only the frame changes. Each strip has a caption saying if that tier exists in the game or is a proposal.

| File | What it shows |
|---|---|
| `00-overview-all-types.png` | Every type × tier on one sheet |
| `01-fighting-mosje-tier1-5.png` | Fighting Mosje — Alyssa, Fissa Fissa! |
| `02-digital-mosje-tier1-5.png` | Digital Mosje — Coert, The Hawaiian Tech Savant |
| `03-artistic-mosje-tier1-5.png` | Artistic Mosje — Jisca |
| `04-piecie-tier1-5.png` | Piecie — Broodje Döner |
| `05-snelle-tier1-5.png` | Snelle — Emergency Healings |
| `06-place-tier1-5.png` | Place — The Gym |
| `07-quest-tier1.png` | Quests, one per stack (always tier 1) |

---

## 1. The basics (apply to every card)

- **Reference size 440 × 660 px**, portrait (ratio 1 : 1.5). Everything scales from one unit, `1u = card width ÷ 440`, so a card looks the same at any size. In the game, hand cards are about 340–420 px wide, the hover/detail view is bigger, board tiles are a different (landscape) shape, see section 6.
- **Shape:** corner radius 24u, base colour near-black `#050505`, soft drop shadow (`0 24u 50u rgba(0,0,0,.7)`), **no outer outline** on tiered cards.
- **Fonts:** **Sora** (names, numbers, labels, pills; weights 700–800) and **DM Sans** (card text). Colours: black, white, and **one type colour per card**.
- **Side labels:** the vertical text `OBBY CARD GAME` on both edges (Sora 700, 6.5u, wide letter-spacing, white at 55 %), left one rotated 180°, sitting in the middle band (y 268–392u), 2u from the edge on boxed cards and 4u on full-art cards. Hidden on small renders.
- **Rarity diamonds** (top centre, y 22u): small 5u diamonds, **only the lit ones are shown, centred**; their number is the card's **rules rarity** (1–5 ★), they glow in the type colour. Real stars were tried and rejected.
- **Energy cost** top-left: big white number (Sora 800) with a small `COST` label under it, **no box, no crystal**, a thin vertical divider, then the name. A 0-cost card shows **0**.
- **Text box:** boxed tiers (1–3) = a near-black rounded panel under the art; full-art tiers (4–5) = a **frosted / blurred** panel over the art with a dark tint (keep text contrast ≥ 4.5 : 1). Ability name in bold. Text is never reworded, only split at sentence breaks.
- **Footer** is per type (section 4). Pill = type name in the type colour, e.g. `PIECIE`.

### Type colours

| Type | Main (pill, diamonds, ring) | Tint (badge text) |
|---|---|---|
| Fighting Mosje | `#C2410C` orange | `#FFEDD5` |
| Digital Mosje | `#0E7490` teal | `#CFFAFE` |
| Artistic Mosje | `#A21CAF` purple | `#FAE8FF` |
| Piecie | `#15803D` green | `#DCFCE7` |
| Place | `#6D28D9` violet | `#EDE9FE` |
| Snelle | `#A16207` gold | `#FEF9C3` |
| Quest | uses its **stack** colour = the Fighting / Digital / Artistic colour above | — |

---

## 2. The 5 tiers (the frame system)

The tier is a **frame**, derived from the card's rules rarity. It never changes the rules (copy limits, boosters), it only changes how the card looks.

| Tier | Rarity | Layout | What you see |
|---|---|---|---|
| **1** | ★ | Boxed art | Soft white inner pinline; seigaiha wave pattern (very faint); grain; top-left light |
| **2** | ★★ | Boxed art | Same, but the inner line becomes a **2u ring in the type colour** |
| **3** | ★★★ | Boxed art | **Thin rainbow foil outer ring only** (no ring around the art window), rainbow-tinted waves, faint **cosmos dots** and rainbow sheen inside the art window, very faint warm glow |
| **4** | ★★★★ | Full art | Art fills the whole card inside an even **18u black frame**, no shine ("regular") |
| **5** | ★★★★★ | Full art | Tier 4 **plus holographic foil shine** (colour wash, light sweep, three twinkling glints) |

Exact treatment per tier (all values in `u`; tokens come from `styles/card-tiers*.css`):

**Tier 1 – boxed, pinline.** Art window left 24 / right 24, top 124, height 224, radius 6; triple outline around it (1px white 14 %, 3u black, 4u white 7 %). Inner line: inset 6.5u, radius 17.5u, 1px white 14 %, **broken between y 268 and 392** where the side text sits. Wave pattern `seigaiha.svg` at 4 % opacity. Calm gradients top (120u, black 70 % → 0) and bottom (110u, black 75 % → 0) keep name and footer clean. Grain: fractal noise, screen blend, 13 %. Top-left light: radial white 9 % from the top-left corner. 1 lit diamond.

**Tier 2 – boxed, type-colour ring.** As tier 1, but the inner line is a **2u inset ring in the type colour** (inset 6u, radius 18u, same break at y 262–386). 2 lit diamonds.

**Tier 3 – boxed, foil (simplified 29 Oct 2026).** Only the **outer inner-line** (inset 6u, radius 18u, same side-text break) is a **thin 1.25u conic rainbow band**: `#F6D36A → #FF8FB4 → #86C9FF → #9CF0C2 → #F6D36A`, rotating once per 10 s when animated. **No art ring**: the art window keeps the same grey triple outline as tiers 1 and 2 (1px white 14 %, 3u black, 4u white 7 %). Reason: the double rainbow made the card hard to read. Waves are tinted by the same rainbow (colour blend 60 %, wave opacity 5.5 %). Inside the art: white **cosmos dots** in three sizes (screen blend, 24 %) and a rainbow sheen (colour-dodge, 10 %). Card glow `0 0 24u rgba(255,190,120,.08)`. Toned down on purpose ("keep it faint"). 3 lit diamonds.

**Tier 4 – full art.** Art window = the whole card minus an **even 18u frame**, radius 6, clipped. Bottom fade (default 270u, transparent → black 90 %) and top fade (150u, black 88 % → 0) so name and text stay readable on any art. Text box floats over the art, frosted. Footer: Power/MP/pill sit on the bottom fade. 4 lit diamonds.

**Tier 5 – full foil.** Tier 4 plus three layers that sit directly inside the art window so blend modes hit the art: (a) **holo wash** — `115°` gradient `#FF5FC4, #FFD36E, #6DFFC9, #62A0FF, #C58BFF` repeating, overlay blend, 40 % opacity, background 230 %, drifting over 9 s (alternate); (b) **light sweep** — a soft white band 30 % wide, skewed −18°, screen blend 30 %, crossing every 6 s; (c) **three glints** — 30u white sparkle crosses at fixed spots (22 % / 16 %, 12 % / 30 %, 55 % / 8 %) that twinkle on a 3.2 s loop. 5 lit diamonds.

**Motion rules:** animations only run when a card is hovered or flagged "animate"; otherwise tier 3 and 5 are static stills (that is what the pictures show). With the OS "reduce motion" setting everything is paused; tier-5 glints stay visible, static.

---

## 3. Which tiers exist for which type

| Type | Tier 1 | 2 | 3 | 4 | 5 | Rule |
|---|---|---|---|---|---|---|
| Piecie, Snelle, Place | ✔ | ✔ | ✔ | ✔ | ✔ | Tier = number of stars on the card (min 1, max 5) |
| Mosje (all 3 types) | ✘ | ✘ | ✘ | ✔ | ✔ | **Mosjes are always ★★★★ (tier 4, base) or ★★★★★ (tier 5, foil)** (Gandalf's ruling, 29 Oct 2026). A `foil: true` editor flag can also give tier 5. ★–★★★ Mosjes do not exist |
| Quest | ✔ | – | – | – | – | Quests have no rarity, always the tier 1 boxed frame in their stack colour |

The Mosje tiers 1–3 in strips 01–03 are **rejected** (29 Oct 2026): Mosjes never use the boxed frame and never have fewer than 4 stars. Ignore those columns. Quests only have tier 1, shown in strip 07.

---

## 4. What each card type shows (face content)

| | Top-left | Info line | Pill | Label under pill | Footer |
|---|---|---|---|---|---|
| **Mosje** | summon cost (hand only; the board tile has no cost) | — | LVL chip (type colour) + `FIGHTING / DIGITAL / ARTISTIC MOSJE` | — | **Power** bottom-left (number + `POWER`), **MP** bottom-right (number + `MP`) |
| **Piecie** | activation cost | `Needs: …` only if it has a requirement | `PIECIE` (green) | the tag first: `FOOD`, `GEAR`, `SUBSTANCE`, `PET`, else `MP` / `ATTACK` / `UTILITY`; a `STAYS` chip next to the pill when it stays | — |
| **Snelle** | cost (Blensen! shows `4`, `or free`) | `Needs: …` only if it has one | `SNELLE` (gold) | `INSTANT · ANY TURN` | — |
| **Place** | cost | `Good for: X · Bad for: Y` | `PLACE` (violet) | `Only 1 in play` | — |
| **Quest** | **dice need** instead of a cost: `4+`, `2× 4+`, or `★★` with `TRAINED` / `COIN` | `Rolls: Physical · Prepared` | `FIGHTING / DIGITAL / ARTISTIC QUEST` | — | `+50 WIN` bottom-left, `−30 LOSE` bottom-right (Trained: "can't fail") |

- **Mosje text box:** ability (bold name), synergy text if any, then a **3-row level table** at the bottom — `L1  Power 10 · Phys ★★ · Res ★ · Cre ★★` and so on; the Mosje's current level is bright white, the other two about 45 % opacity. Level 3 reads **LVL 3 · HOLD**.
- **Quest art:** until a Quest has art, the window is its stack colour with the seigaiha pattern and a big white die. The **whole card** carries the stack colour (pill, window); a Quest has **no LVL chip, no Power/MP, no cost** so it can never be mistaken for a Mosje.
- **Gradient tiles:** several Piecies/Snelle/Places/Mosjes still have a colour gradient where art is not drawn yet (list in `Obby Card Game 2.0 - Phase 7 Card Frames and Art.md`, section B). Those are placeholders, not a style choice.
- **Hover / detail panel** (not on the face): flavour text, rarity stars, "Limit 1 per deck" when it applies (★★★★★ = limit 1), the type reminder.

---

## 5. Rules that the style guide must keep true

1. Mosjes are always ★★★★ (tier 4) or ★★★★★ (tier 5, foil; the editor flag can also force foil). Piecies, Snelle and Places are ★ to ★★★★★ (tier 1–5). Quests are always tier 1.
2. Only the **lit** rarity diamonds are drawn, centred.
3. Cost is a plain number — no box, no icon; 0 shows `0`.
4. One title size on every card; ability text max size ~15 at 440 wide; footer aligned to the art's left edge.
5. Text contrast ≥ 4.5 : 1 on the frosted box, raise the tint over light art.
6. Tier 3 and 5 effects stay **faint** (Gandalf asked for it); the card must read first, the shine second.
7. A hand card is a pure scaled copy of the tier design, the same size for all types.

---

## 6. Not designed yet (for the style guide to propose)

- **Board tiles.** On the table every card is a landscape **240 × 176** tile and today **all tiers look the same** (picture tile with name, Power, MP, LVL chip; see `docs/obby-2.0/Obby Card Game 2.0 - Phase 7 Card Frames and Art.md` §A3 and the screenshots of the board). Planned direction (Phase 66): tiers 1–3 as a picture in a bordered window (white pinline / type-colour ring / rainbow foil), tier 4 full-bleed with a tier-coloured edge, tier 5 with the foil shimmer. Needs to work at 240 × 176 and about 120 × 88 on a phone.
- ~~Mosje tiers 1–3~~: rejected 29 Oct 2026, Mosjes are tier 4 or 5 only.
- **Card back, deck piles, Quest stack piles:** only roughly designed (card back with stack colour and a count).
- **Print:** digital only for now; no bleed or print sheet.

---

## 7. Suggested brief for Claude Design

> Using the 7 images and this document, make a **card style guide**: the shared card anatomy, the 5-tier frame ladder with the exact tokens above, the 6 type colours, and one page per card type showing tier 1–5. Keep the look faithful to the pictures (they are the real game). Then propose the **board-tile tier look** (section 6) for tiers 1–5 at 240 × 176.
