Build a foil library for Bench v2: one dev page with every foil on real cards, so I can pick later. NOTHING goes live.

1. git fetch origin docs/foil-library bench-live
2. Read docs/proto-bench-v2/foil-library/README.md on the branch docs/foil-library and follow it.
   Serve docs/proto-bench-v2/foil-library/prototype/ and open it: this is how it must look.
3. Look for the foils I already have: Frosty and Golfje are in docs/proto-bench-v2/new-finishes/ on that
   same branch. Also check local branches, worktrees and stashes for feature/new-finishes and for a fire foil that was
   never pushed. Only look, don't change or delete them. Tell me what you find. Add the fire foil to the library too,
   marked "old", so I can compare.
   Bolle Kijk is in that folder too, but I dropped it: don't build it.
4. Make a new branch feature/foil-library from origin/bench-live. Start with /gsd-discuss-phase.
5. Add the drop-ins for Frosty, Golfje and my six new picks at strength Soft: Hittegolf, Brandgat, Storing,
   Coderegen, Plons, Korrel. Use the files as they are, don't redraw the effects.
6. Build prototypes/bench-v2/foils.html as the README says. It uses the game's real card code and real cards.
7. Don't touch packs, saves, copies.js, Market, slabs or firestore.rules. A player must notice nothing.
8. Check in a real browser at 390 px and 1280 px. Then show me the end results: one screenshot of each foil on a real
   card, and how I open the page on my own PC.
9. All tests green. Commit and push only to feature/foil-library.

Do NOT merge into or push to bench-live or main (a push to bench-live goes live). Do NOT deploy anything.
Stop when it is ready and tell me.
