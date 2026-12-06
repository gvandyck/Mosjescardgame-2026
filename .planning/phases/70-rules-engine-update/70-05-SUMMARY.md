---
phase: 70-rules-engine-update
plan: 05
requirements: [NRULE-07, NRULE-09]
---

# Phase 70 Plan 05: Costs on activation, Target as a step

## What changed
- New `src/engine/costs/`: `costKinds` (registry), `kinds/{mpLoss,energy,energyAny,discardReadyPiecie,discardFromHand}Cost`, `canPayMpCost`, `payMpCost`, `canPayCosts`, `payCosts`, `costStep`, plus extras `withCosts` and `costGateError`.
- MP floor (D-22): an MP cost must leave the paying Mosje above 0. `payMpCost` writes `slot.mp` directly (marked `mp-direct-ok`), takes exactly the amount (no reducer/shield/Resilient/getemt) and adds it to `mpLostThisTurn`.
- `runPiecieEffect`: order is attach step, cost step, card effect. `piecieActivationGate` returns "Cannot pay: ..." when no own Mosje can pay, before Energy.
- Target (D-20): `markTargeted` / `takeTargeted` / `actionTargets` in `src/engine/targets/`. The five resolvers (`resolveOppTargetSlot`, `resolveOwnTargetSlot`, `resolveAnyTarget`, `resolvePiecieOppSlot`, `resolvePiecieOwnSlot`) and Binti's ability mark their Mosje. `detectReactionMoments` adds TARGETED only for a flagged card/ability, on a recorded target of the responder (or, when nothing was recorded, the old "changed" fallback). Attacks never. `withReactionWindow` removes the record.
- `targets: true` on `piecie_eendjes_voeren`, `piecie_varkenspootjes`, `piecie_kleine_taks`, and on `ability_ronald_mastermind_master_plan`, `ability_binti_cutting_words`. Re-scan (case-insensitive "target" in Piecie/Snelle/Mosje texts) found exactly these; no Snelle carries the flag.
- `useMosjeAbility` is a wrapper: flagged abilities run inside `withReactionWindow` (action type `mosjeAbility`, replay case in `resolveReaction`, skipReactions on replay); other abilities take the old path unchanged. The old body is `useMosjeAbilityCore`.

## Phase 71 must set `activationCost`
No real card has it yet (a flag now would charge twice or do nothing):
- `piecie_te_hard_gaan`: `[{ kind: 'mpLoss', amount: 10 }]`; its old effect function still takes the MP itself, so remove that when the flag is set.
- `piecie_ronalds_fles_fireman`: `[{ kind: 'mpLoss', amount: 20 }]` (effect not written yet).
- `piecie_blikje_monsteros`: `[{ kind: 'mpLoss', amount: 15 }]` (effect not written yet).
The effect receives `ctx.costPaidBy` (Mosje slot index).

## Cards that lost the targeted window (unflagged, non-starter or not text-targeting)
Any Piecie or Snelle without the flag no longer opens Jensen!/Blensen!/Counter Strikka windows, even when it changes an opponent Mosje. Cases the tests used: `piecie_affoe`, `piecie_klaar_met_jou`, `piecie_harde_didde` (and every other unflagged Piecie). Eendjes voeren (Spiegelen) still runs its old own-Mosje MP gain, so it marks nothing until Phase 71 rewrites it; with no mark and no change it opens no window in the real game.

## Tests
`npm test`: 205 files, 2746 tests green (base 203 / 2721). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list. New: `tests/engine/costs.test.ts` (14), `tests/engine/target-step.test.ts` (10); both failed before the implementation. Rewritten to the new rule: `tests/engine/reaction-windows.test.ts` (3 tests; flagged Varkenspootjes where Jensen! reacts, new test for the unflagged case) and `tests/abilities/snelle-cancel-copy.test.ts` (4 tests, Varkenspootjes instead of Affoe; Counter Strikka answer given through `counter_strikka_to`). The other five listed test files needed no change.
Playwright (headless, temp config deleted): `tests/ui/snelle-reaction.spec.js` 3 pass, 4 fail (d, b, c, f) all on "Expected 40, Received 35": the attack takes 15 instead of 10, which is the 70-02 attack math (triangle/Resilient), not a reaction issue. Not fixed here. `tests/ui/cards/snelle-chains-2-0.spec.js` NOT run; it holds Jensen! against `piecie_affoe`, `piecie_harde_didde` and `piecie_klaar_met_jou`, all unflagged, so its Jensen! chains will break: needs a card swap to Varkenspootjes (or Phase 72/73 pass).

## Judgement calls
- Extra files: `withCosts.js` (so `runPiecieEffect` stays small, same pattern as `withAttach`), `costGateError.js`, `actionTargets.js`.
- Cost kinds return `true` or a reason string from `canPay`; `payCosts` checks the whole list first and refuses unknown kinds, bad hand/ready choices (T-70-07).
- `discardFromHand` takes `ctx.excludeCardId` for "the card being paid for"; `type` matches the hand entry type, `tag` the Piecie tag.
- `costStep` choice for non-MP kinds comes from `_pendingTargets.cost_choice` (defaults otherwise); Phase 71/Personal Quests can reuse `payCosts` directly.
- Dubbele Temminks second run skips the cost step (price paid once); `costPaidBy` is not carried into that second run.
- Master Plan flagged: its inner free activation already opens its own window, so the outer wrapper keeps that one rather than overwriting it (guard only for `mosjeAbility`).
- A paused Piecie keeps the Target record across the pause (needed by the resume); it is removed when the action finishes.
- `runMosjeAbilityFlow.js` was NOT changed: it already settles `pendingReaction` through the `settle` callback `main.js` passes.
- Varkenspootjes can hit own Mosjes, so Counter Strikka's retarget in the rewritten test names the answer explicitly.

## Questions for Gandalf
None.
