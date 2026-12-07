# The market with 10 traders, rivals and a cheap fallback (built 7 Dec 2026)

Gandalf's wish: "a small market (around 5-10 players) that actually responds to players opening packs and selling/buying
cards", very rare cards "suuuuuper difficult to get and buy", and: "simulate like 10 npc buyers that have a finite amount
of money etc, acting like real players". And: "Keep a cheap fallback".

No server: the traders move inside the catch-up that already runs when someone opens the game (`js/market/catch-up.js`,
online `js/market/fire-jobs.js` + `npcs-fire.js`). The decisions are in `js/market/npcs.js`, every number in
`config.npcs` (`js/market/config.js`).

**All numbers below are choices Claude made (Gandalf, 7 Dec: "put it all live when rdy, dont ask"). Change any in `config.npcs`.**

## The traders
| Type | Who | Allowance a day (each) | Pays up to | Asks |
|---|---|---|---|---|
| Collector | Trader Fleur (Coert), Sem (Gandoe), Noor (Jeffrey): only that friend's cards | 100 | 1.2 x value | 1.5 x |
| Bargain hunter | Trader Bas, Daan, Lotte | 100 | 0.6 x | 1 x |
| Flipper | Trader Finn, Sara | 150 | 0.7 x | 1.3 x |
| Rich | Trader Max, Evi: only cards worth 2,000 or more | 400 | 1 x | 2 x |

Together 1,700 new coins a day. A trader starts with 5 days of allowance (rich: 20) and saves up to 30 days.

## Rules
1. **Quick sell** goes to the trader with the highest offer who can pay. Nobody: the Market buys at **30%** (was 90%).
2. A trader holds at most 6 slabs it got in the last 5 days; then it stops buying for a while.
3. Traders buy **player listings** that are cheap enough (about 3 looks a day each). The seller gets the coins.
4. Traders open **a booster a day**, paid from their wallet, and put the best card on the shelf.
5. **The shelf:** a trader's slab costs its asking factor; the Market's own slabs cost **120%**. Your coins go to the trader.
6. The computer never pays the scarcity bonus and never makes a numbered topper.
7. **Vissa stays out of the Market** (Gandalf, 7 Dec): no trader holds, sells or announces one.

## A lively market (Gandalf, 7 Dec, second wish)
"make sure those NPCs buy and sell cards to the market to create a fun dynamic market, so players log in and are like
oooOOOH!!! someone just put a 10/10 Coert for sale OMG! i need that!! and suddenly another NPC maybe bought it ..it
creates tension and wanting to login/look at the market"

1. **Often something new:** every trader opens one booster a day, each at its own hour (about 10 new slabs a day, at
   your odds: a grade 10 shows up most days).
2. **A rival with a clock:** a slab on the shelf can be eyed by another trader: "Trader Fleur is eyeing this · 2 h left".
   Buy it before the clock runs out, or Fleur takes it (pays the trader, or the Market).
3. **Big ones** (grade 10, Confetti, or 1,500 coins and up) always get a rival if one can pay, with a short clock
   (2 to 12 hours); others 7 in 10 of the time, with 6 to 48 hours.
4. **Announced:** the Lobby shows the big slabs for sale now; the Market shows what is new since your last visit and
   what was sold while you were away.
5. **No server:** every listing carries its own times (when it went up, when the rival strikes). Whoever opens the game
   plays the missed time out (boosters: at most the last 48 hours), so you see running clocks and a history.

Code: `js/market/rivals.js`. A slab nobody can afford gets no rival: it waits for a player.

## What differs from the first proposal
- Traders do not buy from the Market's shelf: only quick sells and player listings.
- Daily Deals and Trade offers stay the computer's, not named traders.
- The Market still buys (the cheap fallback), so a sale never fails.

## Before it goes live
- Deploy `firestore.rules` **first**, then the code: the old rules refuse a market world with `npcs` in it.
- Two rules are looser ("friends' honour"): a shelf slab with a trader as owner needs no sale, and anyone signed in may
  let a trader buy a listing, as long as its wallet pays exactly the price.
- Switch off without a deploy: `config/market { npcs: { on: false } }` (admin).

## Why this matters
Slabbing and quick selling everything paid about 1,260 coins on average per 100-coin booster (limited by 3 grading slots
and 5 quick sells a day). Now the market creates at most 1,700 coins a day through the traders; above that you get 30%
(about 200 per booster).
