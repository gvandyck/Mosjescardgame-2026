# MOSJES Bench v2 prototype

Exploration, not FINAL. Plain HTML/CSS/JS, no build step. See `docs/proto-bench-v2/HANDOFF.md`.

- `data/deck.json`: the 30 cards (after editing, run `node tools/make-deck-js.cjs`)
- `css/mosjes-ui.css`, `js/mosjes-cards.js`: the design system (copy, don't restyle)
- `js/engine/`: rules engine (pure reducer, seeded RNG), `js/bot.js`: the bot
- `css/game.css`: game screen layout (draft)
- `index.html`, `js/ui/`: the game screen (to build)
