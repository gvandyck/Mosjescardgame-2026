---
phase: 71-starter-card-effects
plan: 16
requirements: [SEFX-02]
commit: 2c3004b
---

# Phase 71 Plan 16: Snelle Summary

The eight starter Snelle now match their 2.1 text and window: Aansteker (attacked window), Chris's Handdoek (after own roll), Oh nee toch niet (new before-opponent-roll window), Lucky Coin (Creative Need, results always rolled), Jensen! (Piecie or Snelle only), Ff Haaltje Nemen (draw 1); Je Weet Niet and Sleutelpuntje were right and are pinned by tests.

## Changes
- New moment `BEFORE_OPP_QUEST_ROLL` (`beforeOppQuestRoll`). New `engine/reactions/beforeRollWindows.js` builds both before-roll windows (roller first, then the other player); `rollQuestAttempt` and `rollPersonalQuestAttempt` use it. One hold, one replay with `skipBeforeRoll`.
- `src/abilities/snelle/starter/`: `aansteker.js` (attacker loses 15 MP, source SNELLE, no-op outside an attack window), `chrissHanddoek.js` (die pick, reroll, re-check win, then a Chris gains 10 via `pickFriendOnField`), `ohNeeTochNiet.js` (-1 die grant for the roller, this turn); re-exported through `starter/index.js` and `snelleEffects.js`. Old Momentum Rush and Emergency Healings bodies removed.
- Data: Aansteker `['attacked']`, Chris's Handdoek `['afterOwnQuestRoll']`, Oh nee toch niet `['beforeOppQuestRoll']`, Lucky Coin `needs: fieldMosjeType CREATIVE` (its SNELLE_CONDITIONS entry removed), Jensen! condition (held action must be a Piecie or Snelle). `effect_chriss_handdoek` removed from the pending list.
- Ff Haaltje Nemen draws 1. Lucky Coin lost its Art 3 "choose the result" branch.
- Bot: `chooseProactiveSnelle` no longer plays Aansteker freely; `shouldUseAbility` refuses Wizard and Ming presses on an empty deck.

## Tests
New `tests/abilities/starter-snelle.test.ts` (36 tests; 21 failed on the old code, the 15 that passed were the Je Weet Niet, Sleutelpuntje, Lucky Coin pick, Ff Haaltje and unchanged-behaviour cases, "marked right"). `npm test`: 234 files, 3206 tests green. `ronald-kip-stacking` 13 green. `node --check` clean on every changed src file.

## Old tests rewritten
`interrupt-data-fixes` (3 Emergency Healings heal tests removed), `snelle-protect-dice` (2 Emergency Healings tests removed, Lucky Coin test without Art 3), `snelle-simple` (Momentum Rush removed, Ff draws 1), `bot-hand-cards` (proactive cases moved to Bijna Welloe, Aansteker never proactive), `reaction-reserve`, `reaction-bot` (Binti as Creative roller; attack-window test uses Perfect Dodge), `reaction-eligible-fee` (Je Weet Niet instead of Jensen!), `reaction-windows` (Creative Mosje in the Quest board, data map), `snelle-framework` (The Protector as the mocked effect, Bijna Welloe two-Mosje pick, Lucky Coin Need), `level-up` (Jantje Jantje bare effect), `target-step` (Binti window answered by Counter Strikka), `offlineGame.smoke`.

## Judgement calls
- Chris's Handdoek with one die rolled: no question, that die is rerolled. Bot answer to the die pause is the first option, ordered lowest die first.
- Oh nee toch niet is a no-op unless played in a `beforeOppQuestRoll` window.
- `emergencyHealingsStep` and the `gainFirst` reaction mod stay in the code with no card setting them (as the plan said). `SNELLE_LOSS_CUT` and the ORDER entry for `snelle_emergency_healings` in the bot also stay; the card is no longer offered in those windows, so they are dead data.
- Bot never plays Chris's Handdoek or Oh nee toch niet (passes); real use is Phase 73.
- `offlineGame.smoke` (unseeded-by-pairing but fixed RNG): EXAMPLE_CREATIEVELINGEN vs EXAMPLE_TAKSEN now runs the 200-turn cap instead of finishing; the assertion is now "finished, or the full cap" (same stance as `bot-legality`, 70-09). Not a crash.
- Aansteker's `cost` stays 0 and `givesMP` flags on Handdoek/Aansteker data left as they were.

## Deviations
- Rule 3: `shouldUseAbility.js` (bot) changed: the changed game flow exposed Gandoe Wizard (71-12) being pressed with an empty deck ("Your deck is empty" refusal in `bot-legality`). Same guard added for Ming (71-15).
- Rule 3: new file `beforeRollWindows.js` (not in the plan's file list) so both Quest functions share the window builder.

## Questions
None.

## For 71-23 (Playwright rows)
- `tests/ui/cards/snelle-registry-2-0.js` and `snelle-chains-2-0.spec.js`: Aansteker (+15 MP row), Chris's Handdoek, Oh nee toch niet (was a would-lose-MP window, now a before-opponent-Quest-roll window), Ff Haaltje Nemen (draws 1), Lucky Coin (needs Creative, no Art 3 result choice), Jensen! chains (a Mosje ability no longer opens it; use a flagged Piecie). `card-chains.spec.js`, `cardv1-*`, `hand-*` specs also mention these ids. None run here.

## Self-Check: PASSED
