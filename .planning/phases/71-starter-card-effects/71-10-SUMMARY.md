# Phase 71 Plan 10: Protection Piecies and Rebouleh - Summary

Ctrl+S, Bowie & Stormey and Afblijven! now do what the 2.1 text and rules §13 say; Rebouleh's extra use pays its cost (tested on Binti, no code change needed).

## Changes
- Ctrl+S: `src/abilities/piecie/starter/ctrlS.js` adds a timed effect `noLevelDrop` (until the end of your next turn). `applyMpLossToSlot.js` skips `applyGetemt` (no level drop, no Level Down hook) for a Level 2-3 Mosje at 0 MP under it. Old +15 MP and Quest-win bonus removed (`applyMomentumBoostWin.js` deleted, calls in `resolveQuestAttempt` and `expireThisTurnEffects` removed).
- New step kind `shield` (`engine/steps/kinds/shieldStep.js`) on `coverMosje.js`; Bowie & Stormey (10, 20 for Gandoe/Michelle/Tuk; DJ counts as Gandoe via friend data) and Afblijven! (20, `onlyOppTurn`) are table entries in `cardSteps.js` + `stepPiecies.js`. Old effect functions removed; Bowie's pair bonus gone. `staysBoundReducer` honours `onlyOppTurn`. Booster pets keep their own `cover`, now built on `coverMosje`.
- Tests: new `tests/abilities/starter-protection-piecies.test.ts` (22 tests; 12 failed on the old code, the Rebouleh and some Ctrl+S cases were already right or follow from the fail set).

## Tests
`npm test`: 230 files, 3107 tests green (was 229 / 3086). `ronald-kip-stacking` green. `node --check` clean on every changed src file.

## Old tests rewritten
- `piecies-ed-attack-protect.test.ts`: Afblijven! now 20 less on the opponent's turn; the two Bowie pair-bonus tests removed.
- `piecies-ed-mp-substance-gear.test.ts`: the Momentum Boost +15/+10 test removed (and its import).

## Judgement calls
- Ctrl+S on a Level 1 Mosje: no effect, it goes sideways at 0 as always (call 3 of the index).
- Bowie & Stormey and Afblijven! keep their Piecie slot while they last (their `stays` data unchanged); Afblijven! works only in the opponent's turn (call 4).
- Booster pets (ViannaPoes, Tony, Gekke Vogels, KatjeGang) keep their behaviour; only the shared write moved to `coverMosje`.
- Bot lists (`givesMpPiecies`, `comboTags`) still call Ctrl+S an MP-gain card; left for Phase 73.

## Questions
None.

## Self-Check: PASSED
