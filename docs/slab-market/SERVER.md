# Slab Market: what a real server needs (2 Dec 2026)

Status: notes for the next step. Nothing here is built. Phase A (now) is `LocalMarketService`: the whole market runs in one browser with its own clock (`prototypes/bench-v2/js/market/`).

Gandalf's direction (2 Dec): local first; then make it **real time online**, with the site on **eightytwenty.nl (FTP)** once there is space. FTP only serves static files. It cannot run a market by itself. So "online" needs a backend next to it. The two realistic choices are below. **Gandalf picks one before the work starts.**

## 1. The one door: `MarketService`
Every screen calls only `window.MarketService` (`js/market/service.js`). Every method returns a Promise:

`getBoard, getCard, quote, gradeCheck, quickSell, buy, listForPlayers, cancelListing, buyListing, getWeeklyDeals, buyDeal, getTradeOffers, acceptTrade, declineTrade, startTrending, getHistory, getNews, markSeen, battleWon` (+ `dev.*` only for playtests).

A server version implements the same methods (as HTTP or Firestore calls) and is swapped in at that one line. No screen changes.

## 2. What the server owns
In the plan's words: the server owns grades, coins, slabs and prices. If the browser keeps them, a player can make a fake 10 or fake coins.

| Table / collection | Fields | Notes |
|---|---|---|
| `players` | id, name, coins | today: the player document in Firestore (`players/{uid}`) |
| `slabs` | id, ownerId (player id or `market`), cardId, grade, finish, scores, cert, listingId | today they live inside the player document (`slabs` list). Online they must move to their own table, so a sale can change the owner. |
| `heat` | cardId, heat, dayOpen | one row per card (71 rows) |
| `priceHistory` | cardId, t, factor | every 6 h; keep 7 days |
| `listings` | id, slabId, sellerId, price, createdAt, endsAt, status | status: open, sold, cancelled, expired |
| `weeklyDeals` | id, week, cardId, grade, finish, scores, price, endsAt, soldTo | 3 per week |
| `tradeOffers` | id, playerId, week, askSlabId, get{cardId, grade, finish, scores}, coins, endsAt, status | 1–2 per player per week |
| `sales` | id, t, kind, cardId, grade, finish, price, buyerId, sellerId | the history (`getHistory`) |
| `coinLedger` | id, playerId, delta, reason, refId, t | every coin change, so a bug can be traced |
| `events` | trending {friend, startsAt, endsAt}, trendPlan | |
| `config` | the numbers of `js/market/config.js` | so Gandalf can tune without a deploy |

## 3. One transaction per sale
Every money-moving action is ONE transaction: all of it happens or none of it does.
- **buyListing:** check the listing is open and the buyer has the coins → buyer coins −price, seller coins +price, slab owner = buyer, listing = sold, a `sales` row, two ledger rows, Heat × the player-sale factor. Two buyers at once: the second one fails ("Someone was faster").
- **quickSell / buy / buyDeal / acceptTrade:** the same pattern with the Market as the other side.
- **listForPlayers:** slab.listingId set in the same transaction as the listing row (the lock: no showcase, no second listing, no quick sell, no trade).

## 4. Jobs (on a timer)
| Job | When | What |
|---|---|---|
| Heat recovery | every hour | heat += (1 − heat) × 0.05 |
| Daily wobble | 00:00 Europe/Amsterdam | each card × random(0.96–1.04); store `dayOpen` for the ▲/▼ |
| Price history | every 6 h | one point per card |
| Monday job | Monday 00:00 Europe/Amsterdam | 3 Weekly Deals; 1–2 Trade offers per player; plan 1–2 Trending times |
| Trending | at the planned times | start (24 h), end |
| Listing expiry | every 10 min | status = expired, slab unlocked |

The local version does all of these in `MosjesMarketWorld.tick()` (`js/market/local-world.js`), hour by hour, each time the market is opened. A server can do the same "catch up on read" if it has no timers.

## 5. Two ways to get there
**A. Firebase (Firestore + Cloud Functions).** Login and saves already run on Firebase (project `mosjes-bench`). The Firestore web SDK works from any host, so the static files can sit on eightytwenty.nl by FTP while the data stays in Firebase (add eightytwenty.nl to the authorised domains). Live updates come for free (`onSnapshot`).
- *Friends' honour level:* transactions from the browser plus Firestore rules. No server code, no cost. A friend with browser tools could still cheat, like with the saves today.
- *Safe level:* the actions above as Cloud Functions (callable), plus scheduled functions for the jobs. This needs the Blaze (pay-as-you-go) plan with a card on file. At this size it stays in the free tier.

**B. PHP + MySQL on eightytwenty.nl.** Only if the host offers it. The tables of §2 as MySQL tables, the actions as PHP endpoints (one SQL transaction each), the jobs as cron. Live updates by polling every few seconds. It also needs its own login, or Firebase ID-token checks in PHP.

## 6. Moving the save
Online, coins and slabs cannot stay as free fields that the player writes themself (see `firestore.rules` `validPlayer`). In step A-safe or B, `coins` and `slabs` become server-written only. The rest of the save (collection, deck, seen…) can stay as it is.
