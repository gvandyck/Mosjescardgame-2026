# MOSJES Bench v2 prototype

Exploration, not FINAL. Plain HTML/CSS/JS, no build step. Current state: `docs/proto-bench-v2/STATUS.md`.

- `data/deck.json`: the 30 cards (after editing, run `node tools/make-deck-js.cjs`)
- `img/card-thumbs/`: small pictures for the Card index (after adding or changing art, run `node tools/make-card-thumbs.cjs`)
- `css/mosjes-ui.css`, `js/mosjes-cards.js`: the design system (copy, don't restyle)
- `js/engine/`: rules engine (pure reducer, seeded RNG), `js/bot.js`: the bot
- `css/game.css`: game screen layout
- `js/app/`, `css/shell.css`: the app shell (local save `save.js`, hash router `router.js`, Login, placeholder dashboard, `#game` route in `boot.js`); see `docs/proto-bench-v2/screens/`
- `index.html`, `js/ui/`: the game screen (util, popups, board, sheets, flows, screens, app). Art path prefix: `UI.ART_BASE` in `js/ui/util.js`

## Changelist (Gandalf, 26 Dec 2026)

Every change Gandalf can notice gets a line in Admin, Changelist, in his menu. Put it in the commit message, on one line:

    Changelist: Coert (KasteLuck) can open a pack from de Bank for 1 Energy.

- Plain English for somebody who doesn't code. Say what is different in the game. Use card names as they are on the card, no file names or commit words.
- `Changelist: none` for tests, docs and cleanup. Several commits for one change: the line on one of them, `none` on the others.
- The build (`tools/changelist/make.cjs`) makes the list from the commits, with their time. Without a line, a feat/fix/card/revert commit shows its tidied title and the build prints a warning. Fix a text afterwards in `tools/changelist/texts.json` ("commit id": "text", or "" to hide it).

Play locally: `npx http-server . -p 5510` from the repo root, then open `http://localhost:5510/prototypes/bench-v2/`.

Tests: `npx vitest run tests/proto-bench-v2` (engine) and `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` (full games by taps at 390×844, vs Bot and hot-seat; `shell.spec.js`: Login and routes at phone and desktop size).
