---
phase: 70-rules-engine-update
plan: 07
requirements: [NRULE-08, NRULE-12]
commit: 974ffe0
---

# Phase 70 Plan 07: Durations with Upkeep, keyword hooks

## What changed
- New `src/engine/durations/`: `durationKinds` (instant + 5 stored), `addTimedEffect`, `expireTimedEffects` (the one place effects end), `getTimedTotal`, `dropTiedEffects`, `runUpkeep`, `resumeUpkeep`, `discardUpkeepCard`. State: `state.timedEffects` (+ `timedEffectSeq`).
- Wiring: `getPower` adds the timed total; `startTurn` expires at `turnStart`, `endTurn` at `turnEnd`; `runUpkeep` is the last step of `finishStartTurn`; `resolvePendingChoice` branch `hook: 'upkeep'`; `attachToMosje` (replace), `dropAttachments(player, slot, state)` (new optional 3rd arg; passed from `victoryChecker` and `returnMosjeToHand`), `destroyActivePlace` and `setActivePlace` (replaced Place) drop tied effects. Header note added to `expireThisTurnEffects.js`. Old boost fields untouched.
- New `src/engine/keywords/`: `keywordHooks` (empty registry: entrance, discarded, levelDown, combo), `runKeywordHook`, `isCombo`. Fire points: `playMosje` + `summonFromWelloe` (Entrance), `discardFromHand` (Discarded, ctx `{playerId, ownerId, byPlayerId}`), `applyMpLossToSlot` on `'dropped'` (Level Down), `runPiecieEffect` (ctx.combo, combo hook once when the effect is fully done).
- Needs as data: new `src/engine/needs/dataNeedsReason.js`, used by `piecieActivationGate` and `snelleConditionMet` (after the per-card rules).
- Tests (all failed first, missing modules): `durations.test.ts` (10), `upkeep.test.ts` (8), `keyword-hooks.test.ts` (16).

## Tests
`npm test`: 211 files, 2825 tests green (base 208 / 2791). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list. No browser run.

## Hand-discard sites
- `discardChoice.js`: switched to `discardFromHand` (fires Discarded).
- Still write the pile themselves, not switched (not touched; one-line each, for Phase 71 to decide): `bintiCuttingWords.js`, `martinDriverPitStop.js`, `aznClessRiskReward.js`, `questExtras.js`, `questCosts.js`, `discardFromHandCost.js`. I did not inspect which are plain discards vs. do something else with the card; switch the plain ones when a Phase 71 card has a Discarded hook that they could trigger. Also `dingetjeAsKatje`, `dingetjeForTrait`, `continueDubbeleDing`, `utilityPlacePiecies` (from 70-06 list).

## For Phase 71
- Needs as data (`needs` list on the def): the 10 Piecies and 4 Snelle whose text has "Needs:". Kinds available: see `src/engine/needs/kinds/`. A card-level Need that is slot-bound uses the owner's first Mosje.
- Combo: Piecies whose text says Combo; register in `KEYWORD_HOOKS.combo[cardId]`; effect also sees `ctx.combo`.
- Discarded / Entrance / Level Down: register per card id. No starter card has `upkeep: true` yet.

## Judgement calls
- Hooks are run through `runKeywordHook`, which always returns the caller's own state object and copies a hook's returned state into it (so in-place callers like `applyMpLossToSlot` and `summonFromWelloe` keep working). On a throw the contents are restored from a snapshot; the snapshot is only taken when a hook is registered.
- "This turn" ends after the turn of the player who was active when it was added. "Until the end of your next turn" added on the owner's own turn skips that turn (`skipEnds`). "During your opponent's next turn" waits for the next turn start of a non-owner.
- An effect on a Mosje matches slot index + cardId; a Mosje with the same cardId re-summoned into the same slot would match again (no per-slot unique id exists). Left as is, noted.
- Upkeep card lookup uses `PIECIES` (attachments and staying Piecies). Tests set `upkeep` on existing defs temporarily, same for `needs`. A card is only asked once per turn (`upkeepPaidTurn`). Paying that fails inside the resume discards the card.
- Combo hook does not fire for a copy (Gevalletje Klakkeloos); `ctx.combo` is false there too. It fires once after both runs of a Dubbele Temminks.
- Tests use `mosje_alyssa_bulldozer`: `MOSJES[0]` (Gandoe Wizard) has a random Chaos Roll at turn start and made a test flaky once.

## Questions for Gandalf
None.
