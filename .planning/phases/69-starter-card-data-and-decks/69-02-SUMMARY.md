# 69-02 SUMMARY: Personal Quests and the three starter decks

Commit 352fc93 on feature/v2.1-design-update (not pushed; `.planning/` and `src/version.js` untouched).

- `src/data/personalQuests.js` (`PERSONAL_QUESTS`, 12 cards, type `PERSONAL_QUEST`, ids `pq_<slug>`): printed Needs/Pay/Roll text plus structured `roll {trait, need {count, face, orHigher[, anySame]}}`, High Roller `rollExtra.bonusDicePerEnergyPaid`. Rulings applied (Aloha DIGITAL, Lucky Crescendo CREATIVE).
- `cardIndex.js` includes them (getCardById works). Boosters, deck builder and bot never see them (they list QUESTS only; bot filters by type). Hand shows a plain fallback face (new `src/ui/personalQuestText.js`, `CARD_LOOKUP` in main.js) with no Play button. Old `questType: PERSONAL` Quests stay disabled (test).
- `src/data/starterDecks21.js`: STARTER_PHYSICAL/DIGITAL/CREATIVE, 5/4/3/28 = 40, no `startingMosje` (existing `pickStartingMosje` picks a random one of the 5; it leaves the deck). `buildDeck` reads a new `personalQuests` list. `playerFacingDecks.js` lists the three; Example Decks stay hidden in the data.
- Orchestrator addition: 5 booster-only cards in the starter decks set to `isBoosterOnly: false` (Dikke Plaat, Spiegelen, Gekke Dobbel, Boosterpackkie, In De Groove). No other deck card was booster-only.
- Test hook `cardTypeFor` maps `pq_` ids to PERSONAL_QUEST (testMode only).
- New tests: personal-quests-2-1 + starter-decks-2-1 = 61/61 pass (engine test: each deck deals 3, 1 Mosje on the field from the deck, 4 PQs in the deck, 6 bot turns, no throw).
- Headless lobby check: three tiles (Physical, Digital, Creative, with descriptions); Start with each opened a game with 3 cards in hand and 1 Mosje; no page errors. A Personal Quest in hand rendered, no button, click opens the preview, no crash. Probe files deleted.
- `npm test`: 114 failed / 2533 passed (42 files) vs baseline 91 / 2495 (36 files). Newly failing files (24 new failing tests, all old pins for 69-03): lobby-2-0-pure (10), game-over-2-0 (4), thematic-piecies (5, booster-only pins of the 5 cards above), player-facing-decks (2), pick-bot-deck (1), expand-deck-to-card-ids (1). One extra test I broke myself and fixed: card-list-2-0 "visible non-Quest cards have cost..." now also skips PERSONAL_QUEST (filter only, no weakening).

## Judgement calls
- Deck ids that differ from the draft names: Rebouleh = piecie_redbull, Dubbele Dosis = piecie_quest_prep, Spiegelen = piecie_eendjes_voeren, Kladje = piecie_energy_surge, Gekke Dobbel = piecie_loaded_dice.
- Jantje Jantje's name list (all non-QUEST cards) now includes the PQ names, since PQs can be in a hand.
- The lobby tile shows no "Starts with" line (no fixed Mosje).
- Registered-user flow (claimStarterDeck / deck builder / saved decks) not touched: it does not know `personalQuests`.

## Incident
While comparing against the baseline I used a temporary git worktree with a node_modules junction; removing it emptied the real `node_modules`. Restored with `npm ci` from the unchanged lockfile (package.json / package-lock.json untouched).

## Questions for Gandalf
1. Should the deck builder and booster packs eventually offer Personal Quests (Phase 70+)? Now they do not.
2. Jantje Jantje may now name a Personal Quest: fine?
3. Carried over from 69-01: first-name card texts ("A Chris", "A Coert") and whether Late Night Doener still counts as food for Ronald.
