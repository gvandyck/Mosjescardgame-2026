---
phase: 70-rules-engine-update
verified: 2026-11-16T00:00:00Z
status: human_needed
score: 4/4 roadmap criteria verified in code; 13/13 NRULE implemented (NRULE-12 partly deferred to Phase 71 by design)
overrides_applied: 0
gaps: []
warnings:
  - truth: "A Personal Quest stays a Personal Quest when it passes through the pile"
    status: partial
    reason: "toGraveyardEntry looks cards up in MOSJES/PIECIES/PLACES/SNELLE_PIECIES/QUESTS only, not PERSONAL_QUESTS. A Personal Quest the owner discards gets type 'HAND_CARD' and name = id. After a deck-out reshuffle it is drawn back as 'HAND_CARD', so canAttemptPersonalQuest (type === 'PERSONAL_QUEST') refuses it and isOpponentProof no longer protects it."
    artifacts:
      - path: "src/engine/graveyardUtils.js"
        issue: "line 8: ALL_CARD_DATA has no Personal Quests (verified: toGraveyardEntry('pq_charge') returns type HAND_CARD)"
    missing:
      - "Add PERSONAL_QUESTS to the lookup in graveyardUtils.js (type PERSONAL_QUEST), plus a test: owner-discard a PQ, deck-out, draw it, attempt it"
  - truth: "No stale 4-dice cap left after the 6-dice change (D-15)"
    status: partial
    reason: "Bot reaction code still treats 4 as the cap, so Sleutelpuntje is not played at 4 or 5 dice. Two comments also still say 4."
    artifacts:
      - path: "src/bot/strategy/chooseReaction.js"
        issue: "line 50: getQuestDiceCount(...) < 4 (cap is 6)"
      - path: "src/abilities/piecie/utilityDicePiecies.js"
        issue: "line 2: comment says clamps at 4"
      - path: "src/abilities/snelle/snelleDiceEffects.js"
        issue: "line 14: comment says 4-dice cap"
    missing:
      - "Use MAX_QUEST_DICE in chooseReaction.js (bot tuning is Phase 73; the comments can be fixed now)"
human_verification:
  - test: "npm run test:sim (Gandalf is running it)"
    expected: "0 crashes, timeout rate < 25%; success criterion 4 says the sim runs clean"
    why_human: "Verifier was told not to run it. Plan index risk 10 says executors could not run it either, so nothing has checked it yet."
  - test: "Playwright tests/ui/win-personal-quest.spec.js and a manual game: tap Play on a Personal Quest in hand, pick a Level 3 Mosje, roll, win or fail"
    expected: "Game over names a Personal Quest win; a fail returns the card to the deck"
    why_human: "Verifier was told not to run Playwright. The UI flow (src/ui/actions/runPersonalQuestFlow.js, main.js:1393) is read and wired but not run."
---

# Phase 70: Rules Engine Update - Verification Report

**Phase goal:** The engine plays by `handover/rules.md`.
**Verified:** 2026-11-16, branch feature/v2.1-design-update, commits e67408b..75fd985
**Status:** human_needed (no failed truth; sim and browser still to be run)
**Re-verification:** No, initial.

## Test evidence (run by the verifier)

- `npm test`: 215 files / 2899 tests passed, exit 0 (matches the expected count).
- `node --check` on the CLAUDE.md file list: clean.
- Debt markers (TBD / FIXME / XXX) in files changed by the phase: none.
- `tests/meta/replaced-rules-2-1.test.ts` guards that LEVEL_3, checkWin, levelUpProtected, welloePile, roundToTen and fail `tokens:` are gone from src (comments stripped). It passes.

## Roadmap success criteria

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Only a Level 3 Mosje completing a Personal Quest wins (type lock, pacing, Needs / Pay / Roll, fail back into deck) | VERIFIED | `canAttemptPersonalQuest.js` checks hand, turn, can-act, acted, Level 3, not fresh, `subtype === def.mosjeType`, `levelAtTurnStart === 3` (set in `turnManager.js:167`), Needs, Pay. `rollPersonalQuestAttempt.js` runs Needs, then Pay, then roll. `resolvePersonalQuestAttempt.js` sets FINISHED / winnerId / winReason PERSONAL_QUEST / winningQuest on a win; `failPersonalQuest.js` discards Needs picks and shuffles the card into the deck. `victoryChecker.getWinReason` returns only KNOCKOUT; `startTurn` has no hold-Level-3 check. |
| 2 | Level-up to 10 MP, triangle +10, Resilient -5 per star (min 5) | VERIFIED | `levelRules.js` (100 / 10 / 10 / cap 100) used by `applyGainToSlot`, `applyGetemt`, `normalizeSlotMp`. `getTriangleBonus` applied in `hitOneTarget`; `resilientDefence` is the last loss step, attacks only, floor 5, so a prevented attack stays 0. `previewAttack` is pure. |
| 3 | Gear and pets attach (max 2, Jeffrey 3), count as ready gear, leave with the Mosje | VERIFIED | `attachStep` / `attachToMosje` / `getMaxAttachments` (mosje_jeffrey = The Strongman, 3). `getReadyPiecies` counts slots plus attachments; used by `needs/kinds/readyPiecie` and `costs/kinds/discardReadyPiecieCost`. `dropAttachments` is called on all three exits (`markMosjeDefeated`, `returnMosjeToHand` in gameState.js:341, `callMosjeBackToWelloe`). `attach: true` is on the 4 starter Attach cards (Dumbbells, Hawaiishirt, Koksmes, Rugbybal), matching card-list.md. |
| 4 | Target, durations (Upkeep), cost-on-play, MP floor, 6-dice cap, single pile each have an engine test; Ronald Kip and sim clean | VERIFIED for tests, sim pending | Tests exist and pass: `target-step`, `durations`, `upkeep`, `costs`, `quest-roll-and-stack-2-1`, `one-pile`. Ronald Kip stacking passes inside `npm test`. Sim not run (see human_verification). |

## Decisions D-01 to D-29

| D | Status | Evidence |
|---|---|---|
| D-01 | VERIFIED | Win removed; loss unchanged (`checkLoss`). |
| D-02 | VERIFIED | See criterion 1. |
| D-03 | VERIFIED | Order Needs, Pay (never refunded), roll via `getPersonalQuestDice` -> `getQuestDiceCount` (cap 6, reroll grants, `pendingQuestRoll` shared). |
| D-04 | VERIFIED | `state.winningQuest` records card, Mosje, dice. |
| D-05 | VERIFIED | `failPersonalQuest` handles slot and attached Needs picks; Pay cards go in `payCosts`; MP / Energy not refunded. |
| D-06 | VERIFIED | `discardFromHand` refuses an opponent discard of a PQ; `opponentPickableHand` is used by Binti, Ronald Chef, attack-reveal and draw Piecies. Other `hand.splice` sites act on the player's own hand. (See warning on the pile type.) |
| D-07 | VERIFIED | All 12 starter PQs have `needs` / `pay` data that match card-list.md; one checker (`needs/checkNeeds`). |
| D-08, D-09, D-10, D-11 | VERIFIED | `levelRules.js`, `applyGetemt` (Level 1 unchanged), no `levelUpProtected` anywhere, `roundToTen` gone. |
| D-12, D-13, D-14 | VERIFIED | Files as above. Order: Power + triangle, then card reducers, then Resilient, then floor 5. Card MP effects ignore Resilient (`source !== 'ATTACK'`). `previewAttack` feeds `ui/board/buildAttackPreview.js`. |
| D-15, D-16 | VERIFIED | `MAX_QUEST_DICE = 6`, min 1 (`getBaseQuestDice`); `advanceQuestStack` returns the card, shuffles, turns one up, no tokens. |
| D-17, D-18, D-19 | VERIFIED | See criterion 3. |
| D-20 | VERIFIED | `targets: true` on Eendjes voeren, Varkenspootjes, Kleine Taks, Master Plan, Cutting Words; this equals the starter cards whose text says Target. Attacks never mark. |
| D-21 | VERIFIED | `engine/durations/*`, Upkeep as last step of `finishStartTurn`. No starter card uses Upkeep, so it is test-only (known). |
| D-22 | VERIFIED as a mechanism | `canPayMpCost` (`mp - amount > 0`), `costGateError` in `piecieActivationGate`, `withCosts` in `runPiecieEffect`. No real card carries `activationCost` yet (Phase 71, accepted). |
| D-23 | VERIFIED as hooks | `keywords/` registry empty, fire points in place. Several hand-discard sites still write the pile directly and skip the Discarded hook (listed in 70-07 summary; Phase 71). |
| D-24 | VERIFIED | `welloePile` gone; `reshufflePileIntoDeck` keeps Mosjes in the pile; cooldown unchanged. |
| D-25, D-26 | VERIFIED | Unchanged rules; `isLegalDeck` + constants exist with tests, not enforced at start (accepted). |
| D-27 | VERIFIED | `bot/runBotPersonalQuest.js`, `choosePersonalQuest`, called from `botDriver.js:341`. |
| D-28 | VERIFIED in code, not run | `ui/actions/runPersonalQuestFlow.js`, `main.js:1393`. |
| D-29 | VERIFIED | `tests/meta/replaced-rules-2-1.test.ts`; hold-L3 spec deleted, `win-personal-quest.spec.js` added. |

## NRULE coverage

NRULE-01 to NRULE-11 and NRULE-13: implemented and tested (NRULE-13 as a checker only, accepted). NRULE-12: the hooks Needs, Attach, Entrance, Discarded, Level Down and Combo are built; "From Level 2" upgrades and Binti's every-other-turn limit are NOT built. The context file and plans index put these in Phase 71, but REQUIREMENTS.md lists them under NRULE-12, so make sure Phase 71 claims them. The Protector's attach flag is also later.

## Where code and rules.md disagree

- rules.md §10: "Cards say Welloe pile when they are about Mosjes." One list plus the `source: 'welloe'` flag (`isFallenMosje`) separates fallen Mosjes from discarded Mosje cards. This is consistent with §15, not a disagreement.
- rules.md §7 / §11: a Personal Quest that reaches the pile loses its type (warning 1). The rule "an opponent can't discard a Personal Quest" then no longer holds for that card.
- rules.md §6: the 6-dice cap is exact in the engine; the bot still assumes 4 (warning 2).
- No other disagreement found.

## Anti-patterns

None blocking. Files over 80 lines (`turnManager.js` and others) are known and accepted in the plans index.

## Gaps summary

No roadmap truth failed. Two warnings: Personal Quests lose their type through the pile (`src/engine/graveyardUtils.js:8`), and the bot reaction check plus two comments still use the old 4-dice cap (`src/bot/strategy/chooseReaction.js:50`). Status is human_needed because the sim (success criterion 4) and the browser win flow have not been run by anyone yet.

_Verified: 2026-11-16 - Verifier: Claude (gsd-verifier)_
