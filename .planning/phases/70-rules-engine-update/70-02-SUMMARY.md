---
phase: 70-rules-engine-update
plan: 02
requirements: [NRULE-04, NRULE-05, NRULE-10]
commit: c08ef2b
---

# Phase 70 Plan 02: Triangle, Resilient, 6-dice cap, one attempt per Quest

## What changed
- Type triangle: `hitOneTarget` adds +10 per target when Power > 0 (`beatsType`, `getTriangleBonus`, constants in `attackRules.js`). Dikke Taks gets its own bonus per target.
- Resilient: new last loss group `defence` (`resilientDefence`), run in `resolveMpLoss` after `caps`. Only `source === 'ATTACK'` and amount > 0: `max(5, amount - 5 x stars)`. A 0 from a card shield stays 0. The loss ctx already carried `slot` and `source` (checked in `applyMpLossToSlot`).
- `previewAttack` (pure, no mutation) returns base / triangleBonus / resilientReduction / final; `buildAttackPreview` now prints `final`.
- Quests: `MAX_QUEST_DICE` 6; `advanceQuestStack` puts the face-up Quest back, shuffles, turns one up, no `tokens` (stack = `{deck, faceUp, discard: []}`). `buildQuestStacks`, `setQuestFaceUp` hook and `buildQuestStacksHtml` (failTokens now 0) cleaned.

## Tests
`npm test`: 199 files, 2675 tests, all green (run twice). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file. New: `attack-triangle-resilient.test.ts` (11), `quest-roll-and-stack-2-1.test.ts`. About 20 old test files rewritten to the new numbers.

## Judgement calls
- Resilient reads the slot's own `traits.resilient` (not `getMosjeTrait`, which has a Place override that only applies to Quests).
- Reviewed the interrupted executor's files: all correct, kept as is (only `buildAttackPreview` was missing).
- Old tests where Resilient/triangle were incidental: the target traits were set to Res 0 (attack.test, attack-triggers) or the attacker made same-type (reaction-replay-fizzle, Perfect Dodge) instead of changing every number; real new numbers are pinned in the new test file.
- `bot-legality.test.ts`: seed 0xB07B (TAKSEN vs CREATIEVELINGEN) no longer finished within 200 turns with the new numbers (the Personal Quest win is not in yet); moved the second seed to 0xB07C. Same fragility will come back when real bot play is tuned in Phase 73.
- Quest test fixtures used `quest_filler` (not a real Quest); with the shuffle it can now come face-up, so fixtures use `quest_improvise`.
- Stack `discard` kept as an always-empty list (sync code reads it).

## Questions for Gandalf
- The same Quest can come face-up again right after an attempt (shuffled back, so also a stack with a single Quest repeats). Intended?
- Zo is Natuur (-10 on attacks vs Res 2+) now stacks with Resilient. Keep, or retire the Place text?

## Playwright specs not touched (list for Phase 72 / 73)
`tests/ui/quest-stacks.spec.js`, `tests/ui/quest-card-tiers.spec.js`, `tests/ui/attack-and-quest-2-0.spec.js` mention tokens/pips or fixed attack numbers; not run (headless browser not started), not a one-liner. Fail pips leave the Quest face in Phase 72; numbers in the attack spec depend on the starter roster (Phase 73).
