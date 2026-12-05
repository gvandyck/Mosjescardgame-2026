---
phase: 71-starter-card-effects
plan: 15
requirements: [SEFX-01]
---

# Phase 71 Plan 15: Creative Mosjes B Summary

DJ 80/20 rerolls only his owner's own Quest and Personal Quest rolls (2 single-die rerolls from Level 2), Jeffrey, The Silent Gambler lost his +15 Quest bonus, and Ming, The Natural pays 1 Energy to reveal and draw the top card with an activate-or-keep pause for a Piecie. All 15 starter Mosje abilities are now on the 2.1 text.

## Changes
- `canDjReroll.js`: allowed = 1, or 2 from the slot's level 2; counted per turn key on the slot (`djRerollTurn` + `djRerollCount`; a stamp without a count means 1 use). New helpers `djRerollsAllowed`, `djRerollsUsed`. `djLuckyBeats.js` raises the count.
- `getEligibleReactions.js`: `djReroll:` only on the `afterOwnQuestRoll` moment (D-17).
- `resolveReaction.js` (not in the plan's file list): after a DJ reroll, if another is left the same own-roll window is queued again, so two rerolls work on one roll.
- Gambler: no `gamblerQuestBonusTurn`; `jeffreyGamblerQuestBonus.js` deleted (`git rm`), its trigger registration and clean-up line removed.
- Ming: `mingNaturalLuckyDraw.js` rewritten (reveal to both players, to hand, then private hook `mingActivate`); new `mingActivateChoice.js` (pause, "Activate it for 0 Energy" first, "Keep it in your hand" second; gate-refused or non-Piecie cards give no pause; activation via `activatePiecieFree` from the hand with `skipReactions`). Registered as `MOSJE_TRIGGERS.mingActivate`. Rule entry has no inputs; `abilityEnergyCosts` has Ming at 1.
- New `tests/abilities/starter-creative-mosjes-b.test.ts` (27 tests; 18 failed on the old code).

## Tests
`npm test`: 233 files, 3172 tests green. `ronald-kip-stacking` 13 green. `node --check` clean on every changed src file.

## Old tests rewritten
- `mosjes-rest-b.test.ts`: Ming Natural and Gambler describes removed (moved to the new file).
- `mosjes-deck3-rest.test.ts`: DJ describe cut down to the bot's own-roll use (the rest moved).
- `ability-text-reconciliation.test.ts`: Ming non-Piecie test now expects no MP.
- `tests/ui/simulation/redbull-gambler.spec.js`: one assertion on `gamblerQuestBonusTurn` removed (Playwright, not run).

## Judgement calls
- DJ from Level 2 (index call 7): two single-die rerolls that turn, on one roll or on two. On one roll the same window opens again after the first reroll (the player may pass).
- A free activation started by Ming opens no reaction window (as Chris's), so a Snelle that reacts to a Piecie activation can't answer it.
- The pause is shown only when the drawn card is a Piecie and `piecieActivationGate` allows it; a Stays card with no free slot is refused after the pause and stays in the hand.
- `choiceKind: 'mingActivate'` for the generic Choose modal; options are `{label, choice}`. The bot takes the first option (activate).
- Ming's old `choice` input kind is left in the rules vocabulary (other code may use it).

## Deviations
Rule 3: `resolveReaction.js` changed to re-open the DJ window (needed for two rerolls on one roll). Nothing left red. No stubs.

## Left for later
Playwright card-library rows for Ming, Gambler and DJ that pin the old text (71-22; not run here).

## Questions
None.

## Self-Check: PASSED
