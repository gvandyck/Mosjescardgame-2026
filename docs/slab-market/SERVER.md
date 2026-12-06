# Slab Market: the shared online market (built 3 Dec 2026)

Status: BUILT on branch `claude/live-market-0d6300` (off `feature/bench-firebase`), tested on the Firebase emulator. Not deployed yet: the Firestore rules deploy and the first FTP deploy each wait for Gandalf's go.

Gandalf's picks:
- 3 Dec, before the build: **friends' honour** on Firestore. Browser-side transactions plus Firestore rules. No Cloud Functions, no Blaze plan. Project `mosjes-bench`. The site is static on eightytwenty.nl by FTP.
- 3 Dec, during the build:
  1. A listed slab **stays in your vault** with a "For sale" tag and is locked. When a friend buys it, it leaves your vault and the coins come in.
  2. The board **updates by itself** (no Refresh button).
  3. The dev panel online: **the admin moves the shared market for everyone** (time jumps, Trending, bots, reset).
  4. The old one-device market: **start fresh**. Shared prices start at normal; old "For sale" tags are removed; coins and slabs stay.

## 1. The one door: `MarketService`
Every screen calls only `window.MarketService` (`js/market/service.js`). Every method returns a Promise:

`getBoard, getCard, getStock, quote, gradeCheck, quickSell, buy, listForPlayers, cancelListing, buyListing, getWeeklyDeals, buyDeal, getTradeOffers, acceptTrade, declineTrade, startTrending, getHistory, getNews, markSeen, battleWon` (+ `dev.*` for playtests, + `watch(fn)` online).

`service.js` picks the version:
- Signed in (the cloud save; also `?emulator`): **`FirestoreMarketService`**, one market for all friends.
- `?local` (the device save, the Bench Playwright specs, playtests alone): **`LocalMarketService`**, in this browser with its own clock (unchanged).

## 2. The files
| File | What |
|---|---|
| `js/market/catch-up.js` | The jobs (§4) as ONE pure catch-up step. Shared by the local world and the online world. |
| `js/market/fire-mirror.js` | Live copies with `onSnapshot` of every shared collection; `onChange(fn)` for the screens; `config/market` on top of `config.js`. |
| `js/market/fire-jobs.js` | The catch-up transaction on `market/world` (the "lock"), online bots, what `market/world` holds. |
| `js/market/fire-act.js` | `F.act`: one `runTransaction` per money move (world + your player + the rest). |
| `js/market/fire-service.js` | `FirestoreMarketService`: everything that only reads. |
| `js/market/fire-moves.js` | The money moves and the admin/dev buttons. |
| `js/market/fire-keep.js` | The seller's side: collect a sold listing, take off an expired one, the one-time "start fresh" clean-up. |

The SDK comes from the cloud save (`js/app/cloud/cloud.js` now also returns `fs` and `db`). `MosjesSave.cloud` got `uid, toDoc, flush, adopt`: a market transaction first waits for the save's own pending writes, then writes the player document itself and hands the result back to the save.

## 3. Firestore layout
| Path | Fields | Who writes |
|---|---|---|
| `players/{uid}` | the save (coins, slabs…), unchanged | only you (as before) |
| `market/world` | `heat{}`, `lastTick`, `dayKey`, `dayOpen{}`, `lastSample`, `dealsWeek`, `dealIds[]`, `trending`, `trendPlan`, `cert`, `offset`, `bots`, `v` | anyone signed in (catch-up, Heat after a sale); `offset` and `bots` only the admin |
| `market/history` | `history{cardId: [t, f, t, f, …]}` (flat: Firestore has no arrays in arrays), 7 days, a point every 6 h | anyone signed in |
| `stock/{id}` | a slab the Market holds. The board shows all of them in the "Sold to the Market" list under the 3 Daily Deals (`getStock`, newest first); the daily refresh only rerolls the deals and never touches them | in with a quick sell or trade, out with a buy |
| `listings/{id}` | `slab, seller, sellerName, price, at, ends, status (open/sold), buyer, buyerName, soldAt, paid` | the seller lists/cancels; a buyer only marks it sold to themself; the seller marks it paid |
| `weeklyDeals/{id}` | `cardId, grade, finish, scores, price, factor, at, ends, week, soldTo, soldName` | made by the Monday catch-up; first buyer sets `soldTo` |
| `sales/{id}` | `t, kind, cardId, grade, finish, price, buyer, seller, names, ref` | written once, never changed |
| `coinLedger/{id}` | `playerId, delta, reason, refId, t` | your own rows only |
| `marketPlayers/{uid}` | this week's Trade offers, `seen{}`, `quickSells{day, n}` | only you |
| `config/market` | any key of `js/market/config.js` to override | only the admin (console) |

Sale ids are fixed per thing sold: `Q` + stock id (quick sell, trade), `S` + stock id (bought from the Market), `L` + listing id, `D` + deal id. The rules use these to check that the thing changes hands in the same write as its sale row.

Trending lives in `market/world` (the SERVER plan's `events`).

## 4. One transaction per money move
Each move reads `market/world` (when Heat changes), your player document and what it needs, and writes all of it back in ONE transaction:
- **quickSell:** your slab out, coins +90% of the live price, a `stock` slab in, sale `Q…`, ledger row, Heat (sold), your quick-sell count.
- **buy (Market slab):** the `stock` slab out ("Someone was faster" if gone), coins − live price, the slab into your vault, sale `S…`, ledger, Heat (bought).
- **listForPlayers:** a `listings` row (`open`) and `slab.listing` = its id in your vault (the lock: no showcase, no second listing, no quick sell, no trade).
- **buyListing:** listing `open → sold` to you, coins − price, the slab into your vault, sale `L…`, ledger, Heat (half). The seller's own game then **collects** (one more transaction): listing `paid`, the slab leaves the seller's vault, coins + price, ledger. Right away when the seller is online (a toast says who bought it), else the next time they open the game. Nobody ever writes another player's save.
- **cancelListing / ran out:** the listing is deleted and the slab unlocked. A listing that just sold can't be cancelled ("Too late: it just sold!").
- **buyDeal:** `soldTo` from nobody to you, coins − deal price, a new slab (next cert number), sale `D…`, ledger, Heat.
- **acceptTrade:** your slab to the Market (`stock`), the offered slab into your vault, coins + the offer's coins, sale `Q…`, ledger, Heat (half, both cards).

Two friends at the same moment: Firestore retries the slower transaction; if the rules refuse it first (its sale row already exists), the game tries once more with fresh reads, and the slower friend gets "Someone was faster".

## 5. Jobs without a server ("catch up on read")
`catch-up.js` plays the missed hours out, hour by hour: Heat recovery, the daily wobble (00:00 Europe/Amsterdam), Monday's 3 Weekly Deals and the Trending plan, Trending start/end, the 6-hourly price point, and (admin switch) bots.
- Online, the first friend who opens the market when a job is due (a full hour, a new day, a Monday, a 6-hour point, a Trending start/end) runs ONE transaction on `market/world`. **That transaction is the lock**: `lastTick` is its timestamp; a second friend at the same moment is retried by Firestore, sees the fresh `lastTick` and writes nothing.
- Between catch-ups nobody writes; the screens show the Heat recovered up to now (`heatNow`).
- Listing expiry: a listing past `ends` can't be bought; the seller's game takes it off the board and unlocks the slab.
- Online bots sell fresh slabs to the Market and buy Market slabs (not player listings).

## 6. The dev panel online
Only the admin (`allowlist/{email}.admin`, and a verified email) sees it, with "· shared". Every button changes the market **for all friends**: +6 h / +1 day / next Monday move `market/world.offset` (everyone's market clock = real time + offset), Start Trending, Bots on/off, Reset (prices, Heat, clock and this week's deals start over; coins, slabs and listings stay). `?local` keeps the old one-device panel.

## 7. Firestore rules (friends' honour)
`prototypes/bench-v2/firestore.rules`. Everyone signed in reads the market. Checked:
- `market/world`: known fields and types; only the admin changes `offset` or `bots`.
- `stock`: in only with its `Q` sale row; out only with its `S` sale row and the buyer's coins going down.
- `listings`: only the seller makes (`open`, price ≥ 50) or deletes (while open) one; a buyer only marks it sold to themself, with its `L` sale row and coins down by **exactly** the price; the seller only marks it paid, with coins up by exactly the price; names ≤ 20 letters.
- `weeklyDeals`: made only together with `market/world` listing it in `dealIds`; bought only once, with its `D` sale row and coins down by exactly the price.
- `sales`: once, never changed, you are the buyer or the seller (or a bot), the id matches the kind.
- `coinLedger`, `marketPlayers`: only your own.
- `config`: only the admin.

What friends' honour still allows (on purpose, like the saves before): you can write your own coins and slabs, so a friend with browser tools can cheat with their own save; anyone signed in can write the shared Heat and the price line (a catch-up has to). The safe level (Cloud Functions on the Blaze plan) would close this.

## 8. Tests
- `npm test`: `tests/proto-bench-v2/market-online.test.ts` (catch-up, `due`, `heatNow`, what `market/world` holds, the flat price line) + the unchanged local market tests.
- `npm run test:bench-cloud` (emulator): `cloud/market-rules.cloud.mjs` (23 rules checks) and `cloud/market-live.spec.js` (two friends in two browsers: the same board, a live listing bought in real time, coins and slab moved once, the seller collects; two buyers racing for one Market slab).
- The Bench Playwright suite (`tests/proto-bench-v2/`, `?local`) is unchanged and green.

## 9. Deploy
- Rules: `npm run bench:deploy` (hosting + rules) after Gandalf's go.
- FTP: `.github/workflows/deploy-bench.yml`. A push to the branch `bench-live` builds the static site (`tools/build-hosting.cjs`) and syncs `dist/` to `/domains/eightytwenty.nl/public_html/<folder>/` with FTPS (secrets `FTP_HOST`, `FTP_USER`, `FTP_PASS`). eightytwenty.nl must be an authorised domain in Firebase Auth.
