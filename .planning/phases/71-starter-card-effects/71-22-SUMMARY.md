# Phase 71 Plan 22: Registry rows for the 15 starter Mosjes and the 12 starter Personal Quests - Summary

All 15 starter Mosje abilities have card-test-library rows from the 2.1 text and all 12 starter Personal Quests are won once and refused once in the real game (headless, 1920x1080, temp config `pw-71-22.tmp.config.js`, deleted). Commit 6c8812f.

## Rows written
- `tests/ui/cards/mosje-registry-starter-a.js` (new): Alyssa Bulldozer (20 threshold, 15 control), Chris BigStepper (id `mosje_chris_ddr`: roll 5, cap 2 free, roll 4, "No free Piecie"), Jeffrey Strongman (3rd attachment without a question, control Michelle asks, plain Quest win + MP Piecie allowed), Michelle Iron Tuk (L1, L2, whole attack gone, no Tough Gamble), Ronald Chef (first food +10, second not, control), Coert Tech (2 and 1 extra cards), FPS Coert (roll 6, roll 4, Strength Quest does not count), FPS West (bottom a card for 20 MP and they draw, "Leave it"), Gandoe Wizard (take 1 of 3, no start-of-turn effect), Youri (L1 no draw, L2 draws).
- `tests/ui/cards/mosje-registry-starter-b.js` (new): Binti (10, 20 at L2, 10 on the turn after a 20), DJ (L1 one reroll, L1 second miss stays, L2 two rerolls), Jeffrey Silent Gambler (bands 1-2, 3-4 at stake 1 and 2, 5-6 at stake 1 and 2, no Quest bonus), Ming (Activate / Keep / non-Piecie no pause), Ronald Dr. Phill-osoof (the -1 die mark).
- `tests/ui/cards/personal-quest-registry-2-1.js` + `personal-quest-cards-2-1.spec.js` (new): 12 entries, 25 cases (High Roller has 3: win with 2 Energy = 1 die more, a miss with 0 Energy, refused at Level 2).
- Both registries are spread into `MOSJE_REGISTRY` (`mosje-registry-2-0.js`).

## Rows removed
Old rows of the 15 starters from `mosje-registry-2-0.js` and `-rest.js`: Chaos Roll (2), Tough Gamble (3), Unstoppable at 30, Headshot at 6/old gate, Tactical Analysis guess (2), Brute Force (2), Strategic Insight, Lucky Draw (3, old choice input), High Stakes Quest bonus case, Youri synergy-era row, Master Plan row (re-done), the old Chris DDR rows (replaced by BigStepper rows; the Deck-2 `mosje_chris` "Perfect Setup" row is a different, non-starter Mosje and stays).

## Driver / hook additions
- `mosjeCardTrigger.js`: kinds `personalQuest` (Play on the card, modals answered by `answerModals`) and `ownTurn`; `personalQuestTrigger.js` reads the refusal modal text; `personalQuestExpect.js` holds `gameOver` / `failed` / `refused` expectations (called from `mosjeCardTest.js`).
- `src/main.js`: testMode hook `giveTurnToLocal()` (the `botAttack` hook leaves the bot as the active player, so the card in the hand could not be played in the same case). `node --check src/main.js` clean.
- Side spec `mosje-chains-2-0.spec.js`: the two Synergy Chamber tests used Binti's Coert line (gone, 71-14); they now use Senor West + the AZN Cless line (30+40+15 with the Chamber, 30+40 without). The "chain rule" test is unchanged. `mosje-ui-offers-2-0.spec.js` needed no change (booster Mosjes, green).

## Verification
- Playwright: Mosje spec + offers spec 71 passed, 0 failed (69 Mosje rows of all decks, 2 offers). Personal Quest spec 25 passed, 0 failed. Chains spec 3 passed. (Baseline before my edits: 40 passed, 18 failed.)
- `npm test`: 239 files, 3332 tests green. `ronald-kip-stacking`: 13 green. `node --check` on `src/main.js` clean; changed helpers clean.

## Rows where the game disagreed with the card text
None. First-run reds were my own board mistakes, fixed:
- Chris, The BigStepper is `mosje_chris_ddr`, not `mosje_chris`.
- A `then` after a Quest without `picks` is dropped by the driver; chained cases pass `picks: [/./]`.
- Gambler's Quest follow-up needs an Artistic Quest (he has no Strength).
- Skiffa and DJ open a reaction window on a Personal Quest roll ("Reroll die n" / "No reaction"); the Lucky Crescendo win answers "No reaction".
- Knocked Down, Not Out: `botAttack` leaves the bot active, so the Play button was missing and a click opened the card detail; fixed with `giveTurnToLocal`.

## Judgement calls
- Cless, The Teacher cannot show the Synergy Chamber (her 4-6 text is held by Martin, who also needs her on the field); Senor West was used instead.
- High Roller "refusal" is a Level 2 Mosje (the card has no Needs and any amount, including 0, is payable); the 0-Energy miss is an extra control case.
- World Record Run and Beginner's Luck refusals match any text (Pay reason strings are not fixed wording); they still assert card stays, nothing paid.

## How the new pauses look in the game (for Phase 72)
- Wizard: option modal, one button per top-3 card name. FPS West: "Leave it" first, then one button per opponent hand card (name). Ming: "Activate it for 0 Energy" / "Keep it in your hand". Chris: one button per ready Piecie slot plus "No free Piecie". FPS Coert: one button per opponent Mosje. Ronald Phill-osoof: opponent Mosje buttons. Personal Quest: "which Mosje?" modal, then "Personal Quest succeeded/failed: dice ..." with Continue; refused card shows "<name> cannot be played" with the engine reason. Reaction window "After your Quest roll" lists "Reroll die n" (Lucky Beats, Skiffa) and "No reaction".

## Known leftovers
None red. `test-results/` (git-ignored) remains. `tests/ui/cinema/bulldozer-comeback.spec.js` (reads the old `powerBoostUntilOwnerTurnEnd`, noted in 71-11) was not in this plan's file list and was not run or changed.

## Questions
None.

## Self-Check: PASSED
