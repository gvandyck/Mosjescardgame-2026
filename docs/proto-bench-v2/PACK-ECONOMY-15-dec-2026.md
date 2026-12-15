# Pack prices and shiny chances (Gandalf, 15 Dec 2026)

Gandalf: "boost pack price but also boost pull-rate from HOLO/FOIL just a bit", then "option B + boost wavey a biiiit more".
The numbers live in `prototypes/bench-v2/data/packs.json` (then `node tools/make-packs-js.cjs`).

| | Before | Now |
|---|---|---|
| Eclipse / Frosty, 1 pack | 100 | 200 |
| 5-pack deal | 400 | 900 (still "save 100") |
| Booster box (50 packs + 1 free card) | 5,000 | 10,000 (50 x the single price, no discount) |
| Duure | 500 | 500 |
| Holo per paid pack | 20% | 25% |
| Confetti per pack | 1% | 1% |
| Wavey per pack (free daily pack too) | 0.2% | 0.3% |
| Fuzzy per pack | 0.1% | 0.1% |

Average coins back per coin spent on single Eclipse packs (Frosty about 5% lower), worked out with the game's own code:

| | Before | Now |
|---|---|---|
| everything sold loose | 1.96 | 1.00 |
| best cards graded, after fees, normal prices | 8.0 | 4.1 |

- The 5-pack deal sold loose still pays back about 1.10: a small profit, left on purpose.
- Duure gives back 0.4 loose and 2.7 graded, so it was not made dearer.
- A Wavey Mosje in a 10: about 1 in 5,900 packs (was 1 in 8,900); in a Duure about 1 in 4,100. A Wavey is a 10 in 6 of 11
  (Duure: the best of two grades), and about 1 in 10 shiny slots holds a Mosje.
- Card prices do not follow the chances. Loose cards always pay the same; a graded card drops 6% per sale and recovers over days.
- The Daily spin pot gets 10% of a pack's price, so it grows twice as fast per pack. No Firestore rule knows a pack's price.
