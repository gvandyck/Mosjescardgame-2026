# Eclipse booster + drag-to-rip (Bench v2), 29 Nov 2026

Branch `feat/booster-rip`. It started from `feat/holo-inspect`, which is now merged into `proto/bench-v2` (fcab1b1, pushed). So this branch adds only its own commits, and it merges cleanly into `proto/bench-v2`. **Not merged.** Gandalf decides.

## Gandalf's calls (29 Nov)
- Start from `feat/holo-inspect`. That branch has the real card back (`img/card-back.svg`) and the holo effect.
- **Price and name:** the pack has the new look, and the Store's coin prices stay (100, or 5 for 400). The pack itself shows no price and says "Set 1".
- **Tier row = our 4 rarities** (● ◆ ★ ★-shiny). "★★★★★ cards" in the brief means our **Holo Rares**.
- From that: the face-down glows are **gold = Rare** and **holo light = Holo Rare**. Common and Uncommon don't glow. The rainbow glow is built but no rarity uses it yet. All of this is set in `data/packs.json → booster.hintGlow`.
- The Holo Rare status line reads "Holo Rare! Worth slabbing." because the brief's "★★★★★ full-art holo!" doesn't fit our rarity names.

## Where things live (prototypes/bench-v2)
| What | File |
|---|---|
| Config: `cards: 5`, `set: "Set 1"`, `showPrice: false`, flavour line, `hintGlow` | `data/packs.json` → `booster` (run `node tools/make-packs-js.cjs`; it checks that `cards` matches the booster's slots) |
| Rip maths (pure): outline, tear, tip, clip polygons, skew, drag / release / spring-back | `js/eclipse/geom.js` |
| Pack face (HTML layers + config text) | `js/eclipse/face.js`, `css/eclipse.css` |
| Static art layers (art, crinkle, crimps/pillow/creases) | `img/eclipse-*.svg`, made by `node tools/make-eclipse-pack.cjs` (the Obby mark comes from the card back) |
| Drag-to-rip, finish, card stack | `js/app/rip.js` |
| Deal (FLIP) + reveal row + flips + glows | `js/app/reveal.js` |
| Screen flow (sealed → opening → reveal → summary) | `js/app/packs.js`, `css/screens/packs.css` |
| Store tile (tilts with the holo springs) | `js/app/store.js` `packFace()` |

## How the brief's numbers map
- Layers are clipped to the outline polygon (40 teeth, 0.55% deep; 1.5% pinch easing out by 30% / 70%; V-notch to 3.6% at 10%; dashed "◂ TEAR HERE" at about 10.4%).
- Static layers are images, so tearing only re-clips them and never re-runs the crinkle filter. Per frame, only 2 clip-paths, 1 transform and 1 CSS variable (`--rip-dash`) change.
- The flap's hinge is folded into the transform: `translate(tip, y) skewY(...) translate(-tip, -y)`. That way the per-frame change is one transform.
- The torn edge's glow is a wider indigo stroke, not `drop-shadow`. The filter cost about 13 ms per frame in WebKit.
- The text is HTML between the art and the crinkle so the pill can come from the config. The images can't use Sora (an SVG in an `<img>` can't load web fonts).

## Tests
- `tests/proto-bench-v2/rip.test.ts` (vitest, in `npm test`): outline, notch, tear steps and bounds, tip, clip polygons, skew, 0.55 threshold, 0.98 auto-finish, spring-back.
- `tests/proto-bench-v2/packs.spec.js` (Playwright): button rip, the deal, lowest rarity first, flip by tap, statuses, haul; touch drag (CDP) past 0.55; spring-back at or under 0.55 and "doesn't mend"; 0.98 while held; only the top 30% starts a rip; holo hint, foil and Slab it; reduced motion; desktop mouse rip with a frame-time check; Store tile tilt.
- Browsers: Chromium all green, 16.7 ms frames while tearing. Firefox (older 1497 build) runs the desktop tests green. Headless WebKit on Windows runs the desktop tests green but at 34 ms per frame, against 25 ms when idle; that's not representative of Safari. **Real Safari/iOS has not been checked.**

## Open
- Real-device check on the Pixel 8 Pro, and Safari if anyone has a Mac or iPhone.
- `eclipse-rip.png` (animated PNG, about 10 MB) is next to this file and is not committed.
