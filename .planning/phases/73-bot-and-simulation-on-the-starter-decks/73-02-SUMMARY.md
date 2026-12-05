# Phase 73 Plan 02 Summary

keeperActionValue (grow: Quest x GROW_WEIGHT, attack x KEEPER_ATTACK_WEIGHT; ready: only finishing attacks), wired in scoreMosjeAction; gains go to the keeper in pickOwnSlotByRole; STARTER_* profiles.

Tests: npm test 275 files / 3695 tests green; ronald-kip-stacking green; starter-decks-bot-games 9/9 green (0 refused).

## Measured (6 seeded games, seeds 0x71A1/0x71A2 per pairing, after the change)
Weights 1.5 / 0.5: max Level 2,2,2,2,1,2; 0 Level 3 games; 0 PQ rolls.
Weights 2.0 / 0.25 (kept, per the plan rule): turns 27,53,76,25,26,53; all KNOCKOUT; 0 PQ rolls; max Level 2 in all 6; Level 3 games 0/6; 0 refused.
Before (73-CONTEXT): max Level 2, 0 Level 3, 0 PQ rolls. So no measurable Level 3 gain yet; the orchestrator's sim decides.
Games 1 and 2 are identical in both runs (the PHYSICAL v DIGITAL seeds), so the keeper plan is probably inactive there (no matching PQ in hand).

## Judgement calls
- Test scenario uses quest_geen_raad_vraag_aad (coin flip, value 12.5) because Steady Quests (5) tie with the 15 attack after weighting and a tie prefers the attack.
- Finishing-attack test uses a Level 2 target at 10 MP (value 125); a Level 1 target at 10 MP is only 35 (< FINISH_DROP).
- Weights raised once per the rule; tests/bot/pq-plan.test.ts (plan 01) pinned GROW_WEIGHT 1.5, updated to 2.0 and committed with this plan.
- Quest option with value <= 0 is left unchanged by the grow weight (never made positive).
