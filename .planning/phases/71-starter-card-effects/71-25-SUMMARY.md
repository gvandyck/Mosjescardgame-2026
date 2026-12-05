# Phase 71 Plan 25: Starter coverage guard Summary

Commit b493c88. `npm test`: 240 files / 3334 tests green. `ronald-kip-stacking`: 13/13 green. No src file changed (two deleted), so no `node --check` needed.

## What the guard checks (`tests/meta/starter-coverage-2-1.test.ts`)
- The 86 ids = union of the three starter decks (15 Mosjes, 12 Personal Quests, 42 Piecies, 8 Snelle, 9 Places).
- Handler: Piecie/Snelle `effectId` is an exported function of `piecieEffects.js` / `snelleEffects.js`; Mosje, Place, Personal Quest need an entry in `tests/helpers/starterHandlers.js` whose file exists and contains the Mosje's abilityId (or the card id for Places and Personal Quests; Places are switch cases keyed by card id, not effectId).
- Unit test: the id appears as a quoted string in a `tests/**/starter-*.test.ts` (the guard file itself is excluded so its fake inputs do not count).
- Registry row: a row with at least one case in the registry of the card's kind (incl. `PERSONAL_QUEST_REGISTRY`).
- Each check is a function taking its inputs as arguments; fake-gap cases (a Piecie/Snelle export removed, a table entry removed or pointing at a wrong/missing file, an id stripped from the test texts, a registry row removed or emptied, for all five kinds) must report exactly that id.

## Missing cards
None: the real guard was green on first run (after fixing my own Place needle).

## Deviations
- [Rule 3] Four more starter-*.test.ts files (attach-gear, attack-cost-piecies, gear-piecies, places-a, places-b) imported `PENDING_STARTER_EFFECTS`; the plan named five other tests. I removed the "is no longer pending" assertions there so the final grep is clean.
- [Rule 1/plan] Making `card-coverage` strict about disabled cards exposed 7 registry rows for archived Mosjes (hacker, drainer, chris, ming_predictor, martin_historian, tactician, tuk_architect). Removed those rows from `mosje-registry-2-0.js` and `mosje-registry-2-0-rest.js` (the archived cards' browser behaviour tests are gone; the cards stay in data). Their setups that use `mosje_ming_predictor` as a plain opponent target are untouched.
- `src` comments: nothing pointed at the pending list besides the deleted file.

## Questions
None.
