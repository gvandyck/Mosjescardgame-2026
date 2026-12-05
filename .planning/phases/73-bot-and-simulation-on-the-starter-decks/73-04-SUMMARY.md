# Phase 73 Plan 04 Summary

Hold what the Personal Quest names (ready Piecies, hand cards, Energy) and play the needed Place before the actions (CC-5).

Tests: npm test 277 files / 3757 tests green; ronald-kip-stacking green; node --check clean.
Seeded starter games (9): Level 3 reached 2, Personal Quest rolled 2, ended by PERSONAL_QUEST 2 (71a3 Physical v Digital, 71b2 Digital v Creative; both first roll won). 7 by KNOCKOUT, 0 engine-refused.

## Judgement calls
- Helpers take `(state, botId, plan)` and start with asBotView; choosers compute the plan themselves via getPersonalQuestPlan (TRAP_TABLE has the two new helpers).
- Driver also skips held slots when re-locating a planned Piecie by cardId, so a second copy of a held card cannot sneak in.
- `pqReserve`/`reserveEnergy` closures cover Phase C budget, the activation canBotAfford, proactive Snelle, Place and shouldUseAbility.
- Early Place is played before Phase C only when plan.holdActive and needPlaceIds non-empty; Phase F calls the same closure and does nothing if the Place is already in play.
- Scenario tests set hand and Energy after `startTurn` (it draws and tops up Energy). The Michelinster driver scenario was already green after the chooser edits; the Sterke Jongen and Aloha ones were red until the driver edit. Unit tests started red as the helper modules did not exist.
- choosePlaceToPlay "regardless of fit" cannot be shown red on its own (Gym fit is already above 0 for a Physical keeper); the driver order test covers the behaviour.

## Not done
- sim-deck-matrix-results.md was already dirty and was not staged.
