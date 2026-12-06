# Phase 71 Plan 21: Registry rows for the starter pet and trick Piecies - Summary

All 18 starter pet and trick Piecies have card-test-library rows from the 2.1 text, the rows of the 9 archived Piecies are gone, and the whole Piecie spec plus `card-chains.spec.js` ran green in the real game (headless, 1920x1080, temp config `pw-71-21.tmp.config.js`, deleted).

## Rows written
- New `tests/ui/cards/piecie-registry-starter-pet-trick.js` (spread in at the end of `piecie-registry-2-0.js`): Bowie & Stormey, Afblijven!, Ctrl+S (`piecie_momentum_boost`), Kladje (`piecie_energy_surge`), Bagga of Greed, Boosterpackkie, Zie je die Dingetjes, TemPiecie, Stookerino, Those Eyelashes Tho..., Jantje Jantje..., Spiegelen (`piecie_eendjes_voeren`), Dubbele Dosis (`piecie_quest_prep`), Gekke Dobbel (`piecie_loaded_dice`), Dikke Plaat, Zwoele Ming Power, In De Groove (`piecie_perfect_rhythm`), Rebouleh (`piecie_redbull`).
- Old 10 Oct rows of these cards removed from `piecie-registry-2-0.js`.
- Cases include: Bowie 10 less vs 20 less (Michelle, Gandoe, Tuk) as a real 25 MP loss; Afblijven 20 less in the opponent's turn (a hit) and nothing on the owner's own turn; Ctrl+S Level 2 at 0 MP stays Level 2 (control without it drops to Level 1); Kladje activated draws 1, discarded by Bagga draws 2; Stookerino with and without Binti; Eyelashes refused without Martin/West, works with Martin and with a West; Zwoele turning 5+2 on a Skilled Quest into a win with a Ming gaining 10 (control: -30 without); Dubbele Dosis/Gekke Dobbel grants and a real roll won by the extra die; Dikke Plaat reroll only with DJ or Alyssa, Fissa Fissa!; In De Groove two draws and a Chris gaining 10 twice; Rebouleh second Healing Hands use paying 1 Energy again.
- `registryPending.js`: `piecie_zwoele_ming_power` removed.

## Rows removed
Archived Piecies (D-35): MP Amplifier, Synergy Field, Mosje Shield, Battle Concert, Perfect Setup, Chain Reaction, Double Trigger, Continuous Assault, MP Hemorrhage. `card-chains.spec.js`: the "MP Amplifier doubles the next gain" chain removed (archived card), a comment remains.

## Verification
- Whole Piecie spec (149 cases) green; `card-chains.spec.js` 5 of 5 green. The first full run hit my 590 s shell timeout, so the tail was re-run in a second batch; the two reds below were fixed and re-run green.
- `npm test`: 239 files, 3332 tests green. `ronald-kip-stacking`: 13 green. `card-coverage`, `piecies-coverage`, `fixme-reasons` green. `node --check src/main.js` clean (no src changes).

## Rows where the game disagreed with the card text
None among my 18 cards. Two older rows of other Piecies were red and fixed from a named rule:
- Boxing Gloves "a Gandoe gets +20": the row used Gandoe, The Cloude Wizard, who now has Strength 1 (2.1 text), so the card's "Strength 2 stars or more" refuses him. Row now uses Gandoe, The Destroyer (Strength 2).
- Chef's Special "with Ronald": the target gains 40, not 30: 15 per Piecie in the hand (2 = 30) plus Ronald, The Master Chef's own +10 on the first food Piecie (D-10).

## Judgement calls
- Larry / Zegeltje (roll 1-2: lose 25) is used as the plain "loss" for the Bowie friend cases, because Michelle and the Gandoes have Resilient and an attack hides the shield size.
- Dikke Plaat still adds its die through `player.questExtraDice` (not a die grant): its row asserts that field.
- In De Groove has only 3 Piecie slots in the test board, so the row shows the two draws and "no draw for itself"; the cap at 2 is covered by the unit test (71-09).
- Rebouleh has no "control" row: without it the ability chip is disabled ("Ability already used this turn"), which the driver cannot assert as a state.

## Known leftovers
None red. `test-results/` (git-ignored) remains.

## Questions
None.

## Self-Check: PASSED
