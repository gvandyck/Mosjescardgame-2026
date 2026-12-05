---
phase: 70-rules-engine-update
plan: 06
requirements: [NRULE-02]
---

# Phase 70 Plan 06: Needs / Pay data, generic Needs checker, Personal Quests safe from the opponent

## What changed
- `src/data/personalQuests.js`: `needs` and `pay` arrays on all 12 cards (empty when the card has no such line), exactly as in the plan; header comment lists the kinds and their fields. Every printed `needsText` / `payText` fitted the kinds, nothing to flag.
- New `src/engine/needs/`: `needKinds` (registry), `kinds/{placeInPlay,readyPiecie,mosjeMinMP,mosjeLostMPSinceLastTurnStart,mosjesOnField,handSizeOther,opponentHandMax}`, `checkNeeds(ctx, needs)` -> `{ ok, picks }` or `{ ok:false, reason }`. Pure. `readyPiecie` uses `getReadyPiecies` (attached gear counts). Field names: `placeId`, `amount`, `count`, `tag`, `name`.
- Lost-MP tracker: slot fields `mpLostWindowNow` (since this turn started) and `mpLostWindowPrev` (the window before). Set in `applyMpLossToSlot` and `payMpCost`; `startTurn` moves Now to Prev and clears Now for the active player's Mosjes. No defaults added to `createMosjeSlot`.
- New `src/engine/hand/`: `isOpponentProof`, `opponentPickableHand`, `discardFromHand(state, playerId, handIndex, { byPlayerId })`.
- D-06 applied at the four opponent-hand sites: Jantje Jantje (`attackRevealPiecies`), Stookerino (`utilityDrawPiecies`), Binti Cutting Words (`bintiDiscardChoice`), Ronald Chef Strategic Insight.

## Hand sites changed / left
Changed: the four above. Left (own hand): `discardChoice`, `bintiCuttingWords`, `martinDriverPitStop`, `aznClessRiskReward`, `questExtras`, `questCosts`, `mosjeAbilities.js` line ~249 (Binti Creator Quick Sketch, the user's own hand), `dingetjeAsKatje`, `dingetjeForTrait`, `continueDubbeleDing`, `utilityPlacePiecies`, turnManager play/discard paths. Reveal-only effects unchanged.

## Tests
`npm test`: 208 files, 2791 tests green (base 205 / 2746). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list. New: `tests/data/personal-quests-needs-pay.test.ts`, `tests/engine/needs-checker.test.ts`, `tests/engine/personal-quest-protected.test.ts`; all failed first (missing modules). `ronald-chef-lock` and `mosjes-rest-b` needed no change. No browser run.

## Judgement calls
- Ronald Chef: setting a card aside counts as taking it from the hand, so a Personal Quest is skipped. Picking a Personal Quest index is refused (throws, like any bad pick). With only Personal Quests in hand the ability is refused like an empty hand (success false, no Energy charged) rather than charging Energy for nothing.
- Jantje Jantje: naming a Personal Quest is a miss (the usual MP cost for a miss still applies); the hand is still revealed (look only).
- Stookerino / Binti with only a Personal Quest in hand: no pause, nothing discarded, rest of the effect does nothing more (Stookerino's gain depends on the discarded card).
- Binti's second half is Binti's owner's effect on the opponent: `byPlayerId` is `ctx.playerId`, so `discardFromHand` also refuses a forged answer naming the Personal Quest (T-70-09, second layer after the option list).
- `discardFromHand` default `byPlayerId` is the owner when omitted.
- `readyPiecie` with `ctx.choice.readyPiecies` that do not qualify (or wrong count) is refused, not silently replaced by the default.
- "Ronald Kip ready" uses `name: 'piecie_ronald_kip'`; `mosjesOnField` and `handSizeOther` are "at least"; `opponentHandMax` is "at most".
- The "random ones 20 times" check from the plan was not needed: none of the four effects picks at random (all are chosen or named).
- Existing hold-Level-3 win still fires in `startTurn` (70-07 or later removes it); tracker tests use Level 2 and Ronald Chef so no turn-start ability changes MP.

## Questions for Gandalf
None.
