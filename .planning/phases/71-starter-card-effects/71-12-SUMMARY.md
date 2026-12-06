# Phase 71 Plan 12: Digital Mosjes A - Summary

Gandoe, The Cloude Wizard takes 1 of the top 3 for 1 Energy (Chaos Roll gone), Youri draws only from Level 2 and his old Chris line is off, Coert's draw step is pinned by a starter test.

## Changes
- New `gandoeWizardTopThree.js` (ability function, fires private hook `wizardPick`) and `gandoeWizardPick.js` (`MOSJE_TRIGGERS.wizardPick`: options = top 3 by position `{label, index}`, pick to hand, the other two to the bottom in order; 1 card auto-picks through runTriggerJobs; empty deck refused). `gandoeWizardChaosRoll.js` deleted (`git rm`) and removed from `startOfTurn`.
- Rule entry `ability_gandoe_wizard_chaos_roll` is now activated (once per turn), cost 1, bot timing `early`.
- `youriSpeedActivate.js`: draw 1 only when the slot level is 2 or 3.
- Old Chris line off: `synergyEffect: null` on `mosje_youri`, `chrisYouriSynergy` and the unused `isHolderTextActive` import removed from `turnManager.js`. `tests/abilities/youri-chris-synergy.test.ts` deleted.
- New `tests/abilities/starter-digital-mosjes-a.test.ts` (25 tests; 13 failed on the old code).

## Tests
`npm test`: 231 files, 3147 tests green. `ronald-kip-stacking` green. `node --check` clean on every changed src file.

## Old tests rewritten
`mosjes-deck1` (Chaos Roll block -> "nothing at start of turn"), `mosjes-rest-b` (Youri Level 1 draws nothing), `synergy-2-0` (Youri row removed from the five pairs, Chamber test uses Martin Historian, Youri+DDR now waits), `bot-hand-cards` (inert Digital Mosje is Martin, The Historian instead of the Wizard; Wizard dropped from the "no button" list), `bot-personal-quest` (local `mkSlot` uses Jeffrey: the shared helper's default Mosje is the Wizard, who now has a button and a duplicate id made the bot press the first slot twice).

## Judgement calls
- The plan suggested Coert, KasteLuck as replacement; he is Physical and Coert Tech changes Place fit, so Martin, The Historian (Digital, draw-step only) was used.
- Option `choiceKind: 'handCard'` as planned; the pick is validated by `resolvePendingChoice` (listed options only).
- Known limit, not touched: `useMosjeAbility` finds a Mosje by card id, so two copies of one Mosje on the field always press the first one.
- Ability id and name "Chaos Roll" stay in data (Phase 72). Youri's `synergyWith`/`synergyLabel` fields left (only the live effect text was nulled); Chris's `synergyWith` still lists Youri.

## Left for later plans
Playwright rows in `tests/ui/cards/` that pin Chaos Roll or Youri's draw/synergy (not run here; 71-22).

## Questions
None.

## Self-Check: PASSED
