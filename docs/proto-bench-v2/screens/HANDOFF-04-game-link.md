# Handoff 04: the game linked into the app shell (29 Nov 2026)

Branch `claude/bench-v2-game-link-de8201` (own worktree, cut from `proto/bench-v2`). Read `PLAN.md` first.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- **No hot-seat.** He won't share one phone. The modes are **Player vs Bot**, **Bot vs Bot** and **PVP**.
- **PVP = coming soon.** The button is there ("PVP · soon"); tapping it says *"Coming soon: play a friend on their own phone."* Real PVP needs the online part (Firebase) and is built with the online accounts.
- **Bot vs Bot speeds:** Very slow, Slow, Regular, Fast (on the start screen and in the in-game menu). Times the normal pace: 2.5×, 1.6×, 1×, 0.3× (the bot's move delay and the pop-ups both).
- **Coins: win 50, loss 10.**
- **What counts:** only a *finished* Player vs Bot game. Bot vs Bot gives nothing; a game you stop or leave halfway gives nothing (no win, no loss, no coins).
- **Back button asks first:** "Leave this game? It won't count: no coins, no win and no loss." with Stay / Leave.

## Links for the Dashboard (and any other screen)
| Link | What it does |
| --- | --- |
| `#game/bot` | Starts a **Player vs Bot** game straight away (random seed, no turn limit). Use this for **"Vs bot"** (and for **"Play"** for now). |
| `#game/watch` | Starts a **Bot vs Bot** game straight away (at the speed picked last, Regular at first). |
| `#game/pvp` | Opens the game's start screen with the "PVP coming soon" note. Use this for a future **"Play a friend"** button. |
| `#game` | The game's start screen: pick mode, speed, seed, turn limit. |

From JS: `Shell.go('game/bot')`. After the link the address bar says `#game`.

## What was built
- `js/app/boot.js` (the `#game` route): the `#game/bot` · `#game/watch` · `#game/pvp` routes (registered as their own routes, no `router.js` change), the Back-button question (one extra history entry with the same `#game` address while a game runs; Back removes it, the router sees no change, we ask; Stay puts it back, Leave goes home; after the end screen Back just goes home), and **saving a finished game**: `MosjesSave.changeMe` → `stats.games/wins/losses` and `coins` (constant `REWARD = { win: 50, loss: 10 }`). A turn-limit draw counts as a game with 0 coins (see open questions).
- `js/ui/app.js`: names in the game: **your profile name vs "Bot"**, "Bot 1" vs "Bot 2" in Bot vs Bot (no player logged in: the old Speler 1 / 2). Bot vs Bot: the bot plays both sides (`UI.isBot`, `UI.watching`, `UI.SPEEDS`, `UI.pace`). Hooks `UI.onGameStart` / `UI.onGameOver` (set by boot.js), `UI.inGame()`. A debug replay never counts.
- `js/ui/screens.js`: start screen modes Player vs Bot / Bot vs Bot / PVP · soon, Speed row for Bot vs Bot; end screen shows **"+10 coins · 60 coins now · 1 win, 1 loss"** (or "Bot vs Bot games don't count") and a **Back to the dashboard** button; Play again still works.
- `js/ui/board.js`, `sheets.js`: Bot vs Bot is look-only (no attack/retreat/play buttons, End turn off, banner "Bot 1's turn · Bot vs Bot"); avatars show initials (GA / BO, B1 / B2). Menu shows the Speed row in Bot vs Bot. `popups.js`: pop-up time follows the speed. `util.js`: `UI.seg`, `UI.modeName`, `UI.PVP_SOON`. `debug.js`: mode name.
- `css/game.css`: quieter dashed PVP button, the end-screen reward line (coin colour token), the Leave panel. Only existing tokens.
- **Hot-seat** is gone from the start screen but stays as an internal mode (`__bench.start(seed, 'hot')`), because the playtests use it to play both sides by taps.

## Tests
- `tests/proto-bench-v2/game-link.spec.js` (5 tests): phone `#game/bot` with your name, a win (+50) and a loss (+10) in the save, Play again, Back to the dashboard, reload keeps it; Back asks / Stay / Leave counts nothing / no question after the end; `#game/watch` look-only + 4 speeds + doesn't count; start screen modes + PVP soon + `#game/pvp`; desktop 1920×1080 no scrolling + end → dashboard.
- Run: `BENCH_PORT=5523 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` (all specs). `SHOT_DIR=<folder>` saves screenshots.
- `window.__bench` gained `speed(v)`; everything else unchanged.

## Checklist (screen 4)
- [x] Questions asked and answered (AskUserQuestion, two rounds, recommended option first).
- [x] Phone (390 px) and desktop (1920×1080). No sideways scrolling; end-screen buttons ≥ 44 px (tested).
- [ ] Style guide: the 3 small new styles (dashed "soon" button, end-screen reward line, Leave panel) use only existing tokens but are **not yet added to the style guide artifact**; whoever merges can add them to the Game component, or ask me.
- [x] Reachable: dashboard → `#game/bot` / `#game/watch` / `#game` → end screen → Back to the dashboard (and Play again); Back button asks.
- [x] Local data: coins and stats saved with `changeMe`; a reload keeps them (tested).
- [x] Playwright at phone and desktop size; all 17 `tests/proto-bench-v2` specs pass on port 5523; `npm test` passes (3783); `node --check` clean.
- [x] One 1920×1080 (end screen) and one phone screenshot (Leave this game?) sent to Gandalf.
- [x] Committed and pushed to this screen's own branch (not `proto/bench-v2`), handoff written.

## Left / open
- **Turn-limit draw** (game hits the turn limit with nobody at 3 KOs): counted as a game, no win/loss, 0 coins. Not asked; ask Gandalf if he wants coins for it.
- The menu's "Leave to the dashboard" and "Stop and rate" don't ask "are you sure" (they're deliberate taps); only the phone's Back does.
- The Dashboard ("Play" / "Vs bot") must link to the table above; the Dashboard session owns that file.
- No new style-guide components: the reward line and the dashed "soon" button use existing tokens (`--ui-coin`, `--ui-faint`, `--ui-panel`).
