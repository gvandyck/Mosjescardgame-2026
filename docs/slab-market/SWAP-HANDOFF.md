# Swap (slabs for slabs between players): HALF BUILT, 8 Dec 2026

Branch `feature/slab-trading` (from origin/bench-live a4f3dd7e). Stopped on the usage limit. Nothing tested, nothing
wired into index.html, so the game is unchanged. No rules changed, nothing pushed or deployed.

## Done
- `js/market/swap.js` (pure rules), `js/market/swap-local.js` (?local market), `config.js` `swap: {days 7, maxSlabs 5, maxUp 6}`.

## Design
A slab that is put up or offered LEAVES the save and is held by the board, so no existing sell/list/grade/sign/Daggoe code
needs a lock check, and old tabs can't unlock it. A slab received is marked `swapped` (no XP).

## Left
1. `js/market/swap-fire.js` (same methods as swap-local). `swapPosts/{id}` {owner, ownerName, slab, at, ends, status
   open|done, offer}; `swapOffers/{postId_uid}` {post, owner, ownerName, from, fromName, slabs, want, at, status
   open|accepted|declined}. Each move is one `F.act` transaction; escrow holds the raw stored slab (as ruil-fire.js does).
   Accept = owner gets the offered slabs, post done, offer accepted; the offerer's game then collects (add slab, delete
   both). Wrap `F.keep` to collect, take back declined/gone/expired offers and expired posts. News in
   `marketPlayers/{uid}.swapNews`. Add live subscriptions in fire-mirror.js that never block the Market.
2. `firestore.rules`: both collections. On the way out: before.hasAll(list), !after.hasAny(list), size drops by n,
   list.toSet().size() == n. On arrival: the appended slabs differ only in the owner fields (OWNERS in swap.js, plus at,
   swapped). Offers readable by `from` and `owner` only; allow `get` when the doc does not exist.
3. Strip `swapped` in `F.bare`, local-service `bare`, undo-local `plain`, ruil `OWNERS`. Skip `s.swapped` in level.js
   `owned()` and `start()`, and in trophy-count.js `fromSlabs`.
4. Screens: Market tab "Swap" (route market-swap) with news, offers for you, up for trade, yours; slab picker; "Put up for
   trade" on the slab page; "For trade" tiles in the Vault; app-nav, app-head NAMES, market-dev ROUTES; lobby news
   (`newSwaps`); css/screens/swap.css (no borders, names wrap).
5. Tests: local browser spec; emulator spec with two accounts (own BENCH_PORT); screenshots; LOOPHOLES.md.

## Open
- Questions sent to the main chat (several offers per slab, held while up, 7 days, Daggoe's Traded Slab): built as
  recommended (no, held, 7 days, not tradable).
- Loophole to tell Gandalf: a second account can swap good slabs to a main account for junk (no coin cap like listings).
