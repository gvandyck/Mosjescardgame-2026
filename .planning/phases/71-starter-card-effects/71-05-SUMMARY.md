# Phase 71 Plan 05: MP prices on activation, Snoeiertje Combo, Spiegelen, Kleine Taks, Jantje Jantje - Summary

Te Hard Gaan (10), Ronald's Fles Fireman (20, free for a Ronald) and Blikje Monsteros (15) pay their MP price through `activationCost` before the effect; Snoeiertje is +10 Power (+20 as Combo) with no MP loss; Spiegelen copies the target's Power for the turn; Jantje Jantje gives no Power. Kleine Taks was already right.

## Changes
- `piecies.js`: `activationCost` on the three cards. `mpLossCost.js`: `freeFor` (friend names) means that friend can always pay and pays nothing.
- `cardSteps.js` / `stepPiecies.js`: Te Hard Gaan and Fles Fireman = Power 20 this turn on the Mosje that paid; Snoeiertje = Power 10, `comboAmount` 20. Old bodies (and the end-of-turn loss) gone from `attackPiecies.js`.
- `starter/blikjeMonsteros.js` (`effect_blikje_monsteros`: +2 Energy, draw 1 if the paying Mosje is a Youri) and `starter/spiegelen.js` (`effect_eendjes_voeren`: own Mosje's Power this turn = target's Power, difference added as a this-turn boost, may be negative); both re-exported from `starter/index.js`. Old Nature's Gift body removed from `mpPiecies.js`.
- `attackRevealPiecies.js`: no +20 Power on a hit. `piecieTargets.js`: three cost cards `[]`, Spiegelen opp then own. `givesMpPiecies.js`: Spiegelen out. `pendingStarterEffects.js`: Fles Fireman and Blikje out. `ownTargetEffects.js`: `effect_te_hard_gaan` out (the Mosje now comes from the cost step).

## Tests
`npm test`: 224 files, 2995 tests green (was 223 / 2978). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed src file. New `starter-attack-cost-piecies` (18 tests): 14 failed first on the old code; the 4 passing at once were the Kleine Taks (2, as the audit said), and 2 Jantje/Fles-forged-answer cases that already held.

Old tests rewritten: `piecies-ed-attack-protect` (Te Hard Gaan: pays 10 at once, no end-of-turn loss; the Afblijven and left-play loss cases removed), `piecies-attack-dice-draw-rest` (Snoeiertje, Jantje no Power), `piecies-ed-mp-substance-gear` (Nature's Gift case removed), `phase48-pf-piecie-verification` (Snoeiertje no loss), `no-active-mosje` (step cards with an `activationCost` get their Mosje from the cost step; also scans `piecie/starter/`; bot own-target case uses Snoeiertje), `ability-text-reconciliation`, `mosjes-deck3-chain`, `free-activation-chain` (these used Te Hard Gaan as "a 2-Energy Piecie with no MP effect"; now Momentum Diefje, also cost 2 with an own pick), `bot-legality` (see below).

## Judgement calls
- Blikje Monsteros: "gain 2 Energy this turn" is a plain `gainEnergy` capped at 6; unspent Energy carries over like any Energy (for the index's list of calls).
- Spiegelen with no legal opponent Mosje: nothing happens (the own Mosje is not asked, no Energy refund beyond the normal activation).
- Replacement Piecie in the old chain tests is Momentum Diefje (not a plan-listed choice).
- `bot-legality`: seed 0xB07C drifted into a game where p2's turn opens with a Coert Tech draw-step pause, so the first action's `before` state still shows the owner's fresh flag (it clears when the pause is answered). The attacker-not-fresh check now skips a `before` with `pendingDrawStep`. Harness artefact, not an engine bug; seed kept.
- `tests/ui/simulation/sim-deck-matrix-results.md` was already dirty; not staged.

## Not done / for later
- `tests/ui/cards/` registry rows for these seven cards and the card-face texts are for 71-20/21.
- Bot answers the `cost_mosje` pause with the first Mosje that can pay (existing `settleMosjePauses`); picking the best payer is Phase 73.

## Questions
None.

## Self-Check: PASSED
