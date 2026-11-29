# Handoff 01: Login + the app shell (29 Nov 2026)

Branch `proto/bench-v2`. Read `PLAN.md` first. Next chat: **screen 2, Dashboard** (design: Lobby, theme E · Midnight Glass, desktop only; the phone version has to be made from it).

## What was built
- **App shell** in `prototypes/bench-v2/js/app/` (classic scripts, loaded after the game in `index.html`):
  - `save.js` → `window.MosjesSave`: the **only** code that touches localStorage. One key, `mosjes.benchv2.save` = `{ v: 1, current, profiles: { id: { id, name, createdAt, lastSeen } } }`. API: `profiles()` (last played first), `current()`, `create(name)` → `{profile}` or `{error}`, `use(id)`, `logout()`, `update(id, patch)` (for coins, collection… later), `findByName`, `cleanName`, `reset()` (tests). Swap this file for Firebase later.
  - `router.js` → `window.Shell`: a hash router. `Shell.route(name, { render(el) | game: true, needsPlayer, guestOnly, leave })`, `Shell.go(name)`, `Shell.showNow(name)` (no history entry), `Shell.current()`, `Shell.home()`, plus `esc` and `initials`. Shell screens render into `<main id="screen">`; the game keeps `<main id="app">` (+ `#layer`, `#popup`, `#toast`). Unknown hash → home (dashboard if logged in, else login). `body[data-route]` says which route is showing.
  - `login.js` (`#login`, guestOnly), `dashboard.js` (`#dashboard`, needsPlayer, **placeholder**), `boot.js` (registers `#game` and starts the router; loaded last).
  - `css/shell.css`: Login, profile tiles, top bar, placeholder dashboard; desktop layout from 1100 px.
- **The game as a route** (`#game`): entering opens the game's start screen; leaving (back button, menu, start screen) calls `UI.leaveGame()` (stops bot, pop-ups, sheets, drops the game). Small changes in `js/ui/`: `app.js` (no start screen at load any more; `UI.leaveGame`, `UI.toDashboard`; `startGame`/`replay` switch to `#game`), `screens.js` ("Back to the dashboard" on the start screen), `sheets.js` ("Leave to the dashboard" in the menu). `window.__bench.start(...)` still works from any route.
- **Login** (no design, built from the style guide): title + tagline + a fan of three deck Mosjes (Jeffrey, Gandoe, Michelle, decoration only), and a glass panel: saved players as tiles ("Who's playing?", last played first) + a new-player field; with no players yet just "What's your name?" + Let's go. Errors: empty, over 20 letters, name already on this device (case-insensitive).
- **Placeholder dashboard**: top bar (avatar, name, Switch player) and a Play button → `#game`.
- **Style guide** (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH, version 7): new component **Login** (README + preview): profile tile, `.avatar.you` (mint ring = you; plain `.avatar` with the orange ring stays the opponent), `.or` divider, name field + `.err`, card fan, top bar. Components table in `project/README.md` updated. No new tokens.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- Login asks **only a name** (no avatar pick, no password).
- **Saved profiles list** per device: tap a tile to continue as them; "Switch player" on the dashboard goes back to Login. Each profile keeps its own data (later screens use `MosjesSave.update`).
- **Remember the last player**: the app opens straight on the dashboard; Switch player (= `logout()`, keeps all profiles) brings Login back.

## How to run and test
- Play: `npx http-server . -p 5510 -a 0.0.0.0 -c-1` from the repo root → `http://localhost:5510/prototypes/bench-v2/` (phone: `adb reverse tcp:5510 tcp:5510`).
- Tests: `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` → 11 green (7 playtests + 4 in `shell.spec.js`: phone login/reload/switch/duplicate, phone dashboard → game → back, the `__bench.start` hook from Login, desktop 1920×1080 layout with no scrolling). `SHOT_DIR=<folder>` saves screenshots. `npm test` green (3783), `node --check` clean.

## Checklist (screen 1)
- [x] Questions asked and answered (AskUserQuestion, recommended option first).
- [x] Phone (390–430 px) and desktop (≥1100 px, checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px (tested).
- [x] Only styles from `mosjes-ui.css` / the style guide; the new ones are in the style guide (component Login).
- [x] Reachable (first screen) and goes on to the dashboard; dashboard → game → dashboard on both sizes.
- [x] Local data saved and loaded (localStorage); a reload keeps the player.
- [x] Playwright tests at phone and desktop size; all playtests pass; `npm test` passes; `node --check` clean.
- [x] One 1920×1080 and one phone screenshot sent to Gandalf.
- [x] Committed and pushed to `proto/bench-v2`, handoff written.

## Left / open
- **No way to delete a profile** yet (not asked). Ask Gandalf if he wants it (e.g. long-press or an edit mode on Login).
- The game still says "Speler 1 / Speler 2"; using the profile name in the game is **screen 4** (link-up), as are coins for a win.
- The Android back button on `#game` leaves the game straight away (no "are you sure"). Fine for now; screen 4 may want a confirm.
- The dashboard is a placeholder: screen 2 replaces `js/app/dashboard.js` (keep the route name `dashboard`, `needsPlayer: true`, and a Switch player action).
- Shell screens use the same VS background as the board (red top, blue bottom). If the Lobby design uses another background, ask Gandalf and add it as a token.
