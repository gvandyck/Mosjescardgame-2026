# Phase 72 Plan 12: Lobby deck tiles Summary

Lobby deck tiles for Physical, Digital and Creative now show the deck's theme (tagline), description, its 5 Mosje names and its 4 Personal Quest names (D-14, NUI-05).

## Changes
- New `src/ui/lobby/getDeckTileLists.js` (deck -> theme, mosjeNames, personalQuestNames; skips unknown ids, never throws).
- New `src/ui/lobby/buildDeckTileListsHtml.js` (escaped spans with "Mosjes" / "Personal Quests" headings; no ul/li inside the button).
- `toDeckTileSpecs.js` carries the lists (Random tile: empty lists, empty theme); `buildDeckTilesHtml.js` draws theme, desc, lists; compact markup unchanged.
- `styles/lobby-2-0.css`: `.deck-tile__theme`, `__mosjes`, `__quests`, `__heading`.
- Tests: `tests/ui/lobby-2-0-pure.test.ts` (lists, specs, markup, escaping, compact); `tests/ui/lobby-2-0.spec.js` moved from the Example Decks to the starter decks and asserts the lists, no "example" text, tiles fully on screen with no overflow.

## Verification
- npm test: 257 files / 3500 tests green. ronald-kip-stacking: 13 green. node --check clean on changed files and the CLAUDE.md UI list.
- Playwright (headless 1920x1080): `lobby-2-0.spec.js` 6/6 pass.
- Screenshot: C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-12-lobby-decks.png

## Deviations / judgement calls
- Mosje names are "First, Nickname" via `parseMosjeName` (no nickname: first name only).
- The Random tile has no theme (it would repeat its description); it only appears in compact rows anyway.
- `lobby-2-0.spec.js` was stale beyond line 58: it used the Example Deck ids everywhere (the lobby already offered starters). All ids switched to the starter ids.
- Tile markup tests went into `lobby-2-0-pure.test.ts` (where the existing tile tests live), not `lobby-2-0-html.test.ts` (index.html guard, unchanged).
- Seen red: unit tests failed on the missing module, then on missing lists; the browser spec was not run against the old tile.

## Left red (not mine)
- `onboarding-starter-deck.spec.js` (2) and `active-deck-lobby.spec.js` (4) fail: they test the hidden V4 account lobby and still expect the Example Deck ids. They use none of the files changed here (the V4 lobby does not use the tile builders). Not fixed here; for 72-17.
