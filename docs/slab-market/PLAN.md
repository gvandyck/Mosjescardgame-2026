# Slab Market · plan and design flow (2 Dec 2026)

Status: DRAFT design idea, docs only. Not FINAL. Written in Simplified Technical English (ASD-STE100 style).
Builds on: Packs and Slabs Proposal (28 Nov), Slabs Update (30 Nov), the Condition panel and Slab Vault in the game.
Updates 2 Dec:
- Evening: added **the Market (house)**, an artificial market with live prices (section 7).
- Late: added **half grades** (section 4) and **weekly offers**: Weekly Deals and Trade offers (section 9). Gandalf's picks: both offer types, 3 Weekly Deals each week, anything can show up, but a Confetti 10 is extremely rare, a Holo 10 is less rare, and most deals are 9s.
- Implementation prompt: `Obby Card Game 2.0 - Slab Market Claude Code Prompt (2 Dec).md` (branch feat/slab-market from proto/bench-v2, local market first).

## 1. Goal
- Let a player sell a slab for coins, also when no friend is online.
- Let a player buy a slab with coins.
- Make prices move, so selling and buying at the right time is a small game of its own.
- Give a reason to grade, to chase a 9.5 or 10, and to open more packs.

## 2. Rule changes you must approve first
1. **The 28 Nov rule "no trading, keep it personal" stops.** Approve this change before work starts.
2. **Coins only. Never real money.** Packs give random cards. Real money plus random packs is a loot box. In the Netherlands, the Kansspelautoriteit can see this as gambling. Do not sell coins for euros. Do not pay out coins as euros.
3. **The server owns grades, coins, slabs and market prices.** If the browser keeps this data, a player can make a fake 10 or fake coins.
4. **Half grades replace the whole-number grades** of 28 and 30 Nov (section 4). When this plan is FINAL, update the Slabs Update (30 Nov) and the SlabGrades preview.

## 3. What a player can sell
- **Phase 1: slabs only.** The grade is known.
- **Phase 2 (maybe): raw cards** with the condition guess ("Looks like 7–9"). The buyer takes the risk.
- A listed slab is locked. You cannot feature it, sell it twice or put that copy in a deck.

## 4. Half grades
Grades go in steps of 0.5: 10, 9.5, 9, 8.5, 8, 7.5, 7 … 3.

**How the grade is made:**
- The four sub-scores (Centering, Corners, Surface, Print) stay whole numbers. The condition looks on the card do not change.
- Grade = the lowest sub-score.
- **Add 0.5** if all three other sub-scores are higher than the lowest.
- A 10 needs four 10s. A 9.5 is three 10s and one 9.
- Examples: 8 · 9 · 9 · 9 → **8.5**. 8 · 8 · 9 · 9 → **8**. 9 · 10 · 10 · 10 → **9.5**.

**New grade odds (per slabbed copy, out of 100).** Each old whole grade splits into "X" and "X.5". The total for each old grade stays the same, so a 10 is still 6 in 100 and a Confetti 10 from packs is still about 1 in 1,700 packs.

| Grade | 10 | 9.5 | 9 | 8.5 | 8 | 7.5 | 7 | 6.5 | 6 | 5.5 | 5 | 4.5 | 4 | 3 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Odds | 6 | 5 | 9 | 12 | 18 | 12 | 16 | 5 | 7 | 2 | 4 | 1 | 2 | 1 |

The slab label shows the half grade ("8.5"). The Condition guess stays a range ("Looks like 7–9").

## 5. Two ways to sell
- **Quick sell to the Market.** The Market always buys. You get 90% of the live price. Instant.
- **List for players.** You set your own price. The live price shows as a guide. A friend buys it, or the time ends.

## 6. Seller and buyer flow
Seller:
1. Open the card in the Collection. The Condition panel shows the guess.
2. Select **Send this copy to grading · 400 coins**. Slab reveal shows the grade.
3. Open the slab in the Slab Vault. Select **Sell this slab**.
4. The Sell sheet shows: slab preview, live price with its change today, a small 7-day price line, "Market buys at X", the player price field, time on market (1, 3 or 7 days).
5. Select **Quick sell** or **List for players**.

Buyer:
1. Open **Market** from the lobby menu.
2. See the **Market board**: all cards with live price and ▲/▼ change. Filter by Mosje, type, grade, finish. The Weekly Deals sit at the top.
3. Buy from the Market (live price), a Weekly Deal (deal price) or a player listing (their price).
4. The slab goes to your vault.

## 7. The Market (house): how prices work

### 7.1 Base price
Each card gets two base prices: **grade 6** and **grade 10** (Normal finish). Start from the card's drop level. Change single cards by hand later.

| Drop level | Grade 6 | Grade 10 |
|---|---|---|
| Common | 40 | 600 |
| Rare | 100 | 1,500 |
| Chase | 250 | 4,000 |

Other grades (half grades too) come from a curve between the two:
`price(g) = P6 × (P10 / P6) ^ ((g − 6) / 4)` for grade 6 to 10.
Below grade 6: `P6 × 0.7 ^ (6 − g)`.
Example, Rare: 6 = 100, 7 = 197, 7.5 = 276, 8 = 387, 8.5 = 543, 9 = 762, 9.5 = 1,069, 10 = 1,500.

Finish multiplier: Normal ×1, Holo ×1.8, Confetti ×5. A Confetti 10 (Obby grail) gets an extra ×2.

**Michelle, Iron Tuk (Rare, guess 7–9):** with half grades, the average sale is about 400. Grading costs 400. So grading is break-even. The Heat decides if you win or lose.

### 7.2 Heat
Each card has a **Heat** number. It starts at 100%.
`live price = base price for the grade × finish × Heat`

| Event | This card | Same friend (other cards) | Same type | Counter type |
|---|---|---|---|---|
| A slab is sold to the Market | −6% | −3% | −1% | +1% |
| A slab is bought from the Market (also a Weekly Deal) | +6% | +3% | +1% | −1% |
| A player-to-player sale or a Trade offer | half of the values above | | | |

- **Counter type** = the type that beats it in the triangle (Physical > Digital > Creative > Physical).
- **Recovery:** every hour, Heat moves 5% of the gap back to 100%.
- **Daily wobble:** each day, every card gets a random change of up to ±4%.
- **Limits:** Heat stays between 40% and 300%.

### 7.3 Events
- **Trending:** one Mosje gets ×1.5 for 24 hours. The lobby shows it.
  - Random: the game picks a Mosje one or two times each week.
  - By hand: Gandalf has an admin button to start one (for example after a real friend event).
- **Meta bonus:** a card in the winning deck of a battle gets +1% Heat.
- **Market news (optional, later):** a short line in the lobby, written by hand for real friend events.

### 7.4 Anti-inflation: only two rules
1. The Market buys at 90% of the live price (10% spread).
2. Grading costs 400 coins.
If coins grow too fast after playtests, add one rule: a daily limit of quick sells to the Market.

## 8. Smart plays (cheats we keep on purpose)
- **Buy the dip:** a friend dumps 3 Gandoes. Buy, then wait.
- **Family pump:** own an expensive Gandoe. Buy cheap Gandoe commons (+3% each to your expensive one). Sell the expensive one.
- **Counter play:** sell many Digital slabs, and your Physical slabs go up a little.
- **Trend timing:** sell during Trending.
- **Deal flip:** buy a cheap Weekly Deal, sell it to the Market. This works only when the deal price is below 90% of the live price.
- **Pump and dump on one card does not work.** The 10% spread is more than the +6% per buy.

## 9. Weekly offers

### 9.1 Weekly Deals (shared, first come)
- Every Monday the Market puts **3 deals** on the Market board. They stay for 7 days or until sold.
- Each deal is one slab. The first player who buys it gets it.
- **Card:** random. Common 60%, Rare 30%, Chase 10% (by drop level).
- **Price:** live price × a random factor from 0.7 to 1.3. Some deals are cheap. Some are too expensive. The board shows the live price next to it, so a smart player can see which is which.
- **Grade and finish (per deal, out of 100):**

| Finish | 8.5 | 9 | 9.5 | 10 | Total |
|---|---|---|---|---|---|
| Normal | 15 | 35 | 12 | 5 | 67 |
| Holo | 6 | 14 | 5 | 3 | 28 |
| Confetti | – | 3.5 | 1 | 0.5 | 5 |

- Most deals are a 9 (52.5%).
- **Holo 10:** about 1 in 11 weeks.
- **Confetti 10:** 1 in 200 deals, about 1 in 67 weeks (more than a year). When it comes, the lobby shows a big banner.
- Weekly Deals add new slabs to the game. That is OK because there are only 3 each week.

### 9.2 Trade offers (per player)
- Every Monday each player gets **1 or 2 Trade offers**. Each offer stays for 7 days.
- The Market asks for one slab from your vault. It gives one different slab back, plus coins if the values are not equal.
- The total value you get is 90% to 115% of the live value you give. Some offers are good, some are bad. Check the live prices.
- The slab you get: a random card with a value near yours. Same odds for grade and finish as your slab's grade band, so a trade does not make a Confetti 10 from nothing.
- The number of slabs in the game stays the same.
- Example: "Give your Michelle, Iron Tuk 8. Get Coert, FPS Coert 8.5 + 200 coins."

## 10. New screens and parts
- Market tab and Market board (live prices, ▲/▼, 7-day line, Weekly Deals at the top with a timer).
- Trade offers panel (your offers, Accept, Decline, days left).
- Listing detail.
- Sell sheet (Quick sell or List for players).
- Buy confirm (reuse the existing modal pattern).
- Trending banner and Confetti 10 deal banner in the lobby.
- Admin button: start Trending.
- Half grade on the slab label.
- "For sale" tag on slabs in the vault.
- Sales history.
- Server: accounts, coin ledger, slab owner, listings, Heat per card, hourly recovery job, daily wobble, Monday job for Weekly Deals and Trade offers, event scheduler.

## 11. Open choices
- Meta bonus: yes or no?
- Daily wobble: ±4%, or more?
- Counter-type effect: keep or drop?
- Raw card sales in phase 2: yes or no?

## Sources used for the model
- Stardew Valley price drop on the same item, and the mod "Ferngill Simple Economy" (supply goes up when you sell, and comes back each day).
- Animal Crossing turnip market (price patterns over a week, players share prices).
- Unreal Engine forum: base price from a data table times a demand factor.
