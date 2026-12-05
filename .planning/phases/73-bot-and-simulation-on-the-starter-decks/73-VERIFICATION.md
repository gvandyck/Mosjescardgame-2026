---
phase: 73-bot-and-simulation-on-the-starter-decks
verified: 2026-11-23
status: passed_with_gaps
score: 2/2 roadmap criteria met (criterion 1 only weakly)
gaps:
  - truth: "The bot plays towards a Personal Quest (reaches Level 3 reliably)"
    status: partial
    reason: "Plan exists in most games but Level 3 is reached in only about 7 of 48 probe games; 10 PQ rolls in 90 sim games"
---

# Phase 73 Verification

**Verdict: PASS WITH GAPS.** Both roadmap criteria are met to the letter. Criterion 1 is met thinly, and the "plays towards a Personal Quest" intent is only partly delivered.

## Criteria

1. **Legal full games on each starter deck, some Personal Quest wins: MET, weakly.**
   - The sim report shows 90/90 games finished, 0 engine-refused, and Personal Quest wins for Physical (2) and Creative (1). Digital has 0 PQ wins as the winner: its 3 PQ rolls (33% win) are counted but its win-reason row shows KNOCKOUT only. That is consistent with the Digital PQ wins being credited to the opponent's decks. The 6 wins in total are from 10 rolls.
   - 6 of 90 (6.7%) is "some", so the criterion is satisfied as written. It is not strong evidence that the bot "plays towards" the Personal Quest. 84 of 90 games still end by knockout, and the attack share is 83.8%. Only 10 PQ rolls happened in 90 games (5 / 3 / 2 per deck).
   - The code does what the plans said:
     - `getPersonalQuestPlan` finds the keeper.
     - `keeperActionValue` is wired into `scoreMosjeAction`.
     - The hold lists are used in `planPiecieActivations`, `choosePieciesToPlace`, `choosePlaceToPlay` and `defaultAbilityInputs`.
     - `botDriver` runs the Personal Quest first, with `choosePuntoBanco` passed in, and the early Place is played before the action phase.
   - Plan 05 admits that the keeper bleeds MP in failed Level 1 Quests and is lost to opponent attacks. The tuning rounds gave no gain and were reverted. Plan 05's own target (3 of 9 games at Level 3) was missed.
   - **Judgement:** the behaviour is present but weak. Level 3 is reached in about 15% of games. The probe measured 7 of 48 with the risk-aware experiment reverted. A 6-7% win rate is the product of a rare Level 3 and a Personal Quest win chance of about 50%.
   - This will probably feel "bot ignores Personal Quest" to Gandalf. It is enough for the gate, not for the NBOT-01 wording "attempts Personal Quests at Level 3 when Needs and Pay allow" as a reliable pattern.

2. **3x3 sim: 0 crashes, under 25% timeouts, win rates and game length reported: MET.**
   - Evidence is `tests/ui/simulation/sim-deck-matrix-results.md`:
     - gate PASS
     - 0 crashes
     - 0 of 90 timeouts
     - per-deck win rates (PH 77.5%, DG 30%, CR 42.5%)
     - median turns 25 and pairs 12.5
     - p90 46
   - The report separates turns from pairs (the unit mismatch is handled).
   - The "median rounds" sanity row is FLAGGED (25 turns against 15 pairs in the desk sim). It is report-only, and it is in fact mixed units (12.5 pairs falls in the band).

## NBOT-01 detail

- **Hidden-information guard: covered for the new choosers.**
  - Every new state-taking export starts with `asBotView` and has a TRAP_TABLE entry: `getPersonalQuestPlan`, `choosePersonalQuest`, `attackingPayers`, `choosePuntoBanco`, `pickFpsWestBottom`, `piecieHoldSlots`, `pieciesHeldInHand`.
  - `choosePlaceToPlay` and `placeFit` are also guarded.
  - `pickCostMosje`, `keeperActionValue` and `pqHoldLists` have no `asBotView`. They are only called with an already-viewed table or a plan, so this is acceptable, but it relies on the caller.
  - The only opponent reads in the new code are the opponent hand length (public count, `shouldUseFpsWest`) and the bot's own hand. The plan reads the bot's own hand, which is allowed.
  - FPS West's pause options are revealed by the game to the bot. Nothing found reads the opponent's hand contents.
  - The CC-8 text in the plans index says "2+ cards in opponent's hand"; the code matches that. The context file says "holds a non-PQ card the bot may see", so the code is looser than the context file, but it is safe.
  - Not run: `no-hidden-info*.test.ts` by me (the orchestrator reports the full suite green).
- **Gear attach and new costs:** Te Hard Gaan payer (`attackingPayers`), Punto Banco played and called, and FPS West gated and bottoming a Snelle are all present in code.
  - The seeded evidence for Punto Banco is thin: it was played once in 9 games.
  - The sim report does not show Punto Banco or FPS West use, so those behaviours are only unit-tested.

## Gaps, most important first

1. **Level 3 is rare, so the Personal Quest push is weak.** The root causes found in plan 05 are failed 1-die Quests that bleed the keeper, and the opponent attacking every turn. They were not addressed. Plan 05 did not try a risk-aware grow or a defence of the keeper. An experiment was tried and reverted, and the tuning weights are saturated. A follow-up (CC-11 levers) is the obvious next step if Gandalf wants more Personal Quest games. A real playtest should be done before the phase is declared satisfying.
2. **Deck balance is skewed:** PH 77.5%, DG 30%. It is report-only (balancing parked). It still means the Digital deck is "piloted worst". The Digital deck does not win by PQ at all in the sim. NBOT-01 "each starter deck" is satisfied by roll counts, not by wins.
3. **Game length** flagged (median 25 turns). The cap holds with 0 timeouts, so no gate impact.
4. **Housekeeping:** NBOT-01 and NBOT-02 are still unchecked in REQUIREMENTS.md and the Phase 73 line in ROADMAP.md is unchecked. This is for the orchestrator to tick.
5. **The guard test `starter-pq-progress`** pins low thresholds (2 Level 3 games, 1 win). The thresholds are deterministic but will move with any later bot change.
6. **Not independently re-verified by me:** the sim and the U11 browser run (given by the orchestrator, no browser allowed).

No blockers. The phase may proceed to 74, with gap 1 flagged for Gandalf's playtest.
