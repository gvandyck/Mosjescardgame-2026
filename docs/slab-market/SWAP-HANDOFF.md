# Swap (slabs for slabs between players): built and tested, NOT released (8 Dec 2026)

Branch `feature/slab-trading`, with origin/bench-live up to 02a65612 merged in. Nothing pushed, no rules deployed, no
live data written. It waits for Gandalf's OK.

## What a player gets
Market tab **Swap**: put a slab up, others offer 1 to 5 slabs for it, the owner says yes or no. No coins.

## Gandalf's rulings
- A slab that is up or offered is locked: no selling, listing, grading, signing or handing to Daggoe until taken back.
  The Vault shows it under "For trade".
- No time limit. It goes back when the owner takes it down, the offerer takes the offer back, or the owner says no.
- Daggoe's Traded Slab may be swapped, and can still never be sold, also by its new owner.
- Tab name "Swap".

## How it works
A slab that is up or offered LEAVES the save and sits in `swapPosts` / `swapOffers`, so no sell, list, grade or sign code
needs a lock check and an old tab can't unlock it. Every move is one transaction. After a yes the offerer's own game
collects the slab the next time it is open (also from the Home screen). Cert, No., case colour and signature travel with
the slab. A slab you get is marked `swapped`: no XP, not counted as graded by you.

## Releasing it
1. Merge the newest `origin/bench-live` first. Never deploy older `firestore.rules` than the live ones.
2. Deploy `firestore.rules` before or together with the code. Code without the new rules: the Swap tab says it is not
   reachable, the rest of the Market works. Rules without the code: nothing changes.
3. Taking it back out: slabs that are up or offered live only in `swapPosts` / `swapOffers`. Let players take them back
   first, or move them back by hand; removing the code alone strands them.

## Rules change
One new block, `===== SWAP =====`, before the final catch-all: `swapPosts`, `swapOffers` and their helpers. No existing
rule changed.

## Shared files changed (for merge conflicts)
`firestore.rules`, `index.html`, and in `js/`: `app/app-head.js`, `app/app-nav.js`, `app/dashboard.js`, `app/level.js`,
`app/market-dev.js`, `app/market.js`, `app/ruil.js`, `app/slabs.js`, `app/trophy-count.js`, `market/config.js`,
`market/fire-act.js`, `market/fire-mirror.js`, `market/local-service.js`, `market/undo-local.js`.

New: `js/market/swap.js`, `swap-local.js`, `swap-fire.js`, `js/app/swap-screen.js`, `swap-pick.js`,
`css/screens/swap.css`.

## Tests (8 Dec)
- `tests/proto-bench-v2/swap.spec.js` (two profiles on one device) and `cloud/swap-live.spec.js` (real accounts on the
  emulator: swap while the offerer is away, no, take back, take down, two offers, yes and take back at once, hand-written
  database attempts).
- Passed: those, the nearby Market, Vault, Home and Daggoe browser tests, the Bench unit tests, `market-live`,
  `market-tamper`, `trader-live` and `hostile-slab` on the emulator.
- Fails with and without this branch: `desktop-nav.spec.js` "Market banners share a row" (3 banners where it expects 2).
- Not run: the other emulator specs and the rules unit tests (`cloud/*.cloud.mjs`). Not tried on a real phone.

## Limits (see LOOPHOLES.md)
- A second account can hand good slabs to a main account for junk.
- While a slab is up or offered it is not counted in its owner's collection, worth or trophies.
- At most 6 slabs up per player is checked by the game only, not by the database.
