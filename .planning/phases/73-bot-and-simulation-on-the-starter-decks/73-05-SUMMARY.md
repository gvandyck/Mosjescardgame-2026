# Phase 73 Plan 05 Summary

Commit db81e51. npm test 278 files / 3761 tests green; ronald-kip-stacking 13/13 green; node --check clean.

## Measured (9 seeded starter games, seeds 0x71A0+i*0x10+k+1)
| | Baseline (73-CONTEXT) | After 73-04 (measured) |
|---|---|---|
| Reached Level 3 | 0 | 2 (71A3, 71B2) |
| PQ rolled / won | 0 / 0 | 2 / 2 (first roll won both) |
| Ended PERSONAL_QUEST / KNOCKOUT | 0 / 9 | 2 / 7 |
| Turns min / median / max | 21 / 47 / 94 | 21 / 29 / 60 (19 / 29 / 60 when PQ games shorten) |
| engine-refused | 0 | 0 |

Per game turns: 27, 47, 23, 60, 27, 29, 50, 59, 21 (pairs = turns/2). Max Level per game: 2,2,3,2,3,2,1,2,1.

## Tuning rounds (pqValues.js; every round, same 9 seeds)
- R1 GROW_WEIGHT 2.0->2.5: L3 2, PQ 2. No change.
- R2 GROW_WEIGHT 3.0: L3 2, PQ 2 (one PQ game 4 turns shorter).
- R3 KEEPER_ATTACK_WEIGHT 0.15: L3 2, PQ 2 (one KO game 2 turns shorter, still no Level 3).
- Diagnostic only: GROW_WEIGHT 1.0 and 1.5 gave L3 1 / PQ 1, so the direction is right but saturated.
- Result: no round met the target (3 Level 3 games), so pqValues.js is reverted to the original values (unchanged in the commit; no evidence a change helps).

## Diagnosis: why Level 3 is still rare
The plan exists almost always (a PQ in hand with a matching Mosje on 8 of 9 games from turn 1-7, on both seats), so the bot is not missing a plan. The keeper never grows because:
1. Quest attempts at Level 1 fail most of the time and a failed Quest costs MP (71B1: Youri 60 -> 45 -> 20 -> 0 in three consecutive failed 1-die Quests, keeper dead by turn 6; sampled games 71A1/71B1/71C1/71C2 failed 1/4/4/7 of 1/10/6/11 Quests). GROW_WEIGHT x2 pushes the keeper into exactly those gambles.
2. The opponent bot attacks every turn (17-51 attacks per game against 1-13 Quests) and the keeper's MP bleeds away; on losing the keeper the plan restarts on another Mosje (71B1 keeper went Youri, Gandoe, Coert, FPS West, FPS Coert, all Level 1).
3. "This Mosje cannot act" (16) and "no-positive-swing" (11) skips in 71B1: the bot has 1 Mosje alive for most of the game.
So raising the weights cannot help; what is needed is risk-aware growing (do not Quest when the keeper cannot afford the failure) or defending the keeper. Not done: outside the plan's tuning budget and files.

## Guard test thresholds (tests/bot/starter-pq-progress.test.ts)
Level 3 in >= 2 games (measured 2), >= 2 PQ rolls (measured 2), >= 1 PERSONAL_QUEST win (measured 2; slack 1), 0 engine-refused; prints `[STARTER-PQ]` per game. Seen failing with the win threshold temporarily at 3, then restored. Deterministic (vitest result equals node probe).

## Judgement calls
- Tuning reverted rather than keeping a no-gain change.
- The guard test cannot be red before it exists; red was shown by a temporary threshold.
- README test lines reference the pq tests as `pq-plan`, `pq-grow`, `pq-ready`, `starter-new-cards` (.test.ts).

## Not done
- Level 3 reach target (3 of 9) not met; see diagnosis.
- tests/ui/simulation/sim-deck-matrix-results.md was already dirty, not staged.
