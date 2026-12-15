# Pack prices and shiny chances (Gandalf, 15 Dec 2026)

Gandalf: "boost pack price but also boost pull-rate from HOLO/FOIL just a bit", then "boost wavey a biiiit more", then
"maybe increase booster singles prices, and give bigger discounts for buying boosters, that would make buying small packs
less 'ez money' and give incentive to save up for a big box."
The numbers live in `prototypes/bench-v2/data/packs.json` (then `node tools/make-packs-js.cjs`). The Shop works out "save" itself.

| | Before | Now |
|---|---|---|
| Eclipse / Frosty, 1 pack | 100 | 300 |
| 5-pack deal | 400 | 1,250 (250 a pack, save 250) |
| Booster box (50 packs + 1 free card) | 5,000 | 10,000 (200 a pack, save 5,000) |
| Duure | 500 | 500 |
| Holo per paid pack | 20% | 25% |
| Confetti per pack | 1% | 1% |
| Wavey per pack (free daily pack too) | 0.2% | 0.3% |
| Fuzzy per pack | 0.1% | 0.1% |

The box used to cost 50 x the single price on purpose; that rule is gone.

Average coins back per coin spent on Eclipse (Frosty about 5% lower), worked out with the game's own code:

| | 1 pack | 5 packs | box + free card |
|---|---|---|---|
| before: everything sold loose | 1.96 | 2.45 | 2.1 |
| now: everything sold loose | 0.67 | 0.80 | 1.05 |
| before: best cards graded, after fees | 8.0 | 10.0 | about 8.7 |
| now: best cards graded, after fees | 2.8 | 3.3 | about 4.5 |

- "Graded" means perfect choices at normal prices; the box also counts that prices fall as you sell. The grader holds 3 cards at a time.
- An Eclipse box sold loose brings about 10,460: a profit of about 5% for opening and selling 50 packs. Frosty about breaks even.
  From about 10,500 a box would no longer earn when sold loose.
- Duure gives back 0.4 loose and 2.7 graded.
- A Wavey Mosje in a 10: about 1 in 5,900 packs (was 1 in 8,900); in a Duure about 1 in 4,100. A Wavey is a 10 in 6 of 11
  (Duure: the best of two grades), and about 1 in 10 shiny slots holds a Mosje.
- Bot wins (200 coins) needed: 1.5 for a pack, 6.25 for 5 packs, 50 for a box. A new player's 500 coins buy 1 pack.
- Card prices do not follow the chances. Loose cards always pay the same; a graded card drops 6% per sale and recovers over days.
- The Daily spin pot gets 10% of the coins spent. No Firestore rule knows a pack's price.
