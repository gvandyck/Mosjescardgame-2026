# Phase 71 Plan 11: Physical Mosjes - Summary

Alyssa, The Bulldozer fires at 20 MP with a timed +10 Power, Chris, The BigStepper rolls on free activations too (cap 2, with a "no" option), and Michelle, Iron Tuk loses 10 (15 from Level 2) less from every attack before Resilient.

## Changes
- `unstoppableTrigger.js`: threshold 20; the Power is `addTimedEffect` (kind power, 10, `untilEndOfYourNextTurn`, owner = Alyssa's owner). The attack is on the opponent's turn, so it ends with her owner's next turn (tested). `powerBoostUntilOwnerTurnEnd` removed from `getPower.js` and `expireThisTurnEffects.js`.
- New `src/engine/attack/ironTukReducer.js`, registered in `ATTACK_TRIGGERS.modifyAmount` after `flowTaksedReducer`; floor 0, so a whole attack can be taken away (Resilient only acts on an amount above 0). `michelleToughGamble.js` deleted (`git rm`), removed from `MOSJE_TRIGGERS.questWinAmount`; stub comment in `mosjeAbilities.js` and `abilityTiming.js` updated.
- `ddrChrisComboChain.js`: early return on `ctx.free` removed. The counter is raised when the free activation starts (not after), so the nested roll of the free Piecie sees the cap; reverted if the activation fails. The pause gets a last option `{ label: 'No free Piecie', slotIndex: -1 }`. Jisca and Cless untouched.
- Tests: new `tests/abilities/starter-physical-mosjes.test.ts` (23 tests; 15 failed on the old code, the rest were already right).

## Tests
`npm test`: 231 files, 3129 tests green (was 230 / 3107). `ronald-kip-stacking` green. `node --check` clean on every changed src file.

## Old tests rewritten
`mosjes-deck1` (Tough Gamble block now: Quest win is plain), `mosjes-deck3-chain` (Chris chain test and the "free triggers none" test), `free-activation-chain` (Chris rolls on free; Jisca+DDR, Jisca+Cless, direct free), `thematic-piecies` and `energy-charging` (answer Chris's pause), `attack-triggers` (Unstoppable at 20 via timed effect), `durations` (old boost field line), `gandoe-michelle-synergy` and `places-turn-quest` (no doubling).

## Judgement calls
- Chris's pause is now always shown when a Piecie is ready (it used to auto-pick with one option), because "no" is always an option (index call 16). The bot and tests answer options[0], which is an activation.
- Alyssa counts only attack losses (final MP actually lost, after Resilient), as before.
- `previewAttack` does not show Michelle's reduction (Phase 72 decides).

## Left for later plans
Playwright rows `tests/ui/cards/mosje-registry-2-0.js` (Tough Gamble rows, Bulldozer 30-MP row) and `tests/ui/cinema/bulldozer-comeback.spec.js` (reads `powerBoostUntilOwnerTurnEnd`) still pin the old text; they are rewritten in 71-22. Not run here.

## Questions
None.

## Self-Check: PASSED
