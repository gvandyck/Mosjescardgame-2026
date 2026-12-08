# Slab Studio screen (screen-studio chat, 8 Dec 2026)

Branch `feature/slab-studio-screen`, from `bench-live` a10fb2dc. Local: not pushed, not deployed, no live data written.
**No `firestore.rules` change.**

## What it does
`#slab-studio`, opened with the "Slab Studio" button on a slab's page: pick a case colour and see it on your slab → Pay 500
→ "Swap the case?" with the risk → "Clean swap" or the damaged slab. Opens at level 5.

The 5% risk is now built (`js/app/studio.js`): half a grade lower, a 10 loses its "No.", also for a Wavey 10 and when going
back to Clear. So the "Not built" line in `RELEASE-coin-sinks.md` ("Still to do") is done; that file is not edited.

Case colours show on every slab drawn with `MosjesSlabs.slab()` and on the Collection's small slabs.

## Shared files touched
- `index.html`: two added lines (the two stylesheets after `css/screens/slabs.css`, `studio-ui.js` after `js/app/slabs.js`).
- `js/app/slabs.js`: three one-line edits (case class in `slab()`, the button on the slab page, `numberOld` only numbers a
  slab that is still a 10).
- `js/app/sinks-config.js`: the `studio` section only (`risk: { chance: 0.05, step: 0.5 }`).

Not shared with the other screens: `js/app/studio.js`, `js/app/slab-look.js` (`caseCls`), `js/app/collection.js` (one line).
`studio-ui.js` adds itself to the Vault tab (`MosjesNav.NAV`) and the level-up text (`MosjesSinks.level.announce`).
New: `js/app/studio-ui.js`, `css/screens/studio.css`, `css/slab-cases.css`, `tests/proto-bench-v2/studio.spec.js`.

## For the merge
- Warnings use `var(--warn-fill, …)` / `var(--warn-text, …)`: they pick up the Weekend Trader's tokens by themselves.
- Slabs drawn by other screens get case colours for free. Class names: `studio-` is this screen, `st-` is the starter deck.

## Choices made while building (not in the design)
- The first swatch is "Clear" ("Original" on a Wavey 10), where the canvas says "Current".
- A Traded Slab can get a new case too, so it can drop to 9.5. Its autograph stays.
- A damaged Wavey 10 loses its black glass (only a 10 has it).
- Damage marks the corners or the surface only. A grade 1 cannot get worse.
- The dice roll on the player's device, so a player who knows the tools could skip the risk (`LOOPHOLES.md` not edited).

## Tests run
- Browser: `studio.spec`, `slabs.spec`, `slab-numbers.spec`, `profile.spec`: 39 passed.
- Unit: slab-sinks, level, ledger, market, market-online, market-loops: 121 passed.
- Not the full suite.
- Not run here: the emulator rules tests (no rules change).

## Merged since
`origin/bench-live` 042eaaae (Weekend Trader) is merged into this branch without conflicts. After that:
`studio.spec` + `slabs.spec` + `trader.spec` 21 passed, the Collection specs 17 passed.
Dry-run merge with `claude/screen-showcase-179e6f` 7ed4e809: clean. With `ui/shop-screen` fa16e110: one conflict in
`index.html`, between the Trader's stylesheet line and the shop's three (it happens against `bench-live` alone too): keep all.

Later `origin/bench-live` fb4d1236 (pack rip sound) was merged in, also without conflicts. Re-run on its own `BENCH_PORT`:
69 browser tests passed (studio, slabs, slab numbers, Trader, profile, Collection, tear sound, monsteros) and the 121 unit tests.
Then a74098a8 (gift) was merged in: `gifts.spec` + `studio.spec` 13 passed.
