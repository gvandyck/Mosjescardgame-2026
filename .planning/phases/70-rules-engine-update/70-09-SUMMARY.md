---
phase: 70-rules-engine-update
plan: 09
requirements: [NRULE-01]
commit: 75fd985
---

# Phase 70 Plan 09: The only win is a Personal Quest

## What changed
- D-01: `src/engine/winLose/checkWin.js` deleted (`git rm`), its call removed from `startTurn`; comments in `victoryChecker.js` and `turnManager.js` say the win is set by `resolvePersonalQuestAttempt` and `checkVictory` decides only the loss. `checkLoss` untouched.
- `src/engine/personalQuests/getPersonalQuestOptions.js` (pure): every Personal Quest in hand x every own Mosje, `{ cardId, slotIndex, ok, error }` from `canAttemptPersonalQuest`. Read by the bot, the Play flow and the Mosje tray.
- Bot (D-27): `strategy/choosePersonalQuest.js` (first legal card x Mosje, optional slot), `strategy/defaultPersonalQuestChoice.js` (engine defaults; "any amount of Energy" Pay = all Energy rounded down to even), `bot/runBotPersonalQuest.js` (roll then resolve, or hand a window to `settle()`), and in `botDriver.js` a Personal Quest pass at the start of `runActionPhase`, a `finishHeldQuest` branch for a held `kind: 'personal'` roll, a `personal-quest` step kind and a `personal-quest-roll` metric. `chooseQuestCostChoice` never offers a Personal Quest as a discard.
- Human (D-28): `ui/actions/runPersonalQuestFlow.js` (+ `pickPersonalQuestChoice.js`, `pickFromCandidates.js`): which card (when several), which Mosje (illegal ones disabled with the engine's reason, an info modal when none is legal), only the real choices (ready Piecie, discards, Energy), roll with reaction windows through `settle`, dice modal, resolve. Wired to the hand Play button (`handRenderer.js`: the old V4 `QUEST/PERSONAL` branch is now `PERSONAL_QUEST`, button reads "Play"), a new "Personal Quest" chip in the Mosje tray (`getMosjeTrayActions.js`, `createBoardController.js`) and `main.js` (`runPersonalQuest`, calls `handleGameOver` when the game finished). `describeWin` has a `PERSONAL_QUEST` case (names the Mosje and the card from `state.winningQuest`); `rewardOverlay.js` header updated.
- Test hook `setMosjeOnField` now sets `levelAtTurnStart = level`; option `startedTurnAtLevel: false` switches it off.

## Tests
- New, written first and seen failing: `tests/engine/personal-quest-win.test.ts` (renamed from `hold-level-3-win.test.ts`, E7 titles kept so the E-index guard stays live), `tests/bot/bot-personal-quest.test.ts` (15 incl. 3 bot-vs-bot games), `tests/ui/win-personal-quest.spec.js` (browser, 3 tests; the first two failed on the old code), `tests/meta/replaced-rules-2-1.test.ts` (7).
- Old tests rewritten: `no-hidden-info` (two new TRAP_TABLE entries), `offlineGame.smoke` (invariant: Level 3 may hold 100 MP), `bot-legality` (see judgement calls), `game-over-2-0.test.ts`, `deck-matrix-report.test.ts`, `build-sim-record.js` (win reasons `PERSONAL_QUEST` / `KNOCKOUT`). `forceHumanHeldLevel3Win.js` replaced by `forceHumanPersonalQuestWin.js`; `win-hold-level3.spec.js` deleted.
- `npm test`: 215 files, 2899 tests green (base 213 / 2871). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list (one file per call).
- `npm run test:sim` was NOT run (Gandalf starts it himself; the phase's success criterion 4 needs it).

## Bot-vs-bot games (cap 200 bot turns, seeded)
Zero `engine-refused` metrics in all of them. Seed 0x70A0..2: TAKSEN vs REGELAARS finished after 31 turns (KNOCKOUT), REGELAARS vs CREATIEVELINGEN after 95 (KNOCKOUT), CREATIEVELINGEN vs TAKSEN after 43 (KNOCKOUT). The 15 `bot-legality` games: at least one no longer finishes inside 200 turns now that holding Level 3 does not win and the bot only attempts a Personal Quest when it is already legal (no planning toward it): real bot play is Phase 73.

## Real browser
Yes: `tests/ui/win-personal-quest.spec.js` and the rewritten `full-game.spec.js` "reaching Level 3" test play a Personal Quest win in the real game (headless 1920x1080): Play on `pq_charge`, pick the Level 3 Mosje, dice, game-over overlay with `data-win-reason="PERSONAL_QUEST"` naming the card and the Mosje. `full-game.spec.js` also proves that reaching Level 3 and holding it through a whole round does not win.

## Playwright
Run headless through a temp config (deleted). Fixed here (assertion/seed on the new rule): `snelle-reaction` (loss = `previewAttack(...).final`), `attack-and-quest-2-0`, `attack-action`, `quest-stacks`, `tap-only-turn` (no fail tokens, Quest shuffled back so the same card can come up again), `card-chains` (level-up resets to 10), `game-over-2-0` (first test), `full-game` (Level 3 test), `full-game-2.0` (win reasons). Verified passing: `turn-flow-2-0`, `getemt-sideways`, `empty-field-summon`, `mechanics`, `mosje-chains-2-0`, `quest-card-tiers`, `board-layout-2.0` (first 4).

### Playwright specs for Phase 72 / 73 (and 71)
Full run of the card library files, headless: 356 tests, 290 pass, 66 fail. These pin per-card expected numbers or old card text, not the plumbing; not fixed here (a row-by-row rewrite against the new starter card texts is the Phase 71 card pass; the starter roster and bot play are Phase 73).

| Spec | Failing rows | What it pins / why it waits |
|------|--------------|------------------------------|
| `tests/ui/cards/quest-cards-2-0.spec.js` (registry `quest-registry-2-0.js`) | 34 of the Quest rows | expected MP / Level after a Quest win or fail (level-up resets to 10, Level 3 caps at 100, Quest shuffled back not token-discarded: "was replaced after one failure"). Wait for Phase 71 card pass and the 72 Quest face |
| `tests/ui/cards/snelle-cards-2-0.spec.js` | 11 | attack numbers (+10 triangle, -5 Resilient, 5 floor) and Jensen! windows against Affoe / Harde Didde / Klaar Met Jou, which are not flagged `targets: true` (70-05): Phase 71 |
| `tests/ui/cards/place-cards-2-0.spec.js` | 9 | Place numbers after attack / level changes: Phase 71 |
| `tests/ui/cards/piecie-cards-2-0.spec.js` | 5 | Piecie numbers with new level / attack math: Phase 71 |
| `tests/ui/cards/mosje-cards-2-0.spec.js` | 4 (Michelle Tough Gamble, Alyssa Unstoppable, FPS Coert Headshot, Jeffrey Gambler) | "Level 2 / 0 MP" resets and ability numbers: Phase 71 |
| `tests/ui/cards/snelle-chains-2-0.spec.js` | 3 (Jensen! chains, Harde Didde + Jensen!, Klaar Met Jou + Jensen!) | Jensen! needs a Target flagged card; swap to a flagged card in Phase 71 |
| `tests/ui/game-over-2-0.spec.js` | D-20 and D-21 | assert deck id `EXAMPLE_TAKSEN` after Play again, the app now stores `STARTER_PHYSICAL` / `STARTER_DIGITAL` (deck-id naming from Phase 69, unrelated to this plan; not confirmed on the old code) |
| `tests/ui/full-game-2.0.spec.js`, `full-game.spec.js` passive-game tests, `sim-deck-matrix.spec.js` | not run | bot-vs-bot games must reach an end; with the hold-Level-3 win gone the bot only ends games by KNOCKOUT or an opportunistic Personal Quest: needs real bot play, Phase 73 |
| `tests/ui/cards/*cardv1*`, `card-faces-*`, remaining non-rule specs | not run | not touched by the rules in this plan |


## Judgement calls
- The Personal Quest pass runs BEFORE `orderActingMosjes`: that function drops a Mosje with nothing worth doing, so a legal Personal Quest would never be reached through the value ordering.
- `bot-legality` asserted "every game FINISHED within 200 turns"; the plan says not to assert that (Phase 73). It now asserts at most 200 turns, and that an unfinished game used all 200. All other legality assertions are unchanged.
- Renamed my bot helper to `runBotPersonalQuest` because `attemptPersonalQuest` is on the V4 banned-literal list in `v4-leftovers-removed.test.ts` (kept; 70-08 had only un-banned `canAttemptPersonalQuest`).
- A Personal Quest attempt is not a Quest stat (`questStats`); the game-over spec's "at least 1 Quest attempted" line is relaxed. Whether PQ attempts should count is for Phase 72.
- `welloePile` guard uses word boundaries so the card helper `welloePileOptions` (picks from the one pile) does not trip it.
- Mosje pick modal always shows (even with one legal Mosje) so a human sees what is being played; choices (Piecies, discards, Energy) are asked only when there is more than the card takes.

## Questions for Gandalf
None.
