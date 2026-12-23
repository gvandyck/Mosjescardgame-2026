# Foil library (23 Dec 2026)

**Goal: one place with every foil, on real cards, so Gandalf can pick later which ones go in the game. Nothing goes live now.**
This job is only the drawing and one dev page. No packs, saves, Market, slabs or Firestore rules yet.

## What is here
| Path | What |
|---|---|
| `prototype/index.html` | How it must look: all 12 foils on real cards. It runs on a copy of the live card code (bench-live, 23 Dec) with all drop-ins in it. Serve the folder, then open it (not with `file://`: WebGL can't read the art there). |
| `drop-in/glitch/` | Glitch, copied from the local branch below. |
| `drop-in/js/foil-fx.js` | The five new effects: shaders + the code that draws them. To `prototypes/bench-v2/js/`, load it **before** `mosjes-cards.js`. |
| `drop-in/css/finish-fx.css` | To `prototypes/bench-v2/css/`, after `finish-dubbel.css`. |
| `drop-in/finish-layers-fx.js` | Paste into `js/mosjes-cards.js` after `FINISH.dubbel`. |
| `reference/` | Two pictures of the prototype. |

## The foils
| Foil | Id | Status | Where |
|---|---|---|---|
| Holo, Confetti, Wavey, Fuzzy | `holo` `confetti` `wavey` `dubbel` | live | the game |
| Frosty | `frosty` | made, switched off | local branch `claude/three-foils-off-3d15d1` (newer than `../new-finishes/drop-in/`) |
| Golfje = Woozy | `woozy` | made, switched off | the same local branch. The prototype here still draws it as `golfje` |
| Glitch | `glitch` | made, switched off | the same local branch; copy in `drop-in/glitch/` |
| Hittegolf (heat haze) | `hittegolf` | new | here |
| Brandgat (burning paper) | `brandgat` | new | here |
| Coderegen (code rain) | `coderegen` | new | here |
| Plons (water ripple) | `plons` | new | here |
| Korrel (dither) | `korrel` | new | here |

**Bolle Kijk is dropped** (Gandalf, 23 Dec: "I don't like it, remove"). Don't build it, also not from `../new-finishes/`. Golfje takes its place.
**Golfje has a new hover** (23 Dec): around the mouse the wave goes away and you see the straight art. It is in `finish-golfje.css` on this branch, so use this version.

**Storing is dropped** (23 Dec): Gandalf likes his own random Glitch more.
**The local branch** `claude/three-foils-off-3d15d1` (22 Dec, not on GitHub) already has Frosty, Woozy and Glitch built and switched off, with `js/app/foil-focus.js`, tests and `docs/proto-bench-v2/NEW-FOILS-22-dec-2026.md`. Use those versions, not the older drop-ins. Port one thing to Woozy: the calm spot around the mouse from `finish-golfje.css` (mask on the live copy, with the normal art under it).
**Korrel** (23 Dec): less extreme, and random patches clear the dots away. The patches come from drifting noise and never repeat.

The five new ones: strength **Soft** = `.6` in `STRENGTH` (Gandalf's pick). The names are working names.
The **fire foil** Gandalf does not like is `css/donor-foil/fire.css` (looks `fire`, `fire-2`, `fire-3`), seen on `donor-foil-play.html` on the same local branch.

## How the five work
- `FINISH.<id>` puts one `<canvas class="fxc">` inside `.art`, over the `<img>` and under the fades. Name, cost, text and frame stay sharp.
- One hidden WebGL canvas draws all cards in turn and copies the result to each card's own 2D canvas. Never give each card its own WebGL context: a browser only allows a few.
- A card stands still (drawn once) unless it is `.mc.anim` or its `.holo-3d` is `.live`. So a hand, the board and grids cost nearly nothing after the first draw.
- The light is `--dzx` / `--dzy` from `js/holo.js`. Add all new ids to its `isFoil`.
- Brandgat: the edges slowly burn in and pull back, about 24 s for one round, with a moment where the whole card is clean. Every round burns another shape. A still card shows the burnt look.
- Plons: small, slow rings (Gandalf, 23 Dec: the first ones were distracting).
- Brandgat: the burn hole only comes with a pointer. Without one only the edges burn, so a face is never covered.
- The clean spot at the pointer (Coderegen, Korrel, Golfje / Woozy) is one long soft fade. You must never see the edge of a circle (Gandalf, 23 Dec).
- Coderegen: the art is the base and stays easy to see; the code only lights up in the falling trails (Gandalf, 23 Dec). At the pointer the code goes away.
- No WebGL, no art, or a lost context: the plain art shows.
- Animations Off (`html[data-anim=off]`) and reduced motion: everything stands still.

## The page to build: `prototypes/bench-v2/foils.html`
- A dev page like `cards.html`: not linked from the game, `noindex`. It uses the real files of the game (`js/deck.js`, `js/mosjes-cards.js`, `js/holo.js`), no copies.
- Three groups: new picks, made earlier, live now. Each foil on a card that fits, "Show on" for **any card with art** from the deck, "Show plain cards", Pick buttons (remembered) and "Copy my pick".
- One list of foils (id, name, status, example card) in one file, so a next foil is one line.
- No outlines around cards or boxes. Selected buttons in Obby red.

## Must stay the same
- `FINISHES`, `NAMES` and `FINISH_RANK` in `js/app/copies.js`, `data/packs.json`, `firestore.rules`, the Market and the slabs: **don't change them** any further than `claude/three-foils-off-3d15d1` does (`newFoils.on` stays `false`). The five new foils get no entry there. A player can't get, see or save a new foil.
- The game page (`index.html`) should not load the new files yet. `mosjes-cards.js` must work without `foil-fx.js` (the drop-in checks this).

## Check
- Every foil at 390 px and 1280 px: still, moving, with the pointer. Compare with the prototype.
- Scroll the page up and down 10 times: still 1 WebGL context, no errors.
- WebGL off: plain art, no errors. Animations Off and reduced motion: nothing moves.
- The existing tests are green, and the game looks the same as before.
- Not tested yet: a real iPhone and a mid-range Android.

## For later, when he picks
- Hittegolf and Golfje both bend the art, and Glitch and Fuzzy both split the colours. Advise him to take one of each pair.
- Then use the plan in `../new-finishes/README.md` (switch at 0, Firestore rules first).
