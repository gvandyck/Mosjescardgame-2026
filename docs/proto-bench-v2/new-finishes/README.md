> **23 Dec 2026: Bolle Kijk is dropped, Golfje takes its place.** Skip everything about Bolle Kijk below. For the foil library, follow `docs/proto-bench-v2/foil-library/README.md`.

# Two new finishes: Frosty and Bolle Kijk (21 Dec 2026)

**Goal: build both completely, but keep them switched off.** Gandalf decides later if and when they go live. Going live must then be: deploy the Firestore rules, change two numbers, push.

## What is here
| Path | What |
|---|---|
| `prototype/index.html` | Visual reference. It runs on a copy of the live card code (bench-live, 21 Dec) with the drop-ins below. Serve the folder (`npx http-server`), then open it. |
| `drop-in/css/finish-frosty.css`, `finish-bolle.css` | The card faces. Copy to `prototypes/bench-v2/css/`; load right after `finish-dubbel.css` (index.html and cards.html). |
| `drop-in/finish-layers.js` | `FINISH.frosty` and `FINISH.bolle`, to paste into `js/mosjes-cards.js` after `FINISH.dubbel`. |
| `drop-in/bolle-filter.svg.html` | One SVG filter, once in index.html and cards.html. |
| `drop-in/css/finish-new-extras.css` | Pull glow, slab labels and tags. Each block says which existing file it moves into. |
| `drop-in/img/card/` | Frost pictures (about 0.75 MB in total) and the two label grids. |
| `tools/make-frost.py` | How the frost was made. Not needed for the build. |

## The two finishes
| | **Frosty** | **Bolle Kijk** |
|---|---|---|
| Id in code and saves (permanent) | `frosty` | `bolle` |
| Name shown | Frosty (decided) | Bolle Kijk (working name, ask) |
| Look | Light window frost from the edges; four groups of ice plates flash at different tilts. Strength is decided (the light one). | One round patch of the art swells and shrinks and follows the light, with bent lines and a small red/cyan split. |
| Which cards | Every card in the Frosty Booster's pool | Cards with `substance: true` and art, like Fuzzy |
| Which packs | Frosty Booster only | Any pack with a shiny slot whose pool has substance cards (today 15 in Eclipse, 3 in Frosty) |
| Print | Printable as foil later | Digital only (show it like Fuzzy does) |
| Odds when live (proposal) | `frostyPct: 0.5` (1 in 200 Frosty Boosters) | `bollePct: 0.1` (1 in 1000, same as Fuzzy) |
| Value factor (proposal) | 8 (between Confetti 5 and Wavey 15) | 30 (same as Fuzzy) |
| Lowest grade (proposal) | 9 | 9.5 |
| Rank for sorting (proposal) | between Confetti and Wavey | next to Fuzzy, just below it |
| Status line at the pull | `Brrr… Frosty! ✦ <name>` | `Wait… is that card growing? Bolle Kijk! ✦ <name>` |

Note: `frosty` is also the id of the booster (`packs[].id`). Finish ids and pack ids live in different fields; keep it that way and never compare one with the other.

## The switch
- Add `"frostyPct": 0` and `"bollePct": 0` next to `dubbelPct` in `data/packs.json`, then run `tools/make-packs-js.cjs`. **0 = off.**
- While a finish is off, a player must not notice it: no copies from packs, boxes, deals, traders, gifts, bots or offers, and no option in any filter, sort, track, population or price list.
- The drawing code and the save code always know both ids, also when off. So if Gandalf switches one off again later, copies that players already own keep working. This is the rollback: set the number back to 0; never remove the ids once a player owns one.
- Use one helper for "which finishes are on" instead of checking the number in every file.
- For tests and for Gandalf's preview: show a finish while it is off only through the existing god mode / dev route, and never write such a copy to an online save.

## Places that list the finishes today
Search again before you build (`dubbel`, `'wavey'`); on 21 Dec it was:
- Draw: `js/mosjes-cards.js`, `js/holo.js` (`isFoil`), `js/mosjes-wear-look.js` (`FOIL`), `js/app/foil-shimmer.js`, `css/fx-foil.css` (these two have their own movement, so not in its list)
- Packs: `js/app/store.js` (`roll`), `js/app/packs.js`, `js/app/fx-pull.js` (`BUZZ`), `js/app/fx-pack.js`, `data/packs.json` (`hintGlow`)
- Copies and saves: `js/app/copies.js` (`FINISHES`, `NAMES`, `FINISH_RANK`, `rank`), `js/app/live/live-rules.js`
- Lists and names: `collection.js`, `coll-sort.js`, `copy-list.js`, `cond-zoom.js`, `deck-ui.js`, `profile.js`, `slabs.js`, `slab-look.js`, `vault-filter.js`, `vault-sell-ui.js`, `market-filters.js`, `market-ui.js`, `pop-ui.js`, `track-ui.js`, `ruil.js`, `trophy-rules.js`, `break-carousel.js` (all in `js/app/`)
- Market: `js/market/config.js` (toppers, `finish`, `finishMinGrade`, `sellPart`, `gradingFinish`, `topTen`), `js/market/offers.js`, `pop.js`
- Online: `firestore.rules` (the finish lists for slabs and for loose cards)

`rank()` in `copies.js` uses `FINISH_RANK.dubbel` as the top of the scale. Check foil-only cards still sort above everything if you renumber.

## Pack roll
- One roll per shiny slot, one version per card, as now. Add the new chances to the same roll, rarest first.
- With both numbers at 0, `Store.roll` must give exactly the same cards for the same random numbers as before (no extra `rng()` call). Test this with a seeded comparison against the old code.
- Frosty keeps the card that was rolled. Bolle Kijk swaps to a random substance card from the pack's pool, like Fuzzy.
- Trader boosters (`noDubbel`), foil-only cards and Duure's shiny-Mosje rule: neither new finish applies.

## Online rules: the order matters
`firestore.rules` is **not** deployed by the push to bench-live. If a player pulls a new finish before the new rules are live, saving or selling that slab fails. So the go-live order is always:
1. Deploy the rules (`firebase deploy --only firestore:rules --project mosjes-bench`).
2. Push the code to bench-live with both numbers still 0. Check that the live game is unchanged.
3. Later: change the numbers and push again.

Write these steps in `GO-LIVE.md` in this folder. Gandalf gives the go for each step.

## Phone speed
- Frosty has up to 7 picture layers on a card. Only opacity moves on cards that move by themselves. Cards in a hand and on the board stand still.
- Bolle Kijk uses its SVG filter only on the one big or touched card. In a grid it only scales.
- Not tested yet: a real iPhone (Safari) and a mid-range Android phone. If the filter is slow or wrong in Safari, drop the filter there; the patch still swells without it.
- If 15 Frosty cards in a Collection grid are not smooth, show only `.fz-fern` and one plate group in grids.
- Load the frost pictures only when a Frosty copy is on screen (they are CSS backgrounds, so check that nothing loads while the finish is off).

## Tests
- Off: no new finish in 100,000 seeded rolls of every pack; same rolls as before; no new option in any list; the rules accept the ids.
- On (numbers set in the test only): the chances match, Frosty only from the Frosty Booster, Bolle Kijk only on substance cards with art, lowest grades hold.
- A copy of each finish survives save, load, slab, sell, undo, trade and an "off again" switch.
- Screens at 390 px and 1280 px: big card, pack pull, Collection, slab 8 and slab 10, light theme. Animations Off and reduced motion stand still.

## Ask Gandalf
1. The name for Bolle Kijk. Other finish names in the game are English (Dubbel zien became Fuzzy). Suggestion: **Wonky**.
2. Odds, value factors and lowest grades above: OK?
3. The ✦ marks (Holo ✦ to Fuzzy ✦✦✦✦): what do the new ones get? Suggestion: Frosty ✦✦, Bolle Kijk ✦✦✦✦.
