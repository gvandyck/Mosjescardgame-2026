> **23 Dec 2026: Bolle Kijk is dropped, Golfje takes its place.** Skip everything about Bolle Kijk below. For the foil library, follow `docs/proto-bench-v2/foil-library/README.md`.

Add the Metamorphopsia finish "Golfje" (strength Medium) to the new-finishes work for Bench v2, and keep it SWITCHED OFF.

1. git fetch origin docs/new-finishes bench-live
2. Read docs/proto-bench-v2/new-finishes/golfje/README.md (branch docs/new-finishes) and follow it.
   Serve docs/proto-bench-v2/new-finishes/prototype/ and look at the "Golfje" block: this is how it must look.
   Use the files in golfje/drop-in/ as they are. Don't redraw the effect, and keep the WIDE region on #golfje-live.
3. Work on feature/new-finishes (make it from origin/bench-live if it doesn't exist yet).
4. Start with /gsd-discuss-phase. Ask me the 4 open questions from the golfje README with AskUserQuestion
   (first: does Golfje replace Bolle Kijk?) before you change code.
5. Build it everywhere the other finishes are (card face, pack pull, Collection, slabs and labels, Market, filters,
   Firestore rules, tests). The switch is golfjePct in data/packs.json and stays 0.
6. Check in a real browser at 390 px and 1280 px with the finish on in a local test only. Send me screenshots:
   big card (moving), pack pull, Collection, slab 8 and slab 10. Check Animations Off and reduced motion stand still.
7. All tests green. Commit and push only to feature/new-finishes.

Do NOT merge into bench-live or main. Do NOT deploy the game or the Firestore rules. Do NOT set the number above 0.
Stop when it is ready and tell me.
