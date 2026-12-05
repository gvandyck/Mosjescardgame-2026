---
phase: 72-screens-for-the-new-design
plan: 16
requirements: [NUI-04]
---

# Phase 72 Plan 16: Dead turn-loop and loss-pipeline code removed

No screen changed, so no screenshot.

## DEAD (deleted with `git rm`; grep of src, tests, scripts found no caller besides the call sites removed)
- `src/engine/mosje/armSetAside.js`, `returnSetAside.js`: only caller was `turnManager.js` (import + start-of-turn + end-of-turn call, all removed). Nothing in src writes `player.setAside` any more (Ronald, The Master Chef is passive in 2.1).
- `src/engine/mp/lossSteps/emergencyHealingsStep.js`: read `takeReactionMod(..., 'gainFirst', ...)`; grep `gainFirst` shows nothing in src or tests pushes that mod (Emergency Healings is Oh nee toch niet now, a Quest-dice card). Dead. Removed from `lossSteps.js`.
- `src/engine/mosje/fpsWestRevealHand.js`: no caller in src, tests, scripts (no `questLogic` branch either; the 2.1 FPS West is `fpsWestBottomChoice` / `fpsWestLookAndBottom`).

## KEPT
- `LOSS_STEPS.beforeLoss` stays as an empty list: `src/engine/mp/applyMpLossToSlot.js` still loops over it and `loss-pipeline-order.test.ts` pins the group. Order of base / reducers / caps / defence unchanged.

## Michelle route (CC-16): rename
`grep -rn ability_michelle_tough_gamble src tests scripts` found only the stub, the rule and the data row. Renamed to `ability_michelle_iron_tuk` in `data/mosjes.js` and `rules/mosjeAbilityRules.js` (rule stays `trig()`, so `getAbilityChip` returns null), stub function removed. `useMosjeAbility` returns "works on its own" for a non-activated rule before looking up the function, so no function is needed.

## Other edits
- `main.js`: `botUseAbility` hook comment reworded (no Strategic Insight).
- `voidBlocksGain.js`: comment no longer names the removed step.
- `ironTukReducer.js`: header names the ability id; `tests/helpers/starterHandlers.js` now points `mosje_michelle` at `src/engine/attack/ironTukReducer.js` (the real handler; the starter-coverage guard needs the ability id in the named file, and the old stub was that file's only hit).
- `tests/engine/loss-pipeline-order.test.ts`: the one expectation that must change: `beforeLoss` is `[]` (was length 1).
- New `tests/meta/dead-code-2-1.test.ts` (seen red before the changes, 7 of 8 failing).

## Left alone, listed
- `tests/ui/hidden-info.spec.js` test c still drives Ronald's old Strategic Insight (`botUseAbility('mosje_ronald_chef')`, expects `setAside`); Ronald is passive now so it is stale. Not in this plan's files; see results below.

## Results
- `npm test`: 261 files / 3528 tests green. ronald-kip-stacking 13/13. `node --check` clean on every changed src file and the CLAUDE.md UI list.
- Playwright headless 1920x1080 (turn-flow-2-0, smoke, attack-action, win-personal-quest, snelle-reaction, cards/mosje-cards-2-0 incl. the Michelle rows, hidden-info): 91 passed, 2 failed. Both failures are in `hidden-info.spec.js` and stale since Phase 71, not caused by this plan: test c drives Ronald's removed Strategic Insight ("This ability works on its own"); test b expects the old Stookerino 'Harde Didde' option modal (Stookerino is `abilities/piecie/starter/stookerino.js` in 2.1). Left for a later plan (72-17 territory).
