# ObbyCasino (mini games prototype)

Five slot-style games and four card tables (roulette, blackjack, higher or lower, Punto Banco) with Mosjes cards and practice coins. Not part of the live game, and never touches a save.

- `js/rules/`: the rules and every chance, no screen code. Change odds here.
- `js/ui/`: the page (`shell.js`) and one file per game.
- `tools/odds.cjs`: measures what each game gives back. `npx vitest run tests/mini-games` guards it at 90 to 100%.
- `tools/make-img.py`: makes `img/` from the game's art.

Play: `npx http-server . -p 5510` from the repo root, then `/prototypes/mini-games/`.
