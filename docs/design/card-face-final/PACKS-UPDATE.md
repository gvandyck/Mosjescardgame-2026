# Booster pack + rip · update 30 Nov 2026

Amends the approved **"Booster Pack and Rip Handoff (29 Nov)"** (claude.ai project doc). Build the Eclipse pack and the drag-to-rip exactly as that handoff says, with these changes. Where they disagree, this file wins.

Reference: the MOSJES Design System's **PackOpening** and **Store** components (styleguide), and `assets/eclipse-pack.svg` in this folder (flat image of the pack; inline it so the text uses Sora).

## Colour: graphite (Gandalf, 7 Dec 2026: replaces the red below)
"Make the pack have the same color (dark/grey) instead of the red." The whole Eclipse pack is neutral dark grey; layout and text are unchanged. Cards, slabs and buttons keep their colours.
- Base: `linear-gradient(170deg, #2a2c30, #151619 45%, #222428)`. Crimps `#2b2c2f → #606368 → #2b2c2f`.
- Obby marks and pinline `#8B9099` (mark highlight `#E9EBEF`); corona and TEAR HERE `#E1E4E9`; BOOSTER PACK line and tear glow `#C3C7CF`; pill `#50545C` with white text; sheen `rgba(212,218,230,.24)`.
- The free pack says "FREE DAILY PACK" (daily since 6 Dec) and keeps its soft mint glow.

## Colour: black + Obby red (30 Nov, replaced on the pack)
- Obby red `#BE1E2C` (from the Obby logo) replaces indigo `#6B74FF` everywhere on the Eclipse pack: the two Obby marks (silver-red highlight `#FFD0D4` instead of `#D6D9FF`), corona (`#FFB3BA`), pinline, BOOSTER PACK line (`#FF8A94`), TEAR HERE (`#FFB3BA`), sheen (`rgba(255,120,132,.3)`).
- The `5 CARDS · SET 1` pill is solid Obby red with white text.
- Base: `linear-gradient(170deg, #141016, #060607 45%, #110c0e)`. Crimps: neutral gunmetal `#2b2a2e → #5f5c64 → #2b2a2e`.
- Store: the Shop colour (`ui-accent-2`) is Obby red with white text (Buy 1). The free weekly pack is the same Eclipse pack with "FREE WEEKLY PACK" and "3 CARDS · FREE", with a soft mint glow.

## No star tiers
- Remove the ★ to ★★★★★ row from the pack front, and the "Rarity runs from ★ to ★★★★★" lines from the back's fine print. There are three rarities (Common, Uncommon, Rare), never shown on the card face.

## Glows while face-down (replaces the 5-tier glows)
| Card | Glow |
|---|---|
| Common, Uncommon | none |
| Rare | gold `#ffe9a8 → #f5b301 → #d97706`, blurred, ~75% |
| Holo copy (any rarity) | pastel shimmer: white/pastel conic, slow hue shift, ~70% |
| Wavey copy (any rarity) | soft blue `#86c9ff`, ~70% |
| Confetti copy (any rarity) | rainbow: `#ff5fc4 #ffd36e #6dffc9 #62a0ff #c58bff` conic, slow hue shift, ~85% |

The finish glow wins over the rarity glow. Status lines: "A golden glow…", "A shimmering glow… Holo!", "Rainbow confetti… the top pull!" (replaces "★★★★★ full-art holo! Worth slabbing.").

## Reveal
- Cards flip into the signed-off card face (`card-face.css`); Holo and Confetti copies animate their finish after the flip.
- Order stays lowest first, best last. A Confetti copy counts as the best card.
- Drop rates in the Store: Common / Uncommon / Rare, then the finish chances: Holo 1 in 3 packs; Wavey 1 in 20 packs (placeholder); **Confetti 1 in 100 packs** (decided 30 Nov). Other numbers stay placeholders.

## Confetti odds (decided 30 Nov 2026)
- **1 in 100 packs**, rolled once per pack, for **any card** (any rarity, Energy included), in **every pack, the free weekly pack included**.
- Why: someone opening 10 packs gets one only 10% of the time, and two only 0.4%. With a ~120-card base set, one *specific* Confetti card is about 1 in 12,000 packs.
- Keep the rate in the pack config next to size and price so it can be tuned in playtests.
- Print: don't leave it to chance in a small run. Place a fixed number of Confetti cards per print run (at 1 in 100, a run of 100 packs gets 1).

## Still open (ask Gandalf)
- Whether a Holo / Confetti copy can land in any slot or only the last.
- Sound on the rip.
