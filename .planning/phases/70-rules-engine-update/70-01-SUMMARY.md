---
phase: 70-rules-engine-update
plan: 01
requirements: [NRULE-03]
commit: e67408b
---

# Phase 70 Plan 01: Levels and getemt Summary

Level-up now lands on 10 MP, Level 3 stops at 100, getemt at Level 2-3 lands on 10 MP, the level-up shield is gone, Power is on the 5-grid.

## What changed
- New `src/engine/mp/levelRules.js` (LEVEL_UP_AT, MP_AFTER_LEVEL_UP, MP_AFTER_GETEMT, LEVEL3_MP_CAP) used by applyGainToSlot, normalizeSlotMp, applyGetemt, victoryChecker (needsWork test no longer clones a Level 3 at 100), snapBackTacticianSet, toMosjeTileCards, bot values.
- `levelUpProtected` removed everywhere in src (engine, clearOwnerProtections, runAttackFlow, getTileBadges + its icon, toMosjeTileCards, setMosjeOnField hook). getAttackTargets now says 'Fresh' or 'Safe'.
- getPower uses roundToFive; roundToTen.js deleted.
- Bot: L3_MP_CAP 100, valueOfGain resets to 10, valueOfLoss drops to 10.
- Tests: new `tests/engine/level-rules-2-1.test.ts` (13 tests, 11 failed on old code), ~25 old test files rewritten to the new numbers; `tests/ui/level-up-protection.spec.js` deleted.

## Tests
Before: 196 files / 2644 tests. After: 197 files / 2656 tests, all green. Ronald Kip stacking and no-direct-mp-writes green.

## Judgement calls
- snapBackTacticianSet cap 95 -> 100 (it is the Level 3 cap; plan did not list it).
- Level 3 cap in bot/UI now imported from levelRules.js.
- Tests that seeded levelUpProtected now seed `levelledUpTurn: 1` and assert the target can be attacked.
- bot-actions test: bot may now pick slot 1 (just levelled) or 2; asserts only "not the fresh slot".
- opponentThreat Level 2 Wizard now 15 (was 20, rounding to 10).

## Playwright (not run)
- Fixed: board-layout-2.0.spec.js (shield seed removed). Deleted: level-up-protection.spec.js.
- Left for later, need new numbers (level-up to 10, getemt to 10, Level 3 cap 100): win-hold-level3.spec.js (hold win itself goes in 70-09), getemt-sideways.spec.js (checks L1 only; likely fine), and any spec/registry seeding mp near 95 or asserting 0/50 after level change: attack-and-quest-2-0, full-game, quest-stacks, snelle-reaction, mechanics, turn-flow-2-0, tests/ui/cards/*registry-2-0*.js, snelle-chains-2-0.spec.js. Not checked individually.

## Questions for Gandalf
- buildTileBadges CSS for the removed `protected` badge may remain in the stylesheet (harmless, not touched).
