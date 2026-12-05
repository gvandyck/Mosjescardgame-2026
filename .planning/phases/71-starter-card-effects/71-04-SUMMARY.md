# Phase 71 Plan 04: Ronald The Master Chef food bonus, Ronnie's Kitchen - Summary

Ronald, The Master Chef is a passive: the first food Piecie each turn gives 10 MP more. Ronnie's Kitchen adds 10 to every food gain and draws 1 once per turn for a player with a Ronald. Commit e13f57a.

## Changes
- `src/engine/mp/foodBonusSources.js` (`FOOD_BONUS_SOURCES`, push-only) and `getFoodBonus.js` (0 for non-food); `gainFromPiecie` adds it (Binti line kept for 71-14).
- Sources: `abilities/mosje/ronaldChefFirstFood.js` (Chef on field, `foodActivatedThisTurn` is 0), `abilities/place/ronniesKitchenFood.js` (Kitchen in play, gaining Mosje not fresh).
- `src/engine/piecies/afterActivationSteps.js` (`AFTER_ACTIVATION_STEPS`), run in `afterPiecieEffect` for paid and free activations: `ronniesKitchenDraw`, then `countFoodActivation`. `startTurn` resets `foodActivatedThisTurn`.
- `placeEffects.js`: Kitchen resolved elsewhere; `effect_ronnies_kitchen` out of `pendingStarterEffects.js`.
- Old Strategic Insight out: rule is `passive`, energy cost key removed, `mosjeAbilities.js` export is a stub returning the state, `autoAbility: true` on `mosje_ronald_chef`, `ronaldChefStrategicInsight.js` deleted, id out of `HAND_PEEK_ABILITIES`. `player.setAside`, `armSetAside`, `returnSetAside` left in place: nothing sets a card aside any more, but removing them touches the turn loop for no rule.

## Tests
`npm test`: 223 files, 2978 tests green (was 223 / 2962). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed src file. New `starter-ronald-food` (19) failed first (missing module). Stacking test now pins 50 (Chef), 50 (Kitchen), 60 (both), level-up to 10 from 50 at Level 1, 100 at Level 3 from 60, 50 for a second Kip the same turn.

Old tests changed: `starter-food-piecies`, `piecies-sections-rest` (Kip 50, Chef's Special +10 with the Chef), `card-steps` (friendAmount case uses Ronald, Dr. Phill-osoof), `fresh-ignores-places` (21 Places; Kitchen in the player-level group, fresh case in the new test), `energy-charging`, `bot-energy`, `reaction-reserve`, `no-hidden-info`, `board-2-0-actions` (these use Placeholder 1, The Tactician, 2 Energy, instead of the Chef), `ability-defaults` (no ability asks for an opponent hand card now).

Tests removed: `ronald-chef-lock.test.ts` (old ability; replaced by the new starter test); in `hidden-info.test.ts` the Strategic Insight reveal test and the two bot "peek ability" tests (no ability with an `oppHandCard` input is left; the mocked no-peek test stays); in `personal-quest-protected.test.ts` the Strategic Insight describe (the set-aside rule has no card using it).

## Judgement calls
- The Chef's bonus is added to any food gain by the activator (also if the gain goes to the Chef himself or to an opponent Mosje); only the counter decides "first".
- Ronnie's Kitchen with a Ronald: "a Ronald" is either Ronald (friend field); the Chef bonus needs the Master Chef card itself.
- A Chef's Special (food) gets +10 with the Chef on the field.
- Kitchen is listed as a player-level Place in `fresh-ignores-places` because its effect sits in `gainFromPiecie`, not in the probe channels.

## Not done / for later
- `tests/ui/cards/` registry rows and UI specs that still mention the old Chef ability (e.g. `mosje-registry-2-0-rest.js`) were not touched; they belong with the registry rewrite (71-20/21).
- Card face text of the ability name "Strategic Insight" stays (Phase 72).

## Questions
None.

## Self-Check: PASSED
