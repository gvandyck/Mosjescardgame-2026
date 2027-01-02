# ObbyCasino

Four slot-style games and five card tables with Mosjes cards, played with your own coins. `casino.html` runs in a frame of the game.

- `js/app/casino/`: the game's side. `casino.js` (the frame, `#casino/<game>`), `door.js` (Daggoe on Home), `wallet.js` (coins through the ledger, reason `casino`), `table.js` + `table-rules.js` (playing together: Dikke Sp*n and Caribbean Stud, `benchTables/spin` and `/stud` in `firestore.rules`).
- `js/casino/rules/`: the rules and every chance, no screen code. Change odds here.
- Your results per game (`p.stats.casino.games`): `c.pay` opens a round, `c.give` ends it (0 = lost), `c.refund` takes it back uncounted.
- `js/casino/ui/`: the page (`shell.js`) and one file per game.
- `tools/casino/odds.cjs` measures what each game gives back; `casino-odds.test.ts` guards it at about 97 to 101% and checks that no draw is steered (Gandalf, 1 Jan 2027: real rules, honest draws, bigger wins). `tools/casino/make-img.py` makes `img/casino/`.
