# Swap (slabs for slabs between players): LIVE since 9 Dec 2026 (bench-live a5e4b018)

Released after Gandalf said "Yes, deploy Swap" in chat. Order followed: fresh backup
(`Documents/Mosjes-backups/2026-12-09-before-swap-release`, checked complete; all 42 real slabs pass what Swap needs),
merge of origin/bench-live (deployed rules were the same as bench-live's; mine only add the SWAP block), rules deployed
alone (`--only firestore:rules`), push without force, Actions deploy green, Swap files served. Before the release the
two-account emulator tests (19 online incl. 4 Swap), 399 unit tests and the local Swap/Market/Vault tests passed. Failing
before and after Swap (not from it): phone-width "Long pages" (Market height), cloud economy.spec (8 packs vs 7),
slab-sinks rules tests (6, same on plain live rules). Not tried on real phones yet.

Why 4 Swap online tests once failed (9 Dec, looked at after the release): not found, not reproducible. The same code
and the rules that are live now pass 4 of 4, three times in a row (12 runs), and again after the other online tests ran
first; no "maximum of 1000" step errors. The failing run was on a private emulator that was gone afterwards, so it was
most likely that run (a test setup problem), not Swap or the rules. If it comes back: start a fresh emulator
and run `swap-live` alone first.

Roll back: revert the Swap commits on bench-live and deploy the older `firestore.rules` (backup folder above is only for
data; slabs up for trade sit in `swapPosts` / `swapOffers`, so take them down first or put them back by hand).

Rules limit to remember: one rule may take 1000 steps. An offer of 5 slabs is only lightly checked (`offerable`); the game
leaves a broken one unseen (`swap-fire.js`, `drawable`). Do not add checks to `validSlab` without testing a 5-slab offer.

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
From the worktree, in this order:
1. `git fetch origin bench-live` and `git merge origin/bench-live`. Never deploy older `firestore.rules` than the live ones.
2. In `prototypes/bench-v2`: `npx firebase-tools deploy --project mosjes-bench --only firestore:rules` (not `bench:deploy`).
3. `git push origin HEAD:bench-live` (no force).

Code without the new rules: the Swap tab says it is not reachable, the rest of the Market works. Rules without the code:
nothing changes.
Taking it back out: slabs that are up or offered live only in `swapPosts` / `swapOffers`. Let players take them back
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

## Tests (8 and 9 Dec, on the merged version)
- `tests/proto-bench-v2/swap.spec.js` (two profiles on one device) and `cloud/swap-live.spec.js` (real accounts on the
  emulator: swap while the offerer is away, no, take back, take down, two offers, yes and take back at once, hand-written
  database attempts, broken records).
- Passed: those, all emulator browser specs but one, the rules unit tests but seven, the Bench unit tests (387), and the
  nearby Market, Vault, Home, Daggoe, level and Auto battle browser tests.
- Fail with and without Swap: `desktop-nav.spec.js` "Market banners share a row" (3 banners, expects 2),
  `cloud/economy.spec.js` (8 packs opened, expects 7), and 7 in `cloud/slab-sinks-rules.cloud.mjs` (they still expect
  Daggoe on Friday).
- Not tried on a real phone.

## Limits (see LOOPHOLES.md)
- A second account can hand good slabs to a main account for junk.
- While a slab is up or offered it is not counted in its owner's collection, worth or trophies.
- At most 6 slabs up per player is checked by the game only, not by the database.

## Coins on a swap (14 Dec 2026)

Both players may add coins (any amount they have). The coins leave the save with the slab, sit on the post or offer
(`coins`), and come back or go across with it (`js/app/swap-coins.js`, `js/market/swap*.js`, rules `coinsOut`/`coinsIn`).
Ledger reason `swap-coins`; no XP. A tab older than this release is refused when it tries to move a swap that has coins.
