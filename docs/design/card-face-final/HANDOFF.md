# MOSJES card face · FINAL handoff (signed off 30 Nov 2026)

Owner: Gandalf. Designed on the claude.ai canvas "MOSJES: rarity on the card" (Final board + Live preview).
This folder is the source of truth for the **card face**. It replaces the "rarity isn't on the face / side label / pill" parts of the Bench v2 card (28 Nov) and the old rarity-tier boxed layouts in `docs/design/rarity-tiers/` and `design/card-frame-v1/`.

## What's in this folder

| File | What it is |
|---|---|
| `card-face.css` | The final card CSS, clean: only signed-off rules. Class names follow the Bench v2 card (`.mc`, `.art`, `.hd`, `.mbody`, `.atk`, `.mft`, `.pip`…), sized by `--cw`. |
| `reference.html` | Reference rendering with the real art from `/assets`: every kind, every finish, and a live section with pointer tilt. Open it from this folder. |
| `assets/seigaiha.svg` | Seamless seigaiha tile (Energy card background). |
| `assets/wavey.svg` | Seamless tile of seigaiha scales, each scale at its own strength (Wavey finish). Not the same file as `seigaiha.svg`. |
| `assets/obby-confetti.svg` | Seamless tile of scattered rainbow Obby heads (Confetti finish). |
| `assets/obby-mark.svg` | The Obby mark as a clean vector, traced from the logo. |
| `PACKS-UPDATE.md` | Changes to the approved booster pack + rip (29 Nov): black + Obby red, no star tiers, new face-down glows. |
| `SLABS-UPDATE.md` | Slabs: new grade odds (10: 6%, 9: 14%), the card shows its condition per score, and the red Obby grail slab for a Confetti 10. |
| `assets/eclipse-pack.svg` | The Eclipse booster pack, black + Obby red, as one image (inline it so the text uses Sora). |
| `assets/pips/P.svg D.svg C.svg S.svg` | Pip letters as vector glyphs (Sora 800), framed tightly on the letter. Use `fill: currentColor`. |

## Also in the repo
- `docs/design/styleguide/` — a full copy of the MOSJES Design System as of 30 Nov 2026 (README, tokens, every component's notes and a working preview with the repo's art and fonts). If it disagrees with this folder, this folder wins.
- Card art: complete (72 images, checked against Gandalf's FTP set on 30 Nov): `assets/mosje-art`, `piecie-art`, `place-art`, `snelle-art`. `Redbull.jpeg` shows the real brand and needs new art before print.

## The decisions

### Frame and kind line
- Every card is full art in a black frame (18px at 440, `1.125em`). The art has **no coloured edge**.
- A **2px kind line** runs through the **middle of the black frame** (`inset: .5em`), corners concentric with the card.
  Piecie `#15803D`, Snelle `#2DD4BF`, Place `#6D28D9`, Special Energy `#F59E0B`, Energy its type colour.
- **Mosjes have no line**, in any finish (Gandalf, 15 Dec 2026).
- The line **breaks around the edge labels** (the label paints a black box behind its text, about one frame-width above and below).

### Edge labels (both edges, one style)
- Sora 700, `.40625em` (6.5px at 440), letter-spacing `.32em`, caps, soft white 60%, centred in the frame strip and on the card's height.
- **Left, reading up:** kind · subtype — `DIGITAL MOSJE`, `PIECIE · ATTACK`, `SNELLE · REACTION`, `PLACE`, `SPECIAL ENERGY`, `ENERGY`.
- **Right, reading down:** `OBBY CARD GAME · #004`. Card number only, never "of N". A number belongs to a card forever; new cards get the next number. Foil copies add ` ✦`.

### Text
- **One inset:** all text starts `2.5em` (40px at 440) from the card edge, left and right (cost, name, effect text, attacks, kind tag). The cost number is left-aligned on that line.
- **Kind tag** (bottom left, non-Mosjes) is **plain text**, no pill: Sora 800 caps, `.16em` spacing, soft white. Sits `2.75em` from the bottom, same as the Mosje footer. Effect text sits above it (`bottom: 5.75em`).
- **Mosje:** Pokémon-style attacks (cost pips, name, damage, optional effect line), footer with Weak / Retreat.
- **Fades** over the art are lighter: top 7em to 60% black; bottom 46% of the art (Mosjes 52%) to ~85% black.
- **Pokémon-style outline** on small text: `-webkit-text-stroke: .14em rgba(0,0,0,.9); paint-order: stroke fill;` + soft halo. Applies to epithet, effect text, attack names and lines, Weak / Retreat, COST / HP labels, kind tag. Not on the big name and numbers.

### Pips
- Perfectly round: `width/height: round(1.375em, 1px)`, `aspect-ratio: 1`. Gap between cost pips `.3em` so their dark rings don't overlap.
- The letter is an **inline SVG glyph** from `assets/pips/` (height `.47em`), not typed text. Typed letters sat off-centre and differently per browser.

### Energy
- The kind is renamed **"Energy"** (was "Basic Energy"): tag `ENERGY`, edge label `ENERGY`, rules line starts "Attach 1 Energy per turn. …".
- Background: real seigaiha (`assets/seigaiha.svg`, `3em × 1.5em`, screen at 20%) over a glow in the type colour.

### Rarity and finishes
- **No rarity on the face.** Rarity (Common / Uncommon / Rare) stays in the data: pack odds, Store, Collection. Don't change drop rates or copy limits.
- Any card can be **Normal**, **Holo**, **Wavey** or **Confetti** (`.fin-holo`, `.fin-wavey`, `.fin-confetti` on `.mc`). All foil layers live **inside `.art`** so `mix-blend-mode` blends with the artwork.
  - **Holo:** base rainbow foil (overlay, saturated) + saturated rainbow prism bands revealed only where the light is + 3 glints. **No white hotspot / sheen.**
  - **Wavey** (added 7 Dec, formerly "Waved"): `assets/wavey.svg` at `18em × 6em` in screen blend, base layer at 22% with three still patches of stronger scales (no drift); two light spots make the scales glow where they pass; base rainbow foil; the same faint rainbow line as Confetti. Same markup as Confetti, only the class differs.
  - **Confetti** (top finish): `assets/obby-confetti.svg` in screen blend, uneven strength in patches that drift; two light spots make the heads glow where they pass; base rainbow foil; the kind line becomes a **faint rainbow line** on every kind except Mosjes, which have no line in any finish (Gandalf, 15 Dec 2026).
- Motion (`.anim`): the light drifts on its own. With a pointer, set the tilt / light variables on `.tilt` and add `.live` (see the script at the bottom of `reference.html`). Animate only cards that are zoomed, inspected or hovered, never a full hand. `prefers-reduced-motion` freezes everything at rest.
- Print: the finish is real foil (holo foil board; Confetti = a foil/texture mask from `obby-confetti.svg`). Ask the printer what they can do before committing to both foils.

## Not designed yet (don't invent, ask Gandalf)
- Board tiles (140px) with Holo / Confetti, and how a foil copy shows in the Collection and the pack opening.
- Holo odds are still a placeholder (~1 in 3 packs). Wavey odds are a placeholder too (~1 in 20 packs, between Holo and Confetti). **Confetti is decided: 1 in 100 packs, any card, every pack** (see `PACKS-UPDATE.md`).
- Rules wording: cards that said "Basic Energy" to exclude Special Energy (Coert's Aloha Tech Support, Rebouleh, the cost legend) need new wording, e.g. "1 Physical, Digital or Creative Energy". That's a rules pass, not part of this visual change.

## Card data additions
- `number` (permanent card number, e.g. `4` → `#004`).
- Per owned copy: `finish: 'normal' | 'holo' | 'wavey' | 'confetti'` (a property of the copy, not the card).

## Brand colour (added 30 Nov 2026)
- **Obby red `#BE1E2C`** (sampled from the Obby logo) is the MOSJES brand / main colour **outside battle**: logo, Shop, Collection, screen headers, primary buttons. White text on it (5.9:1). Use it as a fill, not as small text on the dark ground.
- It replaces the pink Shop / Collection highlight (`ui-accent-2`, was `#ff5fc4`).
- **Not in battle:** there red already means the opponent (top glow) and damage / KO. In battle "you", your turn and legal targets stay mint `#7cffb0`.
- Not on the card face: cards keep their kind colours only.
