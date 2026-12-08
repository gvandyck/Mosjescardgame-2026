# Obby Card Game 2.0 — "Dubbel zien" Finish, Handoff for Claude Code (7 Dec 2026)

Status: **design decided by Gandalf on 7 Dec 2026, ready to build.** Branch only (e.g. `feat/finish-dubbel-zien`), never on main; tests green; merge only when Gandalf says so.

## Later rulings (7 Dec): these beat the text below
Built on `feat/finish-dubbel-zien`. Where the sections below say something else, this list is right.
- **Name (8 Dec): the finish is called Fuzzy** everywhere players see it. The id stays `dubbel` in saves, Firestore rules, CSS and file names.
- **Nothing shows face down.** The double glow and the "Seeing double…" line come only after the flip, like the other foils.
- **No drop rates are shown anywhere**, the Store included.
- **Rank and value:** Holo < Confetti < Wavey < **Dubbel zien** < The Protector's foils. It is the most valuable ordinary finish.
- **Drop rate: 1 in 1000 packs** (Wavey: 1 in 500). It replaces the last card of the pack, booster and free daily pack.
- **Value: 30× the plain card** (Wavey: 15×). Lowest grade 9.5; its 10s are numbered, like Confetti and Wavey.
- Only a player's own pack makes one: never the wheel, deals, trade offers or the Market traders.
- "Digital only" is under the card's big view. The Collection has no finish filter, so the filter option is in the Market.
- The 16 tagged cards are `"substance": true` in `prototypes/bench-v2/data/deck.json`. A card without art cannot get the finish.
- The channel split is a multiply with flat red / cyan (same numbers as the matrix, no SVG filter).

## What it is
A new drunk-themed card finish next to Normal, Holo, Confetti and Wavey (formerly Vissa). The art shows double: one copy with only the red channel and one with only the cyan channel (green + blue) sit on top of the art with a screen blend and drift apart in opposite directions, so red/cyan edges appear on everything with contrast. The split follows the tilt and slowly sways on its own, like the room moving a bit.

## Decided (Gandalf, 7 Dec)
- **Look:** strength "Lam" (values below).
- **Digital-only.** Never printed; in a print run these cards are Normal. Show it as "Digital only" where finishes are explained (Store drop rates, Collection filter).
- **Substance cards only.** Add a `substance` tag to card data and only allow the finish on tagged cards. Starting list (check against the current card data, add any substance card that's missing, and report what you tagged): Dikke Jonko, Coert's Bong, Ronald's Fles Fireman, Te Hard Gaan, Kan het?!, Grammetje Pieter, Stripje Bennies, Bong Hit Demolition, Malibu Cola.
- **Rarer than Wavey** (fewer per pack). **Claude Code picks the drop rate** (see "Odds" below).

## Card face: layers
Inside `.art` (like the other finishes, so the blend hits the artwork), above the art, below the text fades. Class `.fin-dubbel` on `.mc`; finish value `'dubbel'`.
1. **Base art**, unchanged.
2. **Red ghost:** a copy of the art filtered to the red channel only. SVG `feColorMatrix` `1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0` (`color-interpolation-filters="sRGB"`), or a canvas equivalent if lighter in the real renderer.
3. **Cyan ghost:** green + blue only: `0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0`.
4. Both ghosts: `mix-blend-mode: screen`, `filter: blur(0.3px)`.
- **Art only.** Name, cost, effect text and the kind line stay sharp (tested 7 Dec: splitting the name hurts readability).
- Same tilt, light springs and glare as the holo inspect effect (`Holo Card Handoff (29 Nov).md`).

### Values ("Lam")
Units in `cqw` = % of card width. `dx`, `dy` = light position mapped to −1…1 (`(mx − 50) / 50`, `(my − 50) / 50`), from the existing light springs.

| Setting | Value |
|---|---|
| Ghost opacity | 0.5 |
| Offset range (follows tilt) | 3.4 cqw |
| Base offset (always there, even at rest) | 1.2 cqw |
| Red ghost transform | `translate(dx·3.4 + 1.2 cqw, dy·1.7 cqw)` |
| Cyan ghost transform | `translate(−dx·3.4 − 1.2 cqw, −dy·1.7 cqw)` |
| Sway (CSS `translate`, separate from the transform) | ±1 cqw x, 0.5 cqw y, 4.5 s ease-in-out loop; cyan ghost delayed −2.3 s |
| Blur | 0.3 px |

Keep these in one constant set (`DUBBEL_ZIEN`) so they can be tuned in playtests. Tested and not picked: Tipsy (opacity .32, offset 1.6, base .6, sway .4, 6 s) and Kachel (opacity .62, offset 6, base 2, sway 1.8, 3.2 s).

## Pack opening
- **Face-down glow:** two soft glows behind the card, one red `#ff2a3c` and one cyan `#00e6ff`, ~70%, offset to opposite sides by ~6% of the card width and swaying with the same 4.5 s loop, so the glow itself looks doubled. Same blur as the other finish glows. The finish glow wins over the rarity glow (as for Holo / Confetti).
- **Status line:** "Seeing double… Dubbel zien!"
- **Reveal order:** counts above Wavey and Holo, below Confetti (shown just before a Confetti card, if both are in one pack).
- After the flip, the ghosts fade in from 0 to full over ~400 ms, so the "double" happens after the reveal.

## Collection, Market and slabs
- Collection: add Dubbel zien to the finish filter; a copy shows its finish like the others.
- Market / slabs: works like the other finishes (finish is a property of the copy). Base price: Claude Code to set it between Wavey and Confetti, in line with the odds.
- Board tiles: static only (base offset, no sway) to keep the board calm.

## Odds (Claude Code decides)
- Must be **rarer than Wavey** (fewer per pack) and should stay below Confetti in value.
- Advice: roll once **per pack**; on a hit, one slot becomes a random substance card in Dubbel zien. Rolling only on substance cards that happen to land makes the real odds tiny and hard to show in the Store.
- Keep the rate in the pack config next to the other finish rates, and show it in the Store drop rates.

## Rules for the build
- Use the real card renderer; the prototype art is a placeholder.
- **Reduced motion:** no sway, no fade-in; ghosts keep the base offset only.
- Performance: two extra art copies per card. Only run sway on cards that are zoomed, inspected or hovered (same rule as the other finishes), never a full hand.
- Saves: existing copies are unaffected; `'dubbel'` is a new finish value only.

## Done when
- Finish renders on mouse and touch in Chrome, Firefox and Safari; text stays sharp.
- Only substance-tagged cards can roll it; tests cover the tag check and the odds config.
- Screenshots/GIF of a card, the pack opening and the Collection for Gandalf before merge.

## Other drunk ideas tested on 7 Dec (not picked)
Kringen (glass rings visible only in the light; printable), Druppels, Schuim, Wiebel.
