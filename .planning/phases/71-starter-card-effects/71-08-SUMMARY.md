# Phase 71 Plan 08: Hand and draw tricks, Discarded on every hand discard - Summary

Kladje (draw 1, Discarded: draw 2), Stookerino (the opponent picks), Those Eyelashes Tho..., Boosterpackkie and Larry / Zegeltje on the 2.1 text; every plain hand discard now goes through `discardFromHand`, so the Discarded hook fires.

## Changes
- `rules/cardSteps.js` + `stepPiecies.js`: Kladje (`piecie_energy_surge`) is one `drawCards` step. Old Shoettoe function, its `PIECIE_CONDITIONS` entry, its `mpMax20` target rule, its `OWN_TARGET_EFFECT_IDS` entry and its entry in the bot's `givesMpPiecies.js` are gone.
- `starter/kladjeDiscarded.js` (new) registered in `KEYWORD_HOOKS.discarded.piecie_energy_surge`. It draws 2 for the owner IN PLACE (does not use `drawFromEffect`, which clones the state and would leave callers holding stale `player` objects after `runKeywordHook` replaces the contents).
- `opponentDiscardChoice.js` (new): one pause for the opponent over `opponentPickableHand`, then `discardFromHand` with `byPlayerId` = activator. `starter/stookerino.js` (new): reveal to the activator only with a Binti (`friendSlotsOnField`), then that pause; no MP; no own Mosje pick.
- Those Eyelashes: uses the shared pause, MP gain removed, Need is data (`needs: fieldFriend Martin/West`) and its `PIECIE_CONDITIONS` entry is gone. Boosterpackkie: Coert check through `friendSlotsOnField`, no MP. Larry / Zegeltje: no discard, no pause.
- D-27 routed through `discardFromHand`: `martinDriverPitStop`, `aznClessRiskReward`, `questExtras` (Strategy Puzzle, Vraag Aad), `questCosts` (hand zone), `costs/kinds/discardFromHandCost`.

## Uninspected sites (plan asked me to read them)
- Switched: `dingetjeAsKatje.js` (hand branch) and `dingetjeForTrait.js` `discardDingetje` (hand branch). The ready-slot branches stay (not a hand discard).
- Left: `continueDubbeleDing.js` (the card is played, not discarded) and `utilityPlacePiecies.js` (Huisbaas takes a Place from the deck and plays it).
- Still open: `bintiCuttingWords.js` (71-14).

## Tests
`npm test`: 228 files, 3068 tests green (was 226 / 3041). `ronald-kip-stacking`: 13 green. `node --check` clean on every changed or new src file. New: `tests/engine/discarded-keyword-sites.test.ts` (6, all failed first), `tests/abilities/starter-tricks-hand.test.ts` (18; 12 failed first, the Bagga, Zie je die Dingetjes and TemPiecie cases and some others passed at once).

Old tests rewritten to the 2.1 text: `piecies-ed-utility` (Boosterpackkie, Stookerino), `piecies-attack-dice-draw-rest` (Eyelashes), `piecies-ed-mp-substance-gear` (Larry), `piecies-sections-rest` (Shoettoe -> Kladje), `piecie-framework` (Kladje condition gone, Eyelashes Need is data), `thematic-piecies` (Boosterpackkie gives no MP), `hidden-info` and `personal-quest-protected` (Stookerino now from `starter/stookerino.js`, opponent owns the pause, key `stook_discard`), `piecies-welloe-dingetje` (the test ctx for the Quest cost now carries `playerId` and `state.players`, as the real `payQuestCost` ctx does).

## Judgement calls
- The engine auto-resolves a pause with a single option, so a one-card pickable hand is discarded without asking (existing behaviour).
- Kladje pile order kept as before: `discardFromHandCost` discards in hand order (ascending, index shifted); Pit Stop keeps its old descending order.
- Kladje's hook draw also bumps `drawsThisTurn` / `cardsDrawnThisTurn`, like `drawFromEffect`.
- `givesMpPiecies.js` (bot) edited though not in the plan's file list: Kladje no longer gives MP.
- Stookerino reveals the whole opponent hand (Personal Quests included) to the activator with a Binti; only the discard excludes Personal Quests.
- Registry rows in `tests/ui/cards/` for these cards still pin the old text; 71-21.

## Deviations
None beyond the calls above.

## Questions
None.

## Self-Check: PASSED
