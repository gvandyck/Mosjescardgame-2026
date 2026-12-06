# Phase 71 Plan 26: Bot defaults for the 2.1 starter cards Summary

Bot tables and defaults brought in line with the 2.1 starter cards; seeded bot games on the three starter decks run without a crash or a refused engine call.

## Work
- Recovered a half-finished run (PC reboot): reviewed, kept and verified all of it.
- ABILITY_TIMING for the 15 starter Mosjes (passive/trigger = skip); SELF_LOSS_MP has the three MP prices (no Snoeiertje); comboTags/givesMpPiecies on the starter Piecies; defaultAbilityInputs lost dead input kinds, Gambler stake capped at own Energy.
- New: pickCostMosje (cost_mosje: richest Mosje pays), dropLockedSnelle (chooseReaction ignores a TemPiecie-locked Snelle), questWinChance ease (Zwoele Ming Power) wired into scoreMosjeAction.
- reaction-replay-seeds: Perfect Dodge seed no longer ends in a knockout; now "finished or all 200 turns" like bot-legality.

## Games (cap 200, 3 seeds per pairing, 0 engine-refused)
All 9 FINISHED by KNOCKOUT, 21 to 94 turns (e.g. Physical v Digital 0x71A1 27 turns; Creative v Physical 0x71C1 94 turns).

## Decisions / not done
- No test case for the reaction moments (beforeOppQuestRoll / attacked) with Oh nee toch niet, Aansteker, Handdoek beyond the dropLockedSnelle path; no throw seen in 9 games.
- bot-legality.test.ts not extended with the starter pairings (the new game test covers them).
- shouldUseAbility unchanged (names no removed ability).

## For Phase 73
Bot does not play towards a Personal Quest; cost-step and FPS West answers are legal defaults, not good play.

## Self-Check: PASSED
npm test 242 files / 3363 tests green; ronald-kip-stacking 13 green.
