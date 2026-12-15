# MOSJES Bench v2 prototype

Exploration, not FINAL. Plain HTML/CSS/JS, no build step. Current state: `docs/proto-bench-v2/STATUS.md`.

- `data/deck.json`: the 30 cards (after editing, run `node tools/make-deck-js.cjs`)
- `img/card-thumbs/`: small pictures for the Card index (after adding or changing art, run `node tools/make-card-thumbs.cjs`)
- `css/mosjes-ui.css`, `js/mosjes-cards.js`: the design system (copy, don't restyle)
- `js/engine/`: rules engine (pure reducer, seeded RNG), `js/bot.js`: the bot
- `css/game.css`: game screen layout
- `js/app/`, `css/shell.css`: the app shell (local save `save.js`, hash router `router.js`, Login, placeholder dashboard, `#game` route in `boot.js`); see `docs/proto-bench-v2/screens/`
- `index.html`, `js/ui/`: the game screen (util, popups, board, sheets, flows, screens, app). Art path prefix: `UI.ART_BASE` in `js/ui/util.js`

Play locally: `npx http-server . -p 5510` from the repo root, then open `http://localhost:5510/prototypes/bench-v2/`.

Tests: `npx vitest run tests/proto-bench-v2` (engine) and `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` (full games by taps at 390×844, vs Bot and hot-seat; `shell.spec.js`: Login and routes at phone and desktop size).
