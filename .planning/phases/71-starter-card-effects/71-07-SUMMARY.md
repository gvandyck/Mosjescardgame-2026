# Phase 71 Plan 07: Attach gear and Jeffrey, The Strongman - Summary

Dumbbells, Koksmes, Rugbybal and Hawaiishirt do their text while attached; Jeffrey, The Strongman is only "3 attachments" (Brute Force bonus and MP-Piecie gate removed).

## Changes
- `src/rules/attachmentRules.js` (new, data): `ATTACHMENT_RULES` (Dumbbells `questDie`, Rugbybal `onAttackGain`, Hawaiishirt `firstPiecieDiscount`).
- `starter/dumbbells.js`, `hawaiishirt.js` (no-op, text read from the table), `koksmes.js`, `rugbybal.js` + shared `attachedPower.js` (timed Power, `whileAttached`, tie = card id). Old `effect_dumbbells` removed from `gearPiecies.js`.
- `questDiceSources.js`: `attachmentDice` source. `rugbybalAttackGain.js` (new) + new `ATTACK_TRIGGERS.afterAttack` group, run once per attack in `attackMosje` (also at Power 0). `getEffectiveCost.js`: Hawaiishirt discount from the activation counter (no flag).
- `piecieTargets.js`: Dumbbells old rule gone, four Attach cards `[]`. `pendingStarterEffects.js`: Rugbybal, Koksmes, Hawaiishirt out. `ownTargetEffects.js`: `effect_dumbbells` out (not in the plan's file list; needed because the attach step now asks, so the bot must not pre-pick an own target).
- Jeffrey: check removed from `piecieActivationGate.js`; `jeffreyBruteForce.js` deleted (`git rm`) and out of `MOSJE_TRIGGERS.questSuccess`; stub ability comment points at `attachRules.js`.
- `GIVES_MP_PIECIES` moved with `git mv` to `src/bot/strategy/givesMpPiecies.js` (bot only); out: Boosterpackkie, Stookerino, Those Eyelashes, Dumbbells (the others in the plan's list were not in it); in: Hawaii Pizza, Dancepad, MagicPrompt. Import updated in `isUsefulActivation.js` and `piecie-framework.test.ts` (the card-list test uses `scripts/obby2/givesMpIds.mjs`, not this file).

## Tests
`npm test`: 226 files, 3041 tests green (was 225 / 3021). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed src file. New `starter-attach-gear` (20 tests): 14 failed first on the old code.

Old tests rewritten to the 2.1 text: `mosjes-rest-a` and `mosjes-rest-b` (Jeffrey gate and bonus now gone, Ming and Ronald Phill-osoof free activations with Jeffrey work), `phase48-mosje-ability-verification`, `level-up`, `free-activation-chain` (gate case now uses Keyboard without a Digital Mosje), `piecies-sections-rest` (Dumbbells attach; Jeffrey allows Ronald Kip), `physical-equipment-scaling` (old Dumbbells block removed), `bot/strategy` (Jeffrey case).

## Judgement calls
- Hawaiishirt applies to the first Piecie activated each turn, also a 0-cost one (the counter rises), and stacks with Coert's Caravan, never below 0. Hawaiishirt itself is paid before it is attached, so it costs 2.
- Two Hawaiishirts add up (each takes 1 off the first Piecie).
- Rugbybal's gain fires once per attack per Rugbybal attached; it needs the attacker to be alive after the hits.
- MagicPrompt stays in the bot's gain list as the plan says, although it only gains MP with a Gandoe.
- Koksmes Ronald check uses the friend helper, so both Ronalds count.

## Not done / for later
- Registry rows in `tests/ui/cards/` and card-face text: 71-20/21.

## Questions
None.

## Self-Check: PASSED
