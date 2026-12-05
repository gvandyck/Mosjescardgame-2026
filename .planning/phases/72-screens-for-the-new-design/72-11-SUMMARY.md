# Phase 72 Plan 11: Card faces in the new pauses, with a visible leave option - Summary

The pending-choice pauses now go through one pure options builder into the 72-01 card option modal: card faces as rows, the "no / leave it" answer as an always-visible labelled button, the drawn card as a prompt card.

## Changes
- New: `src/ui/actions/toPendingChoiceOptions.js` (`pc` -> `{ options, leave, promptCard }`; a leave is `index === -1`, `choice === 'keep'` or `leave: true`).
- `settlePendingChoice.js` uses it; answers are still the original `pc.options[Number(id)]` (resolved by JSON equality, so the extra fields are safe).
- `pickCardOrder.js`, `offerHistorianKeep.js` ("Keep all on top" is now the leave button), `buildAbilityInputOptions.js` (`handCard`, `discardCard`, `oppHandCard` rows carry `cardId`; the discard title says "your pile", D-12).
- Engine, additive only: `cardId` on the options of `gandoeWizardPick`, `fpsWestBottomChoice` ("Leave it" keeps `index: -1`, no cardId), `attachStep` replace; `promptCardId: ctx.cardId` on Ming's `needChoice`.
- `src/engine/mosje/runTriggerJobs.js` (not in the plan's file list): it built `state.pendingChoice` from a fixed field list and dropped `prompt`, so Ming's `promptCardId` (and prompt) never arrived. Now copies `prompt` and `promptCardId` when set. Piecie and Snelle pauses already forward `prompt`.
- Test helpers: `tests/helpers/answerModals.js` and `mosjeCardTrigger.js` now also see `.modal-option-leave`, so card-library rows that answer "Leave it" / "Keep it in your hand" by label still work (the leave is no longer a `.modal-mosje-select-btn`).

## Tests
- `tests/ui/pending-choice-options.test.ts` (5) and `tests/abilities/starter-mosje-pauses.test.ts` (8, incl. the opponent view of FPS West's pause holds no options), seen red first.
- `tests/ui/choices-with-cards.spec.js` (5: Wizard, FPS West, Ming, attach replace, Magic Prompt), seen red on the old code (5 failed), green now.
- `npm test`: 257 files / 3494 tests green. Ronald Kip stacking: 13 green.
- Playwright headless 1920x1080: choices-with-cards 5/5; mosje-cards-2-0 (Wizard, FPS West, Ming, Binti) 10/10; piecie-cards-2-0 (Mouse, MagicPrompt, Schetsboek, Stookerino, Eyelashes, Dumbbells, Rugbybal, Koksmes, Hawaiishirt) 21/21 (a first run overlapped a killed earlier batch and failed 9 spuriously; the clean rerun is green); selection-modal-cards 3/3; ability-banner 2/2; mosje-ui-offers 2/2; hidden-info 2/4 (b and c fail identically on the code before this plan: Stookerino is now an opponent pick, and `botUseAbility` Strategic Insight answers "works on its own"; not mine).
- `tests/ui/cards/mosje-ui-offers-2-0.spec.js` Historian pick changed from `{ index: 1 }` to `{ index: 0 }`: the "Keep all on top" row is now the leave button, so the first card is row 0.

## Shapes found (Stookerino, Those Eyelashes Tho...)
Both go through `opponentDiscardChoice`: pause owned by the OPPONENT, choiceKind `handCard`, options `{ label, cardId }` (one per distinct pickable card, never a Personal Quest), prompt "Discard 1 card from your hand". Already carried `cardId`, so they show faces with no engine change. No leave option: the card text forces the discard.

## Judgement calls (CC-5)
- Leave options only where the card text allows one: FPS West "Leave it", Ming "Keep it in your hand", Historian "Keep all on top". Wizard, Schetsboek, Binti's discard, Stookerino and Eyelashes are forced picks, so no leave is invented; Time Control order/pick keep Cancel.
- Option rows use `card: { cardId }` (the renderer hydrates the definition from the id).
- Screenshot: `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-11-wizard-top-3.png`.

## Deviations
Rule 3: `runTriggerJobs.js` edit (above). Otherwise none. No stubs.
