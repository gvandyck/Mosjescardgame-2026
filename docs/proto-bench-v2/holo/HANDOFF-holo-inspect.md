# Handoff: holo inspect effect in Bench v2 (29 Nov 2026)

Branch `feat/holo-inspect` (cut from `proto/bench-v2`). Built from `holo-card-handoff.md` + `holo-card-prototype.html` (both in this folder). Not merged: waits for Gandalf's OK on the screenshots/GIF.

## What was built
- `prototypes/bench-v2/js/holo.js` (`window.MosjesHolo`) + `css/holo.css`: tilt toward the pointer, glare on every card, foil layers (rainbow wash + foil lines, sweep, the three Tier 5 glints) on foil cards, the pop-out. Springs, transform and light layers exactly as the handoff's table; one rAF loop for all cards, stops when idle (items are forgotten at rest). Frame-rate independent: a slow frame runs extra spring steps (max 6), so a 30 fps phone doesn't play it in slow motion.
- `HOLO_STRENGTH = 0.5` (foil opacity × 0.5 of the prototype) at the top of `holo.js`.
- Back face: the chosen 31 Oct card back, `prototypes/bench-v2/img/card-back.svg` (from `docs/design/final-card-designs/card-back.svg`, commit b391a6c; Card Back.md). Shown as an `<img>`, so its tiny side labels use the system font instead of Sora.
- **Collection** (`js/app/collection.js`): grid cards tilt + glare on hover; tap a card → it flies from the grid into the viewer, spinning one turn (back halfway), the copies / rarity / Condition block fade in around it. Tap the card again, Close, Escape or the backdrop → it flies back into its grid slot, spinning the other way. Finger drag on the open card tilts it (`touch-action: none`).
- **Game**: hand cards (`UI.holoFace`, range 0.6, mouse only: the hand scrolls with a finger) and the card in every sheet (`UI.holoCard`: inspect Mosje, read card, hand card, Respond?; a sideways finger drag tilts, up/down still scrolls). Board tiles: nothing.
- **Slabs** (Gandalf, 29 Nov, via the parent chat): the whole slab (case + label + card) tilts as one object, same springs; glare on the case (`MosjesHolo.caseGlare()`), holo/sweep/glints on the card only for Holo Rares (`layers(html, id, { glare: false })`), on top of the slab's own `.foil` shine. On the Graded result and the slab detail (`slab(s, { holo: true })` in `js/app/slabs.js`) and on the showcase slab in Collection's Slab Vault (`slabHtml(s, 'big')`). A finger on the slab tilts it (`touch-action: none`); scroll beside it.
- Reduced motion: springs snap, no spin, tilt × 0.3, glints still.
- Glints only twinkle while you look at the card (hover / open), per the Card Design Spec.
- Test: `tests/proto-bench-v2/holo.spec.js` (desktop 1920×1080: foil set = Holo Rares, hover tilt + glare, idle loop, pop-out + real back + settle, Escape and tap-to-close; reduced motion; game hand + sheet tilt, no tile hosts; phone tap open/close; slabs: result/detail/showcase tilt, glare on the case, foil only on a Holo Rare). Also passes in WebKit (Safari engine); Firefox isn't installed for this Playwright version.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- Game: Bench v2 ("the one we are building now").
- Foil: **Holo Rare only** (`MOSJES_PACKS.rarity[id] === 'holo'`): Jeffrey, Michelle, Alyssa, Ronald Dr. Phill-Osoof. Bench v2 has no Ultimates / ★★★★★.
- Pop-out: the card **flies into the viewer**; the info stays.
- Board tiles: **no effect**.

## Open / notes
- Backdrop blur (5 px) is costly in software rendering (headless: 20 fps over the 1920 grid); on a GPU it's fine. Dropped when the Condition block makes the backdrop near-solid anyway.
- Not checked in Firefox/Safari yet (only Chromium headless + Gandalf's Pixel to come).
