# Phase 71 Plan 20: Registry rows for the starter food, gear, attack and substance Piecies - Summary

All 24 starter food, gear, attack and substance Piecies have card-test-library rows written from the 2.1 card text; 61 cases pass in the real game (headless, 1920x1080). Commit 4ecffe9.

## Rows written
- `tests/ui/cards/piecie-registry-starter-food-gear.js` (new): Hawaii Pizza, Kannetje Melk, Late Night Doner, Protein Shake, Ronald Kip, Varkenspootjes, Controller, Dancepad, Dumbbells, Hawaiishirt, Headset, Keyboard, Koksmes, MagicPrompt, Mouse, Rugbybal, Schetsboek.
- `tests/ui/cards/piecie-registry-starter-attack-substance.js` (new): Kleine Taks, Snoeiertje, Super Saiyan Mos, Te Hard Gaan, Blikje Monsteros, Larry / Zegeltje, Ronald's Fles Fireman.
- `piecie-registry-2-0.js`: the 14 old rows of these cards (10 Oct numbers) removed, the two new arrays spread in at the end. Rows use `deck: 'starter'` (the example-before-rest order guard still passes).
- Branches covered: friend checks both ways (Pizza/Coert, Ronald Kip/Ronald, Koksmes on Ronald vs other, Rugbybal on Alyssa vs other, Dancepad/Chris, Blikje/Youri, Fles Fireman/Ronald, MagicPrompt/Gandoe, Headset/FPS), Needs refused with nothing paid (Protein Shake, Controller, Headset, Keyboard, Mouse, Schetsboek), Late Night Doner duration (still there after the opponent turn, gone after own next turn end), Kleine Taks two ticks and leaving its slot, Snoeiertje alone and as 2nd Piecie, Te Hard Gaan and Blikje refused when no Mosje can pay, Larry bands 2/3/4/5, Dumbbells +1 die on a Str Quest (6-1-6 won with it, lost without) and none on a non-Str Quest, Hawaiishirt discount.

## Driver / hook additions
- `mosjeCardTrigger.js`: new trigger kind `setEnergy` (refill the pool mid-case, for a later turn of the same case). No `src/main.js` hook was needed (state paths already read attachments and die grants), so `src/main.js` is unchanged.
- `registryPending.js`: ten ids removed (Hawaii Pizza, Dancepad, Hawaiishirt, Headset, Koksmes, MagicPrompt, Rugbybal, Schetsboek, Blikje Monsteros, Ronald's Fles Fireman).

## Verification
- Playwright, my 24 cards in one go: 61 passed, 0 failed (4.5 min, temp config, deleted).
- A wider run of the Piecie spec (74 cases, includes other plans' rows): 1 failed, `piecie_boxing_gloves` "a Gandoe gets +20 instead" (old row, not in this plan).
- `npm test`: 239 files, 3332 tests green. `ronald-kip-stacking`: 13 green. `node --check src/main.js` and the changed trigger helper clean. `card-coverage`, `piecies-coverage`, `fixme-reasons` green.

## Rows where the game disagreed with the card text
None. Rows that first failed were my own wrong boards, fixed:
- Controller / Dancepad die: the die is a per-Mosje `questDiceGrants` entry, not `questExtraDice`.
- Ronald Kip with Ronald, The Master Chef gives 50, not 40: his own passive (+10 on the first food Piecie) is correct per D-10; the "draw 1" case now uses Ronald, Dr. Phill-osoof and a separate Chef case asserts 50.

## Judgement calls
- Hawaiishirt: the shirt's own activation is the turn's first Piecie (71-07 call), so a 2nd Piecie in the same turn pays in full; the discount is tested on the next turn against a no-shirt control (energy 2 vs 1).
- Old rows of other plans that use these cards as helpers (Chain Reaction / MP Amplifier use Late Night Doner and Ronald Kip) were left alone.

## Known leftovers
- Boxing Gloves row red (not starter, other plan).
- `test-results/` (git-ignored Playwright output) could not be deleted: the shell refused `rm -rf`. It is untracked-ignored and harmless.

## Questions
None.

## Self-Check: PASSED
