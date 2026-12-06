# Phase 71 Plan 02: Step handler and Quest dice grants - Summary

Template cards (MP gain, draw, Power up, +die) are now a list of steps as data (`src/rules/cardSteps.js`) run by one handler (`runCardSteps`). Kannetje Melk (25 MP) and Super Saiyan Mos (+30 Power this turn) run on it with unchanged numbers. A later Quest or Personal Quest roll can be given more or fewer dice per Mosje or per player (`player.questDiceGrants`).

## Changes
- `src/rules/cardSteps.js`: `CARD_STEPS` (2 entries), step fields documented in the header.
- `src/engine/steps/`: `stepKinds.js` (`STEP_KINDS`), `runCardSteps.js`, `stepApplies.js`, `stepAmount.js`, `kinds/{gainMpStep,drawCardsStep,powerStep,questDieStep}.js`.
- `src/abilities/piecie/stepPiecies.js`: one bound export per step card (`effect_kannetje_melk`, `effect_super_saiyan_mos`); removed from `mpPiecies.js` / `attackPiecies.js`. `starter/index.js` (empty re-export folder). `piecieEffects.js` re-exports both.
- `src/engine/quests/`: `addQuestDiceGrant`, `questDiceGrantTotal`, `takeQuestDiceGrants`, `grantCountsFor` (new, one function per file); `questDiceSources.js` got the grant source; both `rollCore` functions take grants on their copy after the dice count; `expireThisTurnEffects.js` drops the active player's `thisTurn` grants.
- Tests: new `card-steps` (16), `starter-step-cards` (4), `quest-dice-grants` (11). Guards adjusted: `piecies-coverage` (reads sub-folders), `no-active-mosje` (see below).

## Tests
`npm test`: 222 files, 2956 tests green (was 219 / 2923). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file. The three new test files failed first (missing modules).

## Step fields as built (later plans read this)
Step `{ do, ... }`; `do` is `gainMp | drawCards | power | questDie`; an unknown `do` throws.
- `gainMp`: `amount`, `comboAmount?`, `friendAmount?: { friends, amount }`.
- `drawCards`: `count` (default 1).
- `power`: `amount`, `comboAmount?`, `friendAmount?`, `duration: 'thisTurn' (default) | 'untilEndOfYourNextTurn'`.
- `questDie`: `amount` (negative allowed), `lasts: 'thisTurn' (default) | 'untilUsed'`, `on: 'picked'` binds to the picked Mosje, `friendAmount?`.
- Any step: `onlyIf: { friendOnField: [names], pickedFriend: [names], combo: true }` (all given keys must hold).
- `runCardSteps(state, playerId, cardDef, ctx, steps = CARD_STEPS[cardDef.id])`: returns a new state. Picked Mosje = `ctx.costPaidBy`, else `ctx.attachedTo`, else own-Mosje pick (`resolvePiecieOwnSlot`, needs a `PIECIE_TARGETS` own_slot_index entry); looked up only if a step's kind says `needsMosje(step)`.
- Kind shape: `{ needsMosje(step) -> bool, run(state, playerId, step, { cardDef, ctx, picked, amount }) -> state }`; a new kind is one file plus one line in `stepKinds.js`.
- Adding a step card: an entry in `CARD_STEPS` plus one `stepCard('<card id>')` export named as the card's effectId in `stepPiecies.js`.
- Grant: `{ amount, lasts, slotIndex?, cardId?, friendAmount?, sourceCardId? }`. A bound grant counts only for that slot and card id; it is dropped at the player's next roll once that Mosje has left. Total is clamped by the existing 1..6 clamp in `getQuestDiceCount`.

## Deviations / judgement calls
- [Rule 3] `tests/engine/no-active-mosje.test.ts` scanned source text for own-target pickers and no longer saw the two moved effects; it now also counts step cards whose steps need a Mosje (from `CARD_STEPS`). `OWN_TARGET_EFFECT_IDS` unchanged.
- `runCardSteps` takes an optional 5th argument `steps` (default the table entry) so tests can run arbitrary steps without table entries.
- `grantCountsFor.js` added as its own file (one function per file; not in the plan's file list).
- `questDiceGrantTotal(state, playerId, slot)` finds the slot index with `indexOf(slot)` (as `getPower` does), since the dice-source ctx has no index.
- Grants are also taken for a trained Quest (0 dice rolled); kept simple, no card gives grants yet.
- `starter/index.js` has no exports yet; `piecies-coverage` now reads every `.js` under `src/abilities/piecie/` including sub-folders.
- The dry-run test checks the given state keeps its grant; the dry run itself runs on a clone inside `rollCore`.

## Questions
None.

## Self-Check: PASSED
