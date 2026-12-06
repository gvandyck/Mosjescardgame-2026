# Phase 64: Lobby, Full Games, Simulation and Deploy - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-10-25
**Phase:** 64-Lobby, Full Games, Simulation and Deploy
**Areas discussed:** none (Gandalf declined the questions; Claude decided all four areas by assumption)

---

## Gray-area selection

| Option | Description | Selected |
|--------|-------------|----------|
| Lobby screen | How the 3 decks are shown and picked, player name, random vs chosen bot deck, fate of the Bot-vs-Bot dev link | |
| End of a game | What the game-over screen shows in 2.0, Play again | |
| Simulation and U11 | Matchups, game count, timeout definition, gated vs report-only, stale V4 specs | |
| Deploy and versions | Deploy straight or after tests, version format, shipped pages, noindex, first live push | |

**User's choice:** Free-text answer: "none - just make assumptions based on wanting this game to be playable for either BOT vs BOT, Players vs bot, player VS player. ask no questions."
**Notes:** No question was asked after this. Claude decided all four areas plus a new "modes" area and recorded each as an assumption (CONTEXT.md D-01). The new instruction widens SHELL-03 from "Play vs bot only" to three modes (Play vs Bot, Player vs Player on one device, Watch Bots).

---

## Follow-up reply (same day)

Claude's first CONTEXT.md read "player VS player" as two people on one device and flagged it as the main assumption. Gandalf replied: "i meant player 1 on PC and player 2 on mobile somewhere else (entirely different people with a google account or email-made account. 2 real humans."
**Result:** hot-seat dropped from Phase 64; online Player vs Player added to the roadmap as Phase 67 (depends on 64 and 65); the Phase 64 lobby stays ready for it via a flag-gated mode list (D-15). No question was asked.

## Claude's Discretion (decided without the user)

- **Modes:** Player vs Player first read as same-device hot-seat (wrong, see the follow-up). Phase 64 now has two modes (Play vs Bot, Watch Bots); online is Phase 67.
- **Lobby:** deck tiles instead of a dropdown; optional names; remembered choices in localStorage; online UI removed rather than shown disabled.
- **End of a game:** 2.0 words and numbers only; Play again + Back to Lobby.
- **Sim:** all 9 ordered matchups, 10 games each; gate on crashes and timeout rate only; everything else report-only.
- **Deploy:** straight deploy like V4; placeholder `firebase-config.js` to avoid a 404 console error; version `2.0-A.<n>`; noindex meta; hidden pages not shipped.

## Deferred Ideas

- Online Player vs Player with Google/email accounts (Phase 67), store / deck builder / leaderboard (slice 2.0-C), human-opponent chip (Phase 67), bot difficulty, undo, lobby "How to play" page.
