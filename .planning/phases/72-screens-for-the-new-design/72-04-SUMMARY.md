# Phase 72 Plan 04: Play a Personal Quest by tap Summary

Tapping a Personal Quest in the hand opens its detail (Needs / Pay / Roll) with a Play action that is off, with the engine's one-sentence reason, when it cannot be played; the Mosje pick shows faces, the result modal shows the dice as a row, and a fail logs what it discarded.

## Changes
- New pure helpers: `src/ui/personalQuests/getPersonalQuestPlayState.js`, `buildPersonalQuestMosjeOptions.js`, `describePersonalQuestFail.js`, `describeRollNeed.js`; `src/ui/dice/buildDiceRowHtml.js`; `src/ui/modals/buildPersonalQuestSections.js`, `buildPreviewActionsHtml.js`; `styles/dice-row.css` (linked in `game.html`).
- `modalManager.js`: `showCardPreview(card, { actions, reason })` with a PERSONAL_QUEST branch and an actions block; `showOptionSelect` takes `dice: { values, need }`.
- `handRenderer.js`: tap on a Personal Quest opens the detail with Play (enabled by `getPersonalQuestPlayState`, else disabled with title and reason); the hand Play button stays and its title is the reason.
- `runPersonalQuestFlow.js`: Mosje pick by faces, dice row in the result modal (option id `ok` kept), fail log from `describePersonalQuestFail`.
- `styles/board.css`: `.cd-why`, `.cd-actions`.
- Tests: `tests/ui/personal-quest-play-state.test.ts` (14, seen red first), `tests/ui/personal-quest-play.spec.js` (4, seen red first).

## Results
- `npm test`: 248 files / 3415 tests green. Ronald Kip stacking: 13 green. `node --check` clean on every changed src file and the CLAUDE.md UI list.
- Playwright headless 1920x1080: see the report (personal-quest-play 4, win-personal-quest 3, personal-quest-cards-2-1, cardv1-hand, game-over-2-0).
- Screenshot: C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-04-personal-quest-detail.png

## Judgement calls
- CC-2 dice: a row of die faces in the result modal, no animation. The spec asserts 3 `.die` (Alyssa rolls 3 dice at Level 3 with Str 3), not the 4 the plan guessed.
- CC-4 reason: not your turn, then "You have no Level 3 Mosje", then the engine error of a Level 3 Mosje of the right type first, else any Level 3 Mosje.
- The v1 hand card has no visible Play button, so `playCardFromHand` (tests/ui/helpers.js) now also clicks an enabled Play in the opened detail. This keeps every existing spec that plays a Personal Quest from the hand working (`forceHumanPersonalQuestWin`, the card library).
- `win-personal-quest.spec.js` test 2 (no legal Mosje) now reads the reason from the detail and closes it, instead of the old "cannot be played" modal.
- `personal-quest-registry-2-1.js`: the High Roller pick `/2 Energy/` also matched the Mosje face row (its ability text says "1 or 2 Energy"), so it is now `/^\s*2 Energy/`.
- Fail spec uses Sterke Jongen (Gym + a ready gear Piecie) so the pile really grows; Charge! discards nothing (unit-tested "nothing was discarded" wording).
- The fail line compares the pile at flow start with the pile after the resolve, so Pay discards count as discarded too.
- Stale-Play spec (T-72-06) expects the engine-backed "cannot be played" modal from the flow, not "Cannot attempt".
- Added `describeRollNeed.js` (not in the plan's file list) for the "Need 2x 4+" text.

## Deviations
None beyond the test-helper edits above. No stubs. Nothing red known.
