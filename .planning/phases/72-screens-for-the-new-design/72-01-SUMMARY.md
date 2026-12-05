# Phase 72 Plan 01: Card options in the generic option modal - Summary

`showOptionSelect` now takes card options (`cardId` / `card` / `live`), a `promptCard` and an always-visible `leave: { id, label }`; modals without them draw byte-identical markup.

## Changes
- New: `src/ui/modals/resolveOptionCard.js`, `buildOptionRowHtml.js`, `buildLeaveOptionHtml.js`, `mountOptionCards.js`; `styles/selection-modal-cards.css` (linked in `game.html`).
- `src/ui/modalManager.js`: only the body of `showOptionSelect` plus 4 imports. `src/main.js`: test hook `openOptionSelect(config)` (result in `window.__lastOptionSelect`).
- Tests: `tests/ui/selection-modal-cards.test.ts` (11, seen red first), `tests/ui/selection-modal-cards.spec.js` (3, seen red first).

## Results
- `npm test`: 245 files / 3377 tests green. Ronald Kip stacking: 13 green.
- Playwright headless 1920x1080: 16/16 (3 new + attack-action 10 + win-personal-quest 3).
- Screenshot: C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-01-card-options.png

## Judgement calls
- `mountOptionCards(container, options, render = renderCard)` takes an injectable renderer so the vitest (node environment, no jsdom) can test it with a fake container.
- Card width 190px (plan said 210): with a prompt card, 5 faces, Leave and Cancel, 210px pushed Cancel off the 1080 px screen.
- The leave button handler is bound with the card rows; Cancel unchanged.

## Deviations
None. No stubs. Nothing red.
