# Phase 72 Plan 14: Game over names the winning Personal Quest Summary

Game-over screen shows the winning Personal Quest card face, the Mosje (level, MP), the dice and "<Player> completed <Quest> with <Mosje>"; Personal Quest attempts are counted apart from general Quests (D-16, D-17, NUI-05, CC-14, CC-17).

## Changes
- Engine: `player.personalQuestStats { attempted, won }` (initialised in `createPlayerState`, counted in `resolvePersonalQuestAttempt`; refused resolve counts nothing).
- Pure helpers: `getWinningQuestInfo` (validates quest id against data, level/MP from the winning slot, null when gone), `buildWinningQuestSentence`, `buildWinningQuestHtml` (escaped, card slot filled by `rewardOverlay.js` with `renderCard`, dice via `buildDiceRowHtml`).
- `buildGameSummary` gains `personalQuestsWon/Attempted`; overlay stats: "General Quests won" (`data-stat="quests"` kept), new `data-stat="personal-quests"` "won/attempted", "Mosjes lost" kept.
- `describeWin`: PQ sentence as above; KNOCKOUT "<Opponent> was knocked out: no Mosje left outside the pile (last to fall: X)".
- CSS: card 200px left, Mosje and dice right, compact overlay when the card is shown; `scrollHeight == clientHeight` at 1920x1080.
- Specs: `game-over-2-0.spec.js` D-20/D-21 now use STARTER_* ids and starter deck names (D-21 Watch Bots asserted deck names in the title and subtitle; they come from the starter decks now); D-19 extended; new knockout spec; `win-personal-quest.spec.js` and `full-game.spec.js` ("reaching Level 3") updated for the new sentence; D-20 one-line click for the starting-Mosje pick kept.
- New testMode hook `forceKnockout(loserId)` in `main.js`.

## Tests
- `npm test`: 259 files / 3519 tests green; ronald-kip-stacking 13/13 green; `node --check` clean.
- Playwright (headless 1920x1080, temp config deleted): game-over-2-0 4/4, win-personal-quest 3/3, full-game "reaching Level 3" 1/1, personal-quest-cards-2-1 all green (25 in the batch).
- Red-first: engine and pure tests were seen failing before the code. The Playwright asserts were written after the code (the first run used old specs); the first run of the new asserts did fail once on the printed Mosje name and once on overflow, both fixed.

## Judgement calls
- Mosje name is printed as the card name ("Alyssa, The Bulldozer"), so the sentence reads "... with Alyssa, The Bulldozer" (CC-17: name as printed).
- Dice row shows the dice actually rolled (3 here), not a fixed 4.
- A PQ win without resolvable info falls back to "<Winner> completed a Personal Quest".
- Unused `getPersonalQuestDef` import removed from `main.js`.
- Roll line on the card shows the die glyph (allowed by D-10).

## Screenshot
`C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-14-game-over.png`

## Deviations
None beyond the specs listed (full-game.spec.js pinned the old sentence; hook added for the knockout test).

## Self-Check: PASSED
