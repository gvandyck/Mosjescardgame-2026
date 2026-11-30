# Store

The Shop screen (Bench v2 screen 5, 29 Nov 2026) and the pieces Pack opening shares with it. Code: `prototypes/bench-v2/css/screens/store.css` and `js/app/store.js`; numbers in `data/packs.json`.

- **Updated 30 Nov 2026:** the pack face is the **Eclipse booster in black + Obby red** (`assets/card-face/eclipse-pack.svg`, inline so it uses Sora), the Shop colour is **Obby red** (`ui-accent-2` = `brand-red` #BE1E2C, white text), and **Holo is a finish, not a rarity**.
- **Rarity tokens:** `--rar-common` #bdb8d2, `--rar-uncommon` #86c9ff, `--rar-rare` #ffd36e. Three rarities: ● Common, ◆ Uncommon, ★ Rare. Only in the Shop, Collection and pack opening, never on the card face.
- **Finish tags:** ✦ Holo (`--rar-holo` #ff5fc4) and ✦ Confetti (foil rainbow gradient). Any card can be either; the drop rates show them as per-pack chances: Holo 1 in 3 packs (placeholder); **Confetti 1 in 100 packs** (decided 30 Nov: any card, every pack including the free weekly pack; 10 packs give one only 10% of the time).
- **Rarity tag** (`.rtag.r-<id>`): symbol + name in Sora 800 12px, in the rarity colour. Used in the shop, on every revealed card and in the Pack haul.
- **Coins pill** (`.coins` with `.coin`): gold dot (`ui-coin`), amount in Sora 800, "coins" in `ui-muted`, on `ui-panel-strong`. `.coin` alone sits inside buy buttons.
- **Pack face** (`.pack`, sized by `--pw`, ratio 300:520): the Eclipse booster (see PackOpening). Soft Obby red glow = bought booster; `.free` = the same pack with FREE WEEKLY PACK / 3 CARDS · FREE and a soft mint glow. 96px in the shop list, 260px on desktop.
- **Booster panel** (`.booster`): pack face + name, blurb, "5 cards · 1 Rare or better at the end" and two buttons: **Buy 1** in Obby red (`ui-accent-2`, white text), **Buy 5** plain with a gold "save 100" chip. Disabled when you can't pay; the reason shows in `.err`.
- **Free pack box** (`.freebox`): dashed mint border with Claim when ready; plain with "Next free pack: Monday 7 Dec" when claimed. **Unopened packs** (`.mypacks`): count + Open.
- **Drop rates** (`.odds`): per rarity a tag, a bar (`.obar`, in the rarity colour) and "3 cards" or "50% last card", then the two finish chances. Numbers are playtest placeholders. **Cards in this pack** (`.inside`): the card names as chips, grouped by rarity (the 8 Mosjes are Rare), plus one line that any card can come out Holo or Confetti.
- **Layout:** phone = one column (max 430px). Desktop (1100px and up) = the booster big on the left (pack 260px, buttons under it), free pack, drop rates and the card list in a 460px column on the right.

