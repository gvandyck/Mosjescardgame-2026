---
phase: 71-starter-card-effects
plan: 14
requirements: [SEFX-01, SEFX-04]
commit: 1941a18
---

# Phase 71 Plan 14: Binti, The Sharp Tongue and Ronald, Dr. Phill-osoof Summary

Binti hits for 20 MP from Level 2 (10 on the turn after a 20 hit, per slot) and her discard fires Discarded; Ronald, Dr. Phill-osoof now marks an opponent Mosje with a bound -1 die grant (1 Energy, Target).

## Changes
- `bintiCuttingWords.js`: Piecie goes through `discardFromHand` (Kladje draws 2); amount 20 when level >= 2 and `bintiBigHitLastTurn` is not true, then sets `bintiBigHitThisTurn`.
- `turnManager.js` `startTurn`: `bintiBigHitLastTurn = bintiBigHitThisTurn`, then reset.
- `ronaldPhilosoofMark.js` new; `ronaldMastermindMasterPlan.js` deleted (`git rm`). Rule input is now one `oppMosje` (`opp_slot_index`), cost 1, `targets: true` kept.
- Binti's old Coert synergy off: `synergyEffect: null`, line removed from `gainFromPiecie.js` (CC for the index).
- Tests: new `starter-creative-mosjes-a.test.ts` (19, seen failing first: 13 red). 3163 tests / 232 files green; ronald-kip-stacking 13 green.

## Old tests rewritten or removed
- `mosjes-rest-b.test.ts`: Master Plan describe removed (replaced by new file).
- `food-double-synergy.test.ts`, `synergy-2-0.test.ts`, `piecies-ed-mp-substance-gear.test.ts`: Binti +10 food expectations now printed values; Synergy Chamber / getActiveSynergies cases moved to the Historian / Senor West pairs.
- `ability-energy-costs.test.ts`: Ronald dropped from `PHASE_71_TEXT_AHEAD`.
- `tests/ui/cards/mosje-registry-2-0-rest.js`: Ronald row rewritten (not run in a browser).

## Judgement calls
- Target default for Ronald also skips Blensen!-shielded Mosjes (as FPS Coert does); the mark grant lives on the opponent's player (the roller).
- Binti's old `isShielded` gap left as it was (not in the plan).
- `withReactionWindow.js` Master Plan special case left in place (harmless).
- `discardCard` input kind kept in `defaultAbilityInputs.js` (TemPiecie and the UI still use it).
- Per-slot Binti limit test checks the flags per slot only (no second Binti hit).

## Deviations
None beyond the above. No stubs. Left red: nothing.
