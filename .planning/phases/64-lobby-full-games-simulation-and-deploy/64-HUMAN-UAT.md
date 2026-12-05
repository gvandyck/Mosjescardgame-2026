---
status: partial
phase: 64-lobby-full-games-simulation-and-deploy
source: [64-VERIFICATION.md]
started: 2026-10-27T18:30:00Z
updated: 2026-10-27T18:30:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Visual sign-off of the lobby and the game-over screen
expected: At 1920x1080 the lobby (Play vs Bot and Watch Bots) and the game-over screen (Victory/Defeat, stats, Play again, Back to Lobby) look right. Screenshots were sent in chat (obby-64-03-lobby.png, obby-64-05-gameover.png).
result: [pending]

### 2. One real mouse play-through on the live site
expected: Open https://eightytwenty.nl/obbycardgame2/, pick a deck, Start vs the bot, play a full game to the end, then use Play again and Back to Lobby. The live smoke only proves that a game starts.
result: [pending]

### 3. A real phone opens the live URL (Phase 65 baseline)
expected: The page loads on a phone. The layout is KNOWN not to be phone-ready yet (canary shows clipped board, Draw prompt over the board, hand at full height); this does not block Phase 64 and is fixed in Phase 65.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
