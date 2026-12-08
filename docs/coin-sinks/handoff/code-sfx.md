# Handoff: sound effects + Sound switch (feature/bench-sfx)

For the 8 Dec coin-sink BOSS chat. Branch `feature/bench-sfx`, based on `origin/bench-live` (84e69824). Not pushed.

## What changed
- `prototypes/bench-v2/audio/`: flute-reveal.mp3, cash-register.mp3, whoosh-a.mp3, whoosh-b.mp3 (from Gandalf's Downloads).
- `js/app/sfx.js` (new): `window.MosjesSfx` with `setting`, `on`, `flute`, `whoosh`, `cash`. Saved per device in `mosjes.bench.sound` (default On).
  Flute is throttled to one per 900 ms (Reveal all).
- `js/app/reveal.js` `deal()`: a whoosh when each card leaves the pack, and another when it lands on the table (whoosh-a, always the same one; whoosh-b removed 8 Dec).
- `js/app/packs.js` `flipped()`: flute for the top 3 pulls: rare, holo, confetti.
- Sell sounds (cash register) on a successful shop sale: `js/app/slabs.js` (`sellCopy`), `js/app/sell-pick-ui.js` (`go` and `bulk`).
- `js/app/profile.js` + `css/screens/profile.css`: a **Sound** row (On / Off) under Animations and Look, same styling. Index: `index.html` loads `js/app/sfx.js` before `rip.js`.

## Merge notes
- `js/app/profile.js` is also in the profile-flex / coin-sink release area: the only change is `soundBox()`, its line in `render`, and the click handler branch for `.pf-sound`.
- `sell-pick-ui.js` and `slabs.js` get one line each in the sell paths.
- Marketplace sales (`market-sell.js`) do NOT play the cash sound yet. Say if you want it there too.

## Not verified
- Not played in a real browser yet (no ear test). Syntax checked with `node --check` only.
- Gandalf to listen and tune: volume, and whether the placed-whoosh (second one per card) is too much.

## Final sound set (8 Dec, approved by Gandalf: "perfect")
- Card fly from pack to board: `audio/send.mp3`, volume 0.14 → 0.07 after the level tweaks (see commits).
- Card turned: `audio/turn.mp3`, volume 0.16.
- Holo / rare / confetti reveal: `audio/flute-reveal.mp3` (the epic flute file), volume 0.35, 350 ms into the build-up.
- Shop sale: `audio/cash-register.mp3` (cashier ching), volume 0.28.
- Sound on / off on the Profile page.
