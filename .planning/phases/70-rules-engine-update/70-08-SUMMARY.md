---
phase: 70-rules-engine-update
plan: 08
requirements: [NRULE-01, NRULE-02, NRULE-10]
commit: 20f2512
---

# Phase 70 Plan 08: Personal Quest attempt

## What changed
- New `src/engine/personalQuests/`: `getPersonalQuestDef`, `pqRollTrait`, `isPersonalQuestWin`, `getPersonalQuestDice`, `canAttemptPersonalQuest`, `rollPersonalQuestAttempt`, `resolvePersonalQuestAttempt`, `failPersonalQuest`.
- `startTurn` writes `slot.levelAtTurnStart = slot.level` for the active player's Mosjes. A Mosje without the field (summoned mid-turn) is refused.
- `quests/isPendingRollWin(pending, dice)` is used by `useRerollGrant`, `djLuckyBeats`, `snelleDiceEffects` and `pickDjRerollDie`. `resolveQuestAttempt` hands a `kind: 'personal'` roll to `resolvePersonalQuestAttempt`. `resolveReaction` replay has the case `personalQuest`.
- `pickCounterSnelle` and `pickDjRerollDie` no longer need a Quest def for a Personal Quest roll.

## Shapes for 70-09
- Call: `rollPersonalQuestAttempt(state, playerId, { cardId, slotIndex, choice, rng, skipReactions, skipBeforeRoll })` returns `{ ok, state, pending }`, or `{ ok, state, reactionPending: true }` when a window opened, or `{ ok: false, state, error }`. `choice` is passed to Needs and Pay: `readyPiecies`, `handCardIds`, `energy` (High Roller).
- Held roll (`state.pendingQuestRoll` and `pending`): `{ kind: 'personal', playerId, slotIndex, cardId, questId (= cardId), dice, diceCount, win, need, needPicks, energyPaid }`. `needPicks` are `getReadyPiecies` entries.
- `resolvePersonalQuestAttempt(state, pending)` (pending may be null when the roll is held in the state) returns `{ ok, state, win }`.
- `state.winningQuest` = `{ cardId, playerId, mosjeCardId, mosjeName, slotIndex, dice }`, plus `status: 'FINISHED'`, `winnerId`, `winReason: 'PERSONAL_QUEST'`.
- Held action type for windows: `personalQuest` (before roll), `continueQuest` (after roll, same as Quests).

## Tests
`npm test`: 213 files, 2871 tests green (base 211 / 2825). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list. New: `personal-quest-roll.test.ts` (27), `personal-quest-attempt.test.ts` (19). The roll test file failed first (missing module); the attempt test file failed first (missing module). No browser run.

## Judgement calls
- `canAttemptPersonalQuest` was in the V4 banned-literal list of `v4-leftovers-removed.test.ts`; I removed that one entry (with a comment) because the plan names the function again.
- The hold-Level-3 win is untouched (70-09 removes it).
- Needs picks come from the state before the card leaves the hand and before Pay; at fail time each pick is re-checked against the slot or attachment (same cardId at the same place), so a Piecie that Pay already discarded is skipped, not discarded twice.
- `energyPaid` counts `energy` kinds plus `choice.energy` for `energyAny`.
- A Personal Quest roll gets the same Dubbele Dosis `forRoll` marking and the Skiffa grant as a Quest roll; `resolvePersonalQuestAttempt` clears the `forRoll` grants.
- A won roll does not call `checkVictory`; status is set directly. A fail calls `checkVictory`.
- `failPersonalQuest` writes the pile as `player.graveyard` (the one pile since 70-03).
- `chooseReaction` (bot, before-roll Sleutelpuntje test) and `promptReaction` needed no change: with no `stackId` the first returns null (pass) and the second never looks up a Quest def. The bot does not use Sleutelpuntje on a Personal Quest roll until 70-09 / Phase 73.
- Bot driver (`botDriver.js`) and `runQuestFlow.js` still read held rolls as Quest rolls; 70-09 wires them.

## Questions for Gandalf
None.
