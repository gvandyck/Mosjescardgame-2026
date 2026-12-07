# Proposal: a market with 10 NPC traders (7 Dec 2026, not built)

Gandalf's wish: "a small market (around 5-10 players) that actually responds to players opening packs and selling/buying
cards", very rare cards "suuuuuper difficult to get and buy", and: "simulate like 10 npc buyers that have a finite amount
of money etc, acting like real players. is that possible?"

**Answer: yes.** It needs no server: the traders move inside the catch-up that already runs when someone opens the game
(`js/market/catch-up.js`, online `js/market/fire-jobs.js`). Today's bots have no money and make cards from nothing.

## The traders
| Type | How many | Allowance a day (each) | Buys | Sells |
|---|---|---|---|---|
| Collector | 3 | 100 | loves one friend (Coert, Tuk, ...): pays up to 1.2 x value for those | rarely |
| Bargain hunter | 3 | 100 | only at 0.6 x value or less | at about value |
| Flipper | 2 | 150 | at 0.7 x value or less | lists at 1.3 x |
| Rich | 2 | 400 | the top cards, up to value | almost never, asks 2 x or more |

All numbers are suggestions. Together 1,700 new coins a day. A wallet is capped at 10 days of allowance.

## Rules
1. **The allowance is the only new money** from the market. A trader who sold to you has more; one who bought has less.
2. **Cards never come from nothing.** A trader owns what players sold, plus what it pulls from at most 1 booster a day
   paid from its wallet (so a trader can own a top card, and you have to buy it from them).
3. **"Quick sell" becomes "best offer"**: the highest offer of a trader who wants it and can pay. No offer, no sale.
4. **Selling by the computer disappears**: the Market shelf holds only traders' and players' slabs. Daily Deals and
   Trade offers become offers from a named trader.
5. Top cards (1/1 and friends) cost more than any trader's wallet: only players can trade those at full value.

## What it takes
- A shared document with the traders (wallet, cards, taste) and new Firestore rules (deployed by the release chat).
- Same "friends' honour" as today: the traders run in a friend's browser, so someone who edits the game could cheat.
- Screens: the Sell sheet shows the offer and who makes it; the Market shows who sells.
- The largest of the three market parts. Supply counting, numbered toppers and longer demand come first and do not
  depend on it.

## The other choice (no NPCs)
The computer stays an anonymous buyer: pays about 30% instead of 90%, sells at about 120%, never sells top cards.
Much smaller to build; coins still come from nothing, only far fewer.

## Why today's market leaks
Slabbing and quick selling everything pays about 1,260 coins on average per 100-coin booster (limited by 3 grading
slots and 5 quick sells a day). At 30% it would be about 200, at 20% about 60.
