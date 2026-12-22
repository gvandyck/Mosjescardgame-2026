# MOSJES Design System

The look of MOSJES (Obby Card Game 2.0): a card game about one real friend group, played on a phone. This system locks the **Midnight Glass** UI and the **full-art card frame** for the Bench v2 prototype (28 Nov 2026), so code copies the design instead of guessing it.

> **For Claude Code:** the source of truth is three files, mirrored in the repo at `docs/proto-bench-v2/`: `mosjes-ui.css` (tokens + every component), `mosjes-cards.js` (card and tile markup) and `deck.json` (the 30 cards). Copy them as they are. Don't restyle the cards, don't add colours, don't rename classes. If something you need isn't drawn here, ask Gandalf instead of inventing it.

## Content fundamentals
- **English for core terms and keywords** (HP, Energy, Retreat, Weak, Knock Out, Bench, Active, Ability, cost). **Dutch for card names and flavour** (Opdrukken, Ongevraagd Advies, "Alleen de sterksten overleven.").
- **No real brand names** on cards (Rebouleh, not the drink it's based on).
- **Effect text is short, fixed wording, all text:** "Put 20 damage on one of your opponent's Benched Mosjes." Colon = condition, then the effect. Costs come before rewards. No stacked conditions.
- **No ability names** on Mosje abilities, only the label `ABILITY` and the effect. Attacks do have names (they reuse Personal Quest and kit names).
- **No reminder text** for rules that live in the rulebook. Two exceptions on purpose: Energy and Special Energy explain what they pay, because that is new.
- **The Energy card kind is just "Energy"** (was "Basic Energy", signed off 30 Nov 2026). Where a text must exclude Special Energy, name the type ("1 Physical, Digital or Creative Energy").
- Tone: affectionate roasting. Each card should feel like the friend it's about.

## Visual foundations
- **The table is Midnight Glass with a VS glow:** a near-black ground (`ui-bg-base`), a soft red glow on the opponent's half (`ui-vs-them`, top) and a soft blue glow on yours (`ui-vs-you`, bottom), behind frosted panels (`ui-panel`, `ui-line`, 24px blur). The glow is a fixed layer, so it never ends while scrolling. In hot-seat the player holding the phone is always the blue side.
- **Playmats (22 Dec 2026):** on desktop the board is a table seen at an angle. Each side can have a smoked-glass playmat with full art. Both lie on one tilted plane; cards, panels and hand stay flat on top. The opponent's picture is turned to face them. See **BoardDesktop**. On the phone a mat stays flat.
- **No borders around cards or mats (22 Dec 2026).** Depth and meaning come from soft shadow and light, always with blur: `card-lift`, `light-card`, `light-you`, `light-them`, `sh-mat`. Never `0 0 0 Npx colour`. The kind line inside the card face is part of the card and stays.
- **Never put blur on top of cards.** Blur is for panels, bars and sheets only. On phones, blur over animated art stutters.
- **Cards are always black** (`card-black`) with a 24px-radius outer frame at 440px width (1.5em). Art is full-bleed inside an 18px inset, with no coloured edge on the art itself.
- **Kind line (card face FINAL, 30 Nov 2026):** a 2px line in the kind colour runs through the **middle of the black frame** (same distance from card edge and art, corners concentric), and **breaks around the edge labels**. Piecie green, Snelle mint, Place violet, Special Energy amber, Energy its type colour. **Mosjes have no line**, except in the Confetti finish. Spec and reference: `docs/design/card-face-final/` in the repo.
- **Card size is one variable.** Set `--cw` and everything scales (font-size = `--cw` / 27.5, all inner sizes in em). Hand thumbnail 88px, board 132–150px, inspect sheet `min(86vw, 360px)`, reference 440px.
- **Two typefaces:** Sora (800 for names and numbers, 700 for attack names) and DM Sans (body). Names are left-aligned in two sizes: first name XL, epithet L.
- **Edge labels on both edges**, one style (Sora 700, 6.5px at 440, soft white 60%), centred in the frame strip and on the card's height. **Left, reading up:** kind · subtype (`DIGITAL MOSJE`, `PIECIE · ATTACK`, `ENERGY`). **Right, reading down:** `OBBY CARD GAME · #004` (the card number, never "of N"; a number stays with its card), plus ` ✦` on a foil copy.
- **One text inset:** everything starts 2.5em (40px at 440) from the card edge, left and right: cost, name, effect text, attacks and the kind tag. The kind tag and the Mosje footer sit 2.75em (44px) from the bottom.
- **Kind tag** (bottom left, non-Mosjes) is **plain text, no pill background**: Sora 800 caps, wide spacing, soft white.
- **Text on art:** lighter fades (top 7em to 60% black; bottom about half the art, Mosjes a bit more), and a **Pokémon-style outline** on all small text (crisp black outline behind the letters + soft halo): epithet, effect text, attack names and lines, Weak / Retreat, COST / HP labels, the kind tag.
- **Energy pips** (on cards and in lists): perfectly round circles (whole-pixel size) with a white letter, `P` Physical, `D` Digital, `C` Creative. Any Energy is a light grey circle with no letter. Special Energy is an amber `S` pip. **The letters are vector glyphs** (Sora 800 outlines, framed on the letter), not typed text, so they sit dead centre in every browser.
- **On board tiles** there are no pips: Energy is an **Energy bar** (one pill per attached Energy in its colour, plus the total), there is no HP bar (the HP number itself is green, yellow or red), tools are a green **tool badge** with the count, and the Mosje's **type is a short line under its name** in the type colour. Tiles are **full art** (5:7), with name, HP and Energy over a dark fade. Everything attached is shown in full when you tap the tile.
- **No rarity on the card face.** Rarity (Common / Uncommon / Rare) stays in the data: it sets pack odds and shows in the Store and Collection, but nothing on the face.
- **Finishes:** any card can be **Normal**, **Holo** or **Confetti**. Holo: saturated rainbow bands where the light hits, glints, no white sheen. Confetti (top finish): scattered rainbow Obby heads traced from the Obby logo, uneven strength in drifting patches, glowing where the light passes, and a faint rainbow line in the frame on every kind. On screen the light drifts, or follows tilt / pointer; in print it is real foil.
- **Brand colour: Obby red `#BE1E2C`** (`brand-red`, from the Obby logo). It is the main colour **outside battle**: logo, Shop, Collection, screen headers, primary buttons (white text on red, 5.9:1). Use it as a fill, never as small text on the dark ground. It replaces the pink Shop / Collection highlight. **Not in battle**, where red already means the opponent and damage.
- **Few colours.** The type colours and kind colours are the only saturated colours on a card. **On the desktop battle board, blue is you (`side-you`, text `side-you-text`) and red is the opponent (`side-them`), the same as the glow on the table. No mint and no orange there** (22 Dec 2026). `ui-danger` = damage, KO and low HP. The phone board still has mint `ui-accent` (you) and orange `ui-them` (opponent) until Gandalf decides. Main buttons are bright white, never a side colour.
- **Readability rules from the playtest:** whose turn it is, visible at all times (desktop: blue = you, red = them), a recap of the opponent's last turn, and an attack preview that shows the maths ("Deadlift 60 + Gym 10 + weak 20 = 90") and a KO tag.

- **Home cards (FINAL, 22 Dec 2026):** every card has the same padding (`home-pad`, 24px), radius (`r-panel`) and gap (`home-gap`, 20px), and the same order: title (`home-title`), gold number (`home-value`), one support line (`home-support`), status or chart at the bottom. No borders and no black fills: glass with a soft light edge on top (`sh-home`).
- **Pictures bleed.** On Home the wheel, the packs and the chart run off the edge of their card, so no card has empty space around a small picture.
- **The showcase takes its colours from its card:** the card's own art, blurred, behind the slab. A Wavey also gets the wave pattern (`seigaiha.svg`) at 20%.

## Components
| Component | What it is |
|---|---|
| **Card** | The full card face for every kind: Mosje, Energy, Special Energy, Piecie, Snelle, Place. **FINAL 30 Nov 2026**; source of truth: `docs/design/card-face-final/` in the repo. |
| **StarterDeck** | All 30 cards of the Obby Crew test deck, as the game must draw them. |
| **FieldTile** | A Mosje on the board: full art, name with type line, coloured HP number, Energy bar, tool badge, damage counter and states. No rings. |
| **BoardDesktop** | The desktop board (1100px and wider): two tilted playmats, blue against red, the attacks panel and the fanned hand. **Approved 22 Dec 2026.** |
| **BoardPhone** | The full phone layout of the board, with the action sheet and the hand. |
| **GlassControls** | Buttons, turn banners, chips and the glass panel. |
| **Login** | The Login screen (local, name only) and the shared screen pieces: profile tiles, your avatar with a mint ring, the new-player field, the card fan and the top bar. |
| **Collection** | The Collection screen: counts with a meter, the Slab Vault (featured slab, slab row, Slab a raw card), filter chips, the card grid with count badges, the new outline, missing slots and the card viewer. |
| **Dashboard** | The home screen. **Desktop FINAL 22 Dec 2026:** hero (THE OBBY HOUSE over Gandoe The Destroyer), Your showcase, Daily challenge, Daily spin, Account worth. The preview still shows the 29 Nov Lobby; its notes describe the new one. The phone keeps the old layout for now. |
| **Slab** | A graded card: the card in a **clear** case (only the card is foil) under a white grading label, a glow that grows with the grade (10 = rainbow), the grade report (centering, corners, surface, print; the lowest is the grade) and the showcase pin. Classes `.mslab*`. |
| **SlabGrades** | How a graded card looks (30 Nov): the card shows its condition per score (centering shift, corner wear, scratches, print banding; grade = lowest score), the grade ladder 10→3 on one card, and the **Obby grail**: the red slab for a Confetti 10. Grade odds 10 → 6%, 9 → 14%. |
| **SlabReveal** | Sending a card to grading: pick a loose card, the **Condition** guess per copy (close-up, "looks like a 7–9", four meters with clues; also in the Collection's card viewer), the seal panel (400 coins), the sealing roll and the result with the rainbow burst for a 10. |
| **Store** | The Shop: coins pill, the pack faces **Eclipse** (graphite), **Frosty** (ice) and **Duure** (gold) since 9 Dec (was one pack in black + Obby red; code: `js/eclipse/face.js`; the free weekly pack gets a mint glow), Buy 1 in Obby red / Buy 5, drop rates for the three rarities plus the ✦ Holo and ✦ Confetti chances; tokens `--rar-common`, `--rar-uncommon`, `--rar-rare`, `--rar-holo`. |
| **PackOpening** | Opening a pack (30 Nov): the **Eclipse**, **Frosty** and **Duure** boosters (graphite, ice and gold since 9 Dec), **drag-to-rip** (or Rip it open), face-down glows (gold = Rare, pastel = Holo, rainbow = Confetti), the flip to the signed-off card face, and the Pack haul. |

## Iconography
No icon set. Energy is shown with pips (above). Everything else is text. Don't use emoji.

## Assets
**Card art lives in the repo** (`gvandyck/mosjescardgame-2026`, checked against Gandalf's FTP set on 30 Nov 2026: complete, 72 images): `assets/mosje-art` (28, incl. ALT versions), `assets/piecie-art` (28), `assets/place-art` (13, incl. bank and Quest Haven ALTs) and `assets/snelle-art` (3: Sleutelpuntje, affoe, Lucky Coin). Known issue: `Redbull.jpeg` (Rebouleh) shows the real brand and needs new art before print. `assets/CardArt` here holds only the 22 previewed cards.

**Playmat art** (`assets/mat-art/` in the repo, on branch `docs/mats-and-levels` until merged): 30 mats, 2800 x 816 webp. 24 are Places, 6 are Gandalf's own (De Ochtend Erna, Lava, Crystals, Night Wave, Manta Sea, Overgrown City).

**Design assets** (`assets/card-face/` here, `docs/design/card-face-final/assets/` in the repo): `seigaiha.svg` (Energy background), `obby-confetti.svg` (Confetti finish), `obby-mark.svg` (the Obby mark, traced from the logo), `eclipse-pack.svg` (the booster), `pips/P|D|C|S.svg` (pip letters as vector glyphs). Fonts: `fonts/Sora-Variable.woff2`, `fonts/DMSans-Variable.woff2`.

Previously: `assets/CardArt` held the art for the 22 cards that have it, copied from the repo's `assets/*-art/` folders. In code, always use each card's `art` path from `deck.json` (the same as `artPath` in `src/data`). Energy has no art on purpose: it uses a real seigaiha pattern (overlapping scales, `assets/seigaiha.svg` in the repo handoff) over a glow in its type colour.

## Status
**Card face: FINAL, signed off 30 Nov 2026.** The spec, the clean CSS (`card-face.css`), the assets (seigaiha, Obby confetti, Obby mark, pip glyphs) and a reference page live in the repo at `docs/design/card-face-final/` on branch `design/card-face-final`. **Desktop battle board: approved 22 Dec 2026** (BoardDesktop, FieldTile). The phone board and most other screens are still exploration. The rules live in `RULES.md` in the repo folder. Numbers on cards are playtest placeholders.
