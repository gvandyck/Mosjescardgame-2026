> **23 Dec 2026: Bolle Kijk is dropped, Golfje takes its place.** Skip everything about Bolle Kijk below. For the foil library, follow `docs/proto-bench-v2/foil-library/README.md`.

# Golfje: the Metamorphopsia finish (22 Dec 2026)

Gandalf's pick from the Metamorphopsia page (https://claude.ai/artifact/3QSZWjD37YEeFEPwDMHtxL): **variant Golfje, strength Medium.**
Metamorphopsia = straight lines look wavy. On the card: **the whole art wobbles slowly, like warm air over a road, with a tiny red/cyan split.** Only the art bends; name, cost, effect text, kind line and frame stay sharp.

See it: serve `../prototype/` (`npx http-server`) and scroll to the third block, "Golfje". That page runs on a copy of the live card code with these drop-ins in it.

## The drop-ins (`drop-in/`)
| File | Goes to |
|---|---|
| `css/finish-golfje.css` | `prototypes/bench-v2/css/`, loaded right after `finish-dubbel.css` (index.html and cards.html) |
| `finish-layer.js` | `FINISH.golfje`, paste into `js/mosjes-cards.js` after `FINISH.dubbel` |
| `golfje-filter.svg.html` | the two SVG filters, once in index.html and cards.html, right after `<body>` |

## How the effect works (so nobody redraws it)
1. `FINISH.golfje` adds ONE copy of the art inside `.art` (under the fades): `<i class="gf"><b style="background-image:…"></b></i>`. The copy is 4% bigger than the art on each side (`inset:-4%`), so the bent edges never pull in empty, dark pixels.
2. The copy gets an SVG filter:
   - `feTurbulence` `baseFrequency="0.012 0.018"`, `numOctaves="2"`, `seed="4"`: a soft noise
   - `feDisplacementMap` `scale="20"`: bends the art with that noise. **20 = Medium** (Licht was 10, Lam 34)
   - then the red channel is moved +1.5 px and green + blue −1.5 px, and blended back with `screen`: the tiny red/cyan split
3. Two filters with the same numbers:
   - `#golfje-still`: the wave stands still. Used everywhere: grids, Vault, Market, hand, pack reveal.
   - `#golfje-live`: the noise slides (SMIL `<animate>` on `feOffset`: dx 0 → 30 → 0 → −30 px in 9 s, dy ±22 px in 12.6 s), so the wave drifts. **Only on the one live card**: `.mc.anim` or `.holo-3d.live .mc`.
4. **The live filter needs a wide region: `x="-60%" y="-60%" width="220%" height="220%"`.** With the normal −10% / 120% region the sliding noise runs out at the card edge, and a vertical line moves back and forth over the card. Gandalf saw that bug on 20 Dec; don't make the region smaller.
5. The copy also slides 0.6% with the tilt (`--dzx` / `--dzy` from `js/holo.js`, the same variables Fuzzy uses).
6. Animations Off and `prefers-reduced-motion`: CSS can't stop SMIL, so the CSS swaps the live card to `#golfje-still`. The bend stays, the drift stops.

## Same rules as Bolle Kijk in `../README.md`
Substance cards with art only, digital only, swaps to a random substance card like Fuzzy, kept OFF behind a switch (`golfjePct: 0` in `data/packs.json`), one "which finishes are on" helper, ids never removed once a player owns one, Firestore rules deployed before it can drop, and the same tests (seeded rolls unchanged at 0, survives save / slab / sell / trade / switch off).

## Open: ask Gandalf before building
1. **Golfje replaces Bolle Kijk, or comes next to it?** Both are the Metamorphopsia idea. Recommendation: replace (Golfje takes Bolle Kijk's place, odds and rules; drop `bolle`). Three digital substance-only finishes (Fuzzy, Bolle Kijk, Golfje) is too many.
2. **Name shown.** Other finish names are English (Dubbel zien became Fuzzy). Ideas: **Wobbly**, **Heat Haze**, or keep Golfje. Pick before the first copy exists: the id in saves is permanent (`golfje` is fine as an id whatever the shown name is).
3. Odds / value / lowest grade / ✦ marks: suggestion = the same as Bolle Kijk had (`0.1`% = 1 in 1000, value ×30, lowest grade 9.5, ✦✦✦✦).
4. Slab labels and the pull glow: no design yet. Suggestion: reuse Bolle Kijk's label grid (`bolle-label.svg`, it already shows bent lines) and its lime / violet pull glow under the `golfje` names. Show Gandalf before building.

## Things to watch
- **Too close to Fuzzy?** Both have a red/cyan split. Golfje's split is fixed at 1.5 px and small; Fuzzy's ghosts move and are big. Keep it that way.
- **Small cards:** the filter numbers are in pixels, tuned on a card about 220 px wide. On a 120 px Collection tile the wave and the split look stronger; on a 340 px inspect card weaker. If Gandalf finds a size wrong, add a small "-small" still filter (scale 12, split 1) for tiles, or set the live filter's `scale` from JS to `0.09 × the card's width in px` (one card at a time, so it is cheap).
- **Phone speed:** a still SVG filter on ~15 grid cards must be checked on a real iPhone (Safari) and a mid-range Android. If a grid stutters, show Golfje in grids without the filter (plain art + the finish tag) and bend only the live card.
