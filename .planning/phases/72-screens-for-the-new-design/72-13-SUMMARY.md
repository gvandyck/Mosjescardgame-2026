# Phase 72 Plan 13: Starting Mosje pick Summary

A lobby game (Play vs Bot) asks the player for the starting Mosje from the deck's five as card faces; the bot's stays random.

## Changes
- `pickStartingMosje(deckDef, chosenId)`: chosen id used only if it is in `deckDef.mosjes` (T-72-19/20); `createPlayerState` passes `config.startingMosje`.
- `buildStartTarget`: `pickStart: true` in the offline session (Watch Bots unchanged, null session).
- `src/ui/actions/askStartingMosje.js`: `showOptionSelect` with 5 card options, no cancel, no leave.
- `main.js`: `startGame(..., startingMosjeId)`; offline branch asks first only when `pickStart === true` (deck from `resolveCustomDeckDef` or `STARTER_DECKS`), else the old synchronous path.
- Specs updated: `lobby-2-0.spec.js` D-04 and `game-over-2-0.spec.js` D-20 click the first face (lobby / Play again now ask).

## Results
- `npm test`: 258 files / 3507 tests green. Ronald Kip stacking 13 green. `node --check` clean on all changed files and the CLAUDE.md UI list.
- Playwright headless 1920x1080: starting-mosje-pick 2/2; lobby-2-0 + smoke + full-game-2.0 + turn-flow-2-0: 23 passed, 2 failed before my fix; D-04 (lobby) fixed and passes; U11 Regelaars vs Regelaars bot-vs-bot times out (passive game, Phase 73, independent of this plan). game-over-2-0: D-19 passes; D-20 and D-21 still red from the already-known deck-id issue (72-14).
- Screenshot: C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-13-starting-mosje.png

## Judgement calls
- The vitest tests were seen red first; the new Playwright spec was written before the code but run after it (not seen red).
- The two lobby-started specs got a one-line pick click; 72-14 should keep that line in D-20.
- `mobile-canary.spec.js` taps lobby Start and only waits for the URL, so it is unaffected (not run).

## Deviations
None. No stubs.
