---
phase: 64-lobby-full-games-simulation-and-deploy
plan: 03
requirements-completed: [SHELL-03]
completed: 2026-10-26
---
# Phase 64 Plan 03: Two-mode lobby Summary
One-liner: index.html boots the 2.0 lobby (Play vs Bot / Watch Bots, 3 deck tiles, remembered prefs, one Start, noindex); the V4 account lobby stays as hidden `#account-lobby`, shown only by its test params.
- Files: `src/ui/lobby/` bindRadioGroup, buildDeckTiles, buildSegmentedControl, renderLobby2, initLobby2; `styles/lobby-2-0.css`; `index.html`; `src/main.js` (+20 lines, none removed); `tests/helpers/servePlaceholderFirebase.js`; `tests/ui/lobby-2-0.spec.js`, `lobby-2-0-html.test.ts`; onboarding test 3.
- Commits: c83dcb5 (builders), 96e1aa3 (page, css, main.js, markup guard), 8ad1b12 (specs). Nothing pushed.
- Tests: lobby spec 6/6 (zero console errors, 1920x1080); with onboarding, active-deck-lobby, offline-custom-deck, onboarding cinema 15/15 headless; `npm test` 189 files / 2431 tests green; `node --check` ok per file. Spec mutation-checked 3 ways (V4 lobby unhidden, 30 px controls, stale `mosjes:lobby` kept): each failed.
- Deviation 1: 3 commits (per task), not one.
- Deviation 2 [Rule 1]: main.css `body::after` bottom vignette dimmed Start to 72%; fixed with `position:relative; z-index:1` on the lobby main.
- Extras: the V4 branch drops class `lobby-shell--2-0` (old lobby keeps its width); `safe center` + overflow-y auto on small screens.
- Interpretation: the V4 section is byte-for-byte unchanged (plan), so its Build Deck / Store / Leaderboard links are still in the DOM but hidden; the spec asserts none is visible and none sits outside `#account-lobby`.
- SHELL-03 marked complete via the SDK (all criteria met). Screenshot: C:/tmp/obby-64-03-lobby.png (Watch Bots: C:/tmp/obby-64-03-watch.png).
- Known stubs: none. Threat flags: none new. Self-Check: PASSED.
