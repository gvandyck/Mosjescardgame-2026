---
phase: 70-rules-engine-update
plan: 03
requirements: [NRULE-11, NRULE-13]
commit: 5fe5e99
---

# Phase 70 Plan 03: One pile per player, deck-out keeps Mosjes, 40-card deck rule

## What changed
- State: `welloePile` is gone. A fallen Mosje is a compact entry `{ cardId, name, type: 'MOSJE', source: 'welloe' }` in `player.graveyard` (field name kept, as the plan said).
- New `src/engine/pile/`: `getPileMosjes`, `getPileCards`, `addMosjeToPile`, `takeMosjeFromPile`, `reshufflePileIntoDeck`, plus `isFallenMosje` (added, see calls).
- Deck-out (`phaseDrawCard`): the non-Mosje cards of the pile become the deck, Mosje entries stay; "nothing to reshuffle" = no non-Mosje card in the pile; draw, counters, `cooldownTurn`, `_deckOutEvent` unchanged.
- `markMosjeDefeated`, `callMosjeBackToWelloe`, `summonFromWelloe`, `welloePileOptions`, `welloeReturn`, `detectReactionMoments` read/write the one pile.
- `deckRules.js` (40, 1) and `isLegalDeck.js` (`{ ok, errors }`): all three starter decks legal. Not called at game start.
- UI minimum: `boardRenderer` (deck/discard pile shows `getPileCards`, Welloe button shows `getPileMosjes`), `modalManager` graveyard list, `getFieldSlots`, `buildGameSummary`, `describeWin`, `injectWelloeMosje` hook. The board view model no longer has a `welloePile` field.

## Tests
`npm test`: 201 files, 2699 tests, all green. `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and on the CLAUDE.md list. New: `one-pile.test.ts` (10), `deck-rules-2-1.test.ts` (14: deck rule, the 3 starter games, the 3 kept rules). About 17 old test files moved to the one pile. Headless Playwright (temp config, deleted): `tap-only-turn`, `getemt-sideways`, `empty-field-summon` all pass, so the board loads and a full turn plays.
Note: I wrote the new tests together with the code, I did not run them against the old code first (the old code has two lists, so they cannot pass there).

## Judgement calls
- "Fallen" has two meanings, on purpose. Deck-out and the Welloe pile button use every `type: 'MOSJE'` entry (rules section 10: Mosjes stay in the pile). The "discard pile effects cannot take it" guard (T-70-03) uses only `source: 'welloe'` (`isFallenMosje`), so a Mosje card that was discarded from a hand can still be taken back by TemPiecie, as the existing test requires.
- Discard-pile read sites, changed (skip fallen Mosjes): TemPiecie (`utilityHandPiecies`), `buildAbilityInputOptions` discardCard picker, `removeDiscardsFromGame` (Parkeren Delft, engine guard), `pickQuestChoices` (its picker), `chooseQuestChoices` (bot), `piecie_huisbaas` (top card of the pile = top non-Mosje card), `modalManager` + `boardRenderer` discard lists.
- Left alone: `snelleMpEffects` (filters type PLACE), `snelleConditions` Chillingsvoorbij (PLACE), `activatePiecieFree` / `ronaldMastermindMasterPlan` / `defaultAbilityInputs` (match Piecie ids, a Mosje never matches), `questExtras` gear count (tag gear), `actionAnimations` (only a before/after count), all push-only sites.
- Browser specs that read `players.X.welloePile` (card registries, `getemt-sideways`, `card-chains`, `snelle-chains-2-0`, `empty-field-summon`): `getGameState` in `tests/ui/helpers.js` now adds a non-enumerable, test-only `welloePile` view (the fallen Mosjes) from `tests/helpers/fallen.js`, so those specs and registries stay unchanged. `game-over-2-0.spec.js` reads `graveyard` directly (one-line fix).
- `tap-only-turn.spec.js` had two numbers broken by 70-02 (triangle +10, Resilient -5); it now takes the expected hit from `previewAttack`.
- The deck-out cooldown: this engine marks the deck-out turn itself as the cooldown turn (cleared at endTurn), the test pins that.
- The "first player skips the draw" test uses an Example Deck: the 2.1 starter decks deal a random starting Mosje and some Mosjes replace the draw step, which made the test flaky.
- Entries are now compact (no MP/level/traits); nothing read the old slot copy.

## Questions for Gandalf
- Should `isLegalDeck` be enforced at game start? The hidden Example Decks and custom decks from the deck builder are 30 cards without Personal Quests and would be refused.
- A Mosje card discarded from a hand now stays in the pile at deck-out (it used to be reshuffled). OK, or should only fallen Mosjes stay?

## Not run
Playwright specs not run (not touched, reading through the `welloePile` view): `tests/ui/cards/card-chains.spec.js`, `snelle-chains-2-0.spec.js`, `game-over-2-0.spec.js`, the card registries. Phase 72 owns the real pile view.
