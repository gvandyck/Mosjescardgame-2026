# ObbyCasino

Four slot-style games and four card tables with Mosjes cards, played with your own coins. `casino.html` runs in a frame of the game.

- `js/app/casino/`: the game's side. `casino.js` (the frame, `#casino/<game>`), `door.js` (Daggoe on Home), `wallet.js` (coins through the ledger, reason `casino`), `table.js` + `table-rules.js` (Dikke Sp*n together, `benchTables/spin` in `firestore.rules`).
- `js/casino/rules/`: the rules and every chance, no screen code. Change odds here.
- `js/casino/ui/`: the page (`shell.js`) and one file per game.
- `tools/casino/odds.cjs` measures what each game gives back; `casino-odds.test.ts` guards it at 90 to 100%. `tools/casino/make-img.py` makes `img/casino/`.
