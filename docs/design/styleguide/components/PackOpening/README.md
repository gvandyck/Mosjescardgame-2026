# PackOpening

Opening a pack. **Updated 30 Nov 2026:** the **Eclipse booster** (approved 29 Nov) in **black + Obby red**, the **drag-to-rip** opening, face-down **glows for Rare / Holo / Confetti**, and the reveal flips to the **signed-off card face** (`docs/design/card-face-final/` in the repo). Behaviour and numbers for the rip: project doc "Booster Pack and Rip Handoff (29 Nov)", with the changes below. Pack image: `assets/card-face/eclipse-pack.svg`.

### What changed on 30 Nov (overrides the 29 Nov handoff)
- **Colour:** the Eclipse pack is near-black foil with **Obby red** (`brand-red` #BE1E2C) where it was indigo: Obby marks, pinline, corona, BOOSTER PACK line, sheen, the `5 CARDS · SET 1` pill (solid red, white text). Crimps are neutral gunmetal.
- **No ★ tier row on the pack** (there are no star tiers any more). The back's fine print must not mention ★–★★★★★ either.
- **Glows while face-down:** none for Common and Uncommon; **gold** for a Rare (`#ffe9a8 → #f5b301 → #d97706`, blurred, ~75%); **pastel shimmer** for a Holo copy (white/pastel conic, slow hue shift); **rainbow** for a Confetti copy (foil rainbow conic, slow hue shift). The finish glow wins over the rarity glow. Hints: "A golden glow…", "A shimmering glow… Holo!", "Rainbow confetti… the top pull!".
- **Card back** keeps the MOSJES ring; the ring is soft Obby red.
- **Buttons:** "Rip it open" is the primary button in Obby red (white text).

### The preview
1. Sealed Eclipse pack: tilts toward the pointer; drag along the top 30% to rip (flap bends with skewY, torn edge draws to the tip, >55% finishes, otherwise springs back), or press **Rip it open**. A new random tear line per pack (**New pack**).
2. After the rip the stack rises out of the pack and the pack drops away.
3. Four face-down cards, lowest first: Common, Uncommon, Rare Holo, Rare Confetti. Tap to flip, **Reveal all** flips with a 160ms stagger.

### Older notes (28–29 Nov, still valid where not overridden)

- **Header** (`.open-hd`): back button, pack name centred, "3 / 5" (or "4 left") on the right in `ui-muted`.
- **Sealed:** the big pack face (`.pack.big`, `min(62vw, 240px)`, 320px on desktop) as one button; its glow pulses (glow only, the size never changes). Under it "Tap the pack to rip it open" and "Cards come out lowest first. The best card is always last." With two kinds of pack, chips above it pick which one. Ripping: the TEAR HERE strip flies off, the pack fades out (about half a second).
- **Card back** (`.cardback`): a black card with a MOSJES ring. Its glow hints what's coming before the flip (see the 30 Nov rules above; "Holo Rare" is no longer a rarity).
- **Card front:** the real card (`MosjesCards.renderCard`) flips in (rotateY, .35s). Under it **NEW** in mint, or "×2" in `ui-muted` for an extra copy, and the rarity tag. A Holo or Confetti copy animates its finish (`.anim`) and can get the slow rainbow burst behind it. "Reveal all" (underlined text button) skips to the haul.
- **Pack haul** (`.haul`): the cards in a grid (3 across on the phone, 5 in one row on desktop) with a dashed white outline for new cards, NEW / ×n + rarity tag under each. A gold **Slab it** panel when a Holo or Confetti copy came out. Buttons: To collection, and Open another (with "n left") or Back to the shop.
- **No packs:** a glass panel "No packs to open" with To the shop.

