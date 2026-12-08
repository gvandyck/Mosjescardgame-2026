# Handoff: profile flex logic (phases 3, 6, 8 and weekly rent), 8 Dec 2026

Branch `feature/profile-flex`, from `origin/bench-live` (5a49e56c). Local only: not pushed, nothing deployed, no live data.
**Logic only, no screens.** Phase 7 (Gouden Pack) is not built.

## Gandalf's answers today
- Away for weeks with auto-renew on: **every missed week is paid**, oldest due day first, until the coins run out.
- Friend set trophy: **Brons** = a 10 of every Mosje of that friend, **Zilver** = all shiny (Holo or better),
  **Goud** = all Confetti or better.
- Top Tier trophy: **Brons / Zilver / Goud** = The Protector in Holo / Confetti / Wavey.
- Market tycoon: **only sales to the shop count** (ledger reason `sell`; not `friend-sell`, not `trade`).

## Choices I made (check them)
- A higher trophy tier costs that tier's full price (no discount). You can skip straight to the highest one you reached.
- A placed trophy stays, also after you sell what earned it. Unplaced ones follow what you have now.
- Collection trophy: Zilver and Goud need exactly Holo / exactly Confetti of every card (the plan's words).
- Friends: Tuk is Michelle, DJ 80/20 is Gandoe (the friend tags in `src/data/mosjes.js`).
- `graded` starts once from the slabs you still have that you did not buy, plus the grader. `salesCoins` starts at 0.
- Level gates from the plan: Vitrine 6 at level 20, playmats at level 30.
- "Uitgelicht": `sleeve-eclipse` and `mat-woonkamer` take turns, each only buyable in its week.
- **All item ids, names and prices in `sinks-config.js` are placeholders** until the designs are signed off. Changing an id
  or adding a picture drop also means changing the lists in `firestore.rules` (`flex-rules-sync.test.ts` checks this).
- Open: should a Traded Slab (`s.ruil`) count for a friend's set or the Collection trophy? Today it does (any slab counts).

## Files
| File (`prototypes/bench-v2/js/app/`) | What |
|---|---|
| `sinks-config.js` | section `MosjesSinks.flex`: every number |
| `rent.js` | `MosjesRent`: start, setAuto, due, settle, status, seen |
| `flex-shop.js` | `MosjesFlexShop`: Vitrine slots, sleeves, playmats, pictures: state, get (buy or rent), equip, worn, slots, featured |
| `trophy-rules.js` / `trophy-cabinet.js` | `MosjesTrophyRules` (reached, progress) / `MosjesTrophies` (place, view, placed) |
| `trophy-count.js` | `p.stats.graded` and `p.stats.salesCoins`, from the ledger's events |
| `numbered.js` / `numbered-store.js` | De Gouden Mos and limited drops: rule / shared list (`numbered/{key}`) |
| `vitrine.js` | `MosjesVitrine`: which slabs show (3 to 12), pick and unpick |
| `flex-share.js` | what friends see: `benchFlex/{uid}` plus Vitrine pages |
| `flex-run.js` | settles due rent by itself (start, screen change, every minute). Does nothing without the ledger |

Also touched: `autobattle-pool.js` (decks carry `sleeve`, `mat`, `pic`), `cloud-save.js` (`flex` in `KEYS`),
`index.html`, `firestore.rules`.

## Rules must deploy BEFORE the code
All in blocks marked `coin sinks: profile-flex`:
- `players`: new field `flex` (shape bounded); `keepsFlex()` refuses a write from an old tab that would wipe it.
- `benchDecks`: optional `sleeve`, `mat`, `pic` (listed ids or `''`). Only written once a player has `p.flex`.
- New `benchFlex/{uid}` and `benchFlex/{uid}/vitrine/p1..p3` (3 slabs per write). `benchProfiles` is unchanged, so the
  profile itself gets no closer to the 1000-expression limit.
- New `numbered/{key}`: append only, one per player, coins must drop by exactly the price in the same write.

New save: `p.flex { own, rent, wear, trophies, mos, gone }`, `p.stats.graded`, `p.stats.salesCoins`.

## Merging with the sibling branches
- `sinks-config.js` is added by several branches: keep every `Object.assign` section. In `index.html` keep one tag for it
  (the ledger's, before `ledger.js`) and keep my other tags; `flex-run.js` goes last, before `boot.js`.
- `cloud-save.js` KEYS and `validPlayer`'s `hasOnly`: keep both `ledger` and `flex`.
- The Vitrine pages are built with `MosjesShare.summary` and checked with `validShowSlab`, so the slab-numbers `no` and the
  slab-extras fields come along by themselves. Test 3 slabs with all extras in one page on the emulator.
- Checked against `ledger.js` from `feature/coin-ledger` (e7328a26): reasons `sink:vitrine|sleeve|playmat|picture|trophy|rent`,
  and it reads `sell`, `grading`, `express`. Sinks give XP by the ledger's own rule (De Gouden Mos: 5,000 XP).
- Once the ledger is in, every player gets `stats.graded` written at start: a spec that compares `stats` exactly may need it.

## What the screens need
- **Level:** pass it in: `ctx = { level: MosjesLevel.of(p), now: Date.now() }`.
- **Buying:** inside `Save.changeMe`: `MosjesFlexShop.get(p, id, ctx)` → `{ ok }` or `{ error, why }`
  (`owned | level | needs | week | drop | coins`). Gouden Mos and drops: `await MosjesNumberedStore.buy(key)` → `{ no }`;
  `await MosjesNumberedStore.sold(key)` for "x of 10".
- **Shop item:** `MosjesFlexShop.state(p, id, ctx)`: price or rent, owned, rented, blocked, featured, afford, worn.
- **Wearing:** `equip(p, 'sleeve' | 'mat' | 'pic', id or '')`, `worn(p)`.
- **Rent:** `MosjesRent.status(p, now, MosjesFlexShop.rentPrice)` → days left, auto, price, warn ("a day before, coins too
  low"); `setAuto(p, id, on)`; `p.flex.gone [{ id, at, why }]` = the "gone" messages, cleared with `MosjesRent.seen(p)`.
- **Trophies:** `MosjesTrophies.view(p)` (placed, reached, next tier with price and progress), `place(p, id, tier)`.
  Empty outline (reached > placed) on your own profile only. `p.flex.mos` = your Gouden Mos number.
- **Vitrine:** `MosjesVitrine.list(p, MosjesWorth.slab)`, `toggle(p, slabId)`. **Replace the picker in `profile.js`**: it
  still caps picks at 3 and would cut saved picks 4 to 12.
- **Friends:** `await MosjesFlexShare.all()` (picture and look per friend, for the friends list),
  `await MosjesFlexShare.get(key)` (trophies, mos, slots, slabs 4 and on; slabs 1 to 3 are in their profile).
- **Battle:** auto battle opponents carry `sleeve`, `mat`, `pic`. Drawing them, Vs bot, hot-seat, watch, the VS splash and
  Market sales history are all still screen work.
- A friend who has not opened the game since a rent ran out still shows the item until they do.

## Tested / not tested
- Passed: the 4 new unit files (37 tests: `flex-rent`, `flex-shop`, `trophies`, `flex-rules-sync`, with a fake ledger),
  including a no-coin-printer test for phases 3, 6 and 8; `node --check`; a short headless load with the real ledger
  injected (buy, trophy, Gouden Mos, rent, pages: no page errors).
- **Not run:** `cloud/flex-rules.cloud.mjs` and every other emulator test, so **the new rules are unverified**; the cloud
  paths of `numbered-store.js` and `flex-share.js`; `npm test`; any existing Playwright spec.
- For the emulator run: `@firebase/rules-unit-testing` is not in the main checkout's `node_modules` (`npm install` first),
  and `firebase` is not on PATH in Git Bash. A start attempt made the Firebase tool update its local emulator file
  (1.19.8 → 1.22.0).
