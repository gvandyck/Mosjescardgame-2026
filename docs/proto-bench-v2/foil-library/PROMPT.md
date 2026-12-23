Build a foil library for Bench v2: one dev page with every foil on real cards, so I can pick later. NOTHING goes live.

1. git fetch origin docs/foil-library bench-live
2. Read docs/proto-bench-v2/foil-library/README.md on the branch docs/foil-library and follow it.
   Serve docs/proto-bench-v2/foil-library/prototype/ and open it: this is how it must look.
3. Frosty, Woozy (= Golfje) and Glitch are already built and switched off on my local branch
   claude/three-foils-off-3d15d1 (not on GitHub). Use those versions. The old fire foil is there too
   (css/donor-foil/fire.css): add it to the library marked "old", so I can compare.
   Bolle Kijk and Storing are dropped: don't build them.
4. Make a new branch feature/foil-library from origin/bench-live and bring in the work of claude/three-foils-off-3d15d1.
   That branch also has gold and comets drafts: ask me before you take anything else from it. Start with /gsd-discuss-phase.
5. Add my five new picks at strength Soft: Hittegolf, Brandgat, Coderegen, Plons, Korrel. Use the files as they are,
   don't redraw the effects. Woozy also gets the calm spot around the mouse (see the README).
6. Build prototypes/bench-v2/foils.html as the README says. It uses the game's real card code and real cards.
7. Everything stays switched off (newFoils.on = false). Don't change packs, saves, Market, slabs or firestore.rules any
   further than claude/three-foils-off-3d15d1 already does. A player must notice nothing.
8. Check in a real browser at 390 px and 1280 px. Then show me the end results: one screenshot of each foil on a real
   card, and how I open the page on my own PC.
9. All tests green. Commit and push only to feature/foil-library.

Do NOT merge into or push to bench-live or main (a push to bench-live goes live). Do NOT deploy anything.
Stop when it is ready and tell me.
