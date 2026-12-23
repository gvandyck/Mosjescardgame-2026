> **23 Dec 2026: Bolle Kijk is dropped, Golfje takes its place.** Skip everything about Bolle Kijk below. For the foil library, follow `docs/proto-bench-v2/foil-library/README.md`.

Build two new card finishes for Bench v2, Frosty and Bolle Kijk, and keep them SWITCHED OFF. I decide later if they go live.

1. git fetch origin docs/new-finishes bench-live
2. Read docs/proto-bench-v2/new-finishes/README.md on the branch docs/new-finishes and follow it.
   Serve docs/proto-bench-v2/new-finishes/prototype/ and open it: this is how it must look.
   The files in drop-in/ are written for the live card code. Use them, don't redraw the finishes.
3. Make a new branch feature/new-finishes from origin/bench-live.
4. Start with /gsd-discuss-phase. Ask me the open questions from the README with AskUserQuestion.
   Show me your list of every place that names the finishes before you change code.
5. Build everything: card face, pack pull, Collection, slabs and labels, Market, filters, Firestore rules, tests.
   The switch is frostyPct and bollePct in data/packs.json. Both stay 0.
   With 0, a player must notice nothing and packs must roll exactly the same cards as now.
6. Check in a real browser at 390 px and 1280 px, with the finishes on in a local test only.
   Send me screenshots of both finishes: big card, pack pull, Collection, slab 8 and slab 10.
7. Write GO-LIVE.md: the exact steps to switch each finish on, and how to switch it off again.
   The Firestore rules must be deployed before the first player can pull one.
8. All tests green. Commit and push only to feature/new-finishes.

Do NOT merge into bench-live or main (a push to bench-live goes live). Do NOT deploy the game or the Firestore rules.
Do NOT set the numbers above 0. Stop when it is ready and tell me.
