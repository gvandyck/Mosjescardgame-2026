# Population report (20 Dec 2026)

Gandalf asked for PSA-style population numbers: how many slabs of a card exist across all players, how many 10s, per grade.

**Gandalf's choices:** a running tally; old slabs counted once. Shown: ONLY the number of grade 10s per finish (Gandalf, later 20 Dec: "too confusing, just keep amount of 10s per foil"), on the Slab page, Market "Look closer" (this slab's finish marked) and the Collection pop-up (one line, finishes with none left out). The per-grade data stays in the doc.

**2 Jan 2027 (Gandalf):** a Traded Slab counts as a Wavey 10 too: +1 at Wavey and +1 at Traded Slab. Only the screen adds them; the tally keeps `wavey` and `wavey_ruil` apart, so no recount is needed.

## How it works

- One Firestore document, `market/pop`: `{ cards: { cardId: { version: { grade: count } } }, upTo }`.
- **Your own grading counts when you reveal it**, never when you send it (the count would give the grade away).
  `MosjesSlabs.collect` → `MarketService.countPop(slab)` (a small transaction, fire-and-forget).
- **A slab the Market makes** (Daily Deal, Trade offer, the traders' boosters, the test bots, Daggoe's Traded Slab) counts
  inside its own transaction, in `F.mint` (`js/market/fire-grade.js`).
- The count is "every slab ever made", like PSA: a slab that leaves the game later stays counted.
- `upTo` is the cert counter at the one-time recount: a slab with that cert or lower is already counted.

## Cost (Spark plan: 50k reads, 20k writes a day)

- Showing the numbers: **1 read**, then kept 5 minutes (no listener).
- Each grade revealed or Market slab made: **+1 read, +1 write**.
- The one-time recount: every player, the shelf, the listings, the profiles (a few hundred reads, once).

## Files

`js/market/pop.js` (pure), `js/market/fire-pop.js` (online), `js/market/local-world.js` + `local-service.js` (?local),
`js/app/pop-ui.js` + `css/screens/pop.css` (screens), rules `match /market/pop` (one card per write; `upTo` only by the tool),
`tools/count-pop.cjs` + `count-pop-plan.cjs` (the recount; safe to run again any time to put the numbers right:
`node tools/count-pop.cjs` dry run, `--yes` writes).

Tests: `tests/proto-bench-v2/slab-population.spec.js`, `tests/proto-bench-v2/cloud/pop-rules.cloud.mjs`.
