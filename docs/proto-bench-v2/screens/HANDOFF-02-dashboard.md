# Handoff 02: Dashboard (29 Nov 2026)

Branch `claude/bench-v2-dashboard-d02cda` (worktree, cut from `proto/bench-v2`); the screen-1 chat merges it. Read `PLAN.md` first.

## What was built
- **`prototypes/bench-v2/js/app/dashboard.js`** (replaces the placeholder; route `dashboard`, `needsPlayer: true`). Design: canvas board `Lobby`, theme E · Midnight Glass. Blocks:
  - **Top bar** (`.dash-top`, still `.topbar` so `shell.spec.js` keeps passing): logo (desktop), nav, coin pill, your avatar + name, **Switch player** (`MosjesSave.logout()` → `#login`).
  - **Nav** (`.dnav`): Play (= this page), Decks (greyed "soon", no screen yet), Collection `#collection`, Shop `#store`, Vault `#slabs`. Real `<a href>` links. Phone: a fixed row of buttons along the bottom; desktop: inside the top bar.
  - **Battle hero**: art of **Gandoe The Destroyer** (`assets/mosje-art/gandoe-the-destroyer.jpg`), "Hi, <name>", "Klaar voor de strijd?", your deck (`deck.json` meta name, "Obby Crew") and your record (`stats`: "2 wins · 1 loss"). Buttons: **Play** (`data-do=play` → `#game`, the start screen where you pick a mode), **Vs bot** (`data-do=bot` → `#game/bot`, Player vs Bot straight away), **Change deck** (disabled, "soon").
  - **Tiles**: Decks ("Obby Crew · 30 cards", not a link), Collection ("3 / 25 cards" = distinct `deck.json` cards with count > 0), Slab Vault ("2 slabs" / "No slabs yet").
  - **Shop panel**: "Go to the shop" → `#store`; **packs to open** (sum of `packs`) with Open → `#packs`, or "No packs to open yet".
  - **Daily goals**: "Coming soon" chip + grey placeholder bars. No jobs, no coin amounts.
  - **Latest slab** (newest `slabs[].at`): card art, "Kannetje Melk · Grade 10" (a numeric `grade` shows as "Grade N", a text grade as-is) → `#slabs`.
- **`prototypes/bench-v2/css/screens/dashboard.css`**: all dashboard styles. The old placeholder rules (`.dash`, `.topbar`, `.dash-hero`, `.btn.big`) are **still in `css/shell.css`** (not moved); `.dash2` overrides them. Screen 1 may delete the `/* Placeholder dashboard */` block from `shell.css` except `.topbar` (still used) once this is merged.
- **`tests/proto-bench-v2/dashboard.spec.js`**: 4 tests. Phone (412×915, Pixel 8 Pro): new player sees zeros + coming soon + bottom nav, 44px targets, no sideways scroll, last block not hidden under the nav; saved progress shows and survives a reload; every link/button goes where it says (nav, tiles, shop, packs, slab, Play, Vs bot, Switch player). Desktop 1920×1080: nav in the top bar, hero left of the shop, tiles in one row under the hero, page exactly 1920×1080 (no scroll).
- **Style guide** (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH, version 10): new component **Dashboard** (README + preview with the desktop and phone layouts), row in the README components table, `lastChange`. Uploaded the Gandoe The Destroyer art as an asset (`/_blob/8fd7d04ba00ddc0d67d87ede25c336eb`). No new tokens.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- **Daily goals:** a box that says "coming soon"; no made-up jobs or coins.
- **Hero art:** "keep Gandoe for now, looks cool!" = the design's Gandoe The Destroyer art (not a card in the 25; decoration only).
- **Phone menu:** a row of buttons along the bottom.
- ~~Play = with a friend on this phone~~: hot-seat was dropped later the same day. New pick: **Play opens the game's start screen (pick a mode)**; **Vs bot** starts Player vs Bot at once.
- From the Store session (via screen 1): new players start with **500 coins** (`save.js` DEFAULTS, merged into this branch); there is a **free pack every week**, so the Shop panel says "Boosters, and a free pack every week, are in the shop." No prices on the dashboard.

## Other choices (mine, small)
- No "Daily Pack is ready / Claim" and no "Festival Booster · 250" in the Shop panel: those numbers belong to the Store chat. It just points to the shop and shows packs to open. Once Store has the Daily Pack, a "ready / claimed" line can read `daily.packClaimed`.
- Decks and Change deck are greyed "soon" (PLAN open question 4).
- The phone top bar has no blur: a blurred parent traps the fixed bottom nav inside it (found by the tests).

## Link with screen 4 (game link-up)
Vs bot goes to `#game/bot` (screen 4's link, branch `claude/bench-v2-game-link-de8201`). On this branch alone that hash is unknown and bounces back to the dashboard; it starts a game once screen 4 is merged. The test checks only the link target, so it passes before and after the merge. Wins and losses come from `stats`, which screen 4 fills.

## How to run and test
- Play: `npx http-server . -p 5510 -a 0.0.0.0 -c-1` from the repo root → `http://localhost:5510/prototypes/bench-v2/#dashboard`.
- Tests: `BENCH_PORT=5521 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` → 16 green (incl. the 4 dashboard tests). `SHOT_DIR=<folder>` saves `dash2-phone.png`, `dash2-phone-new.png`, `dash2-desktop.png`. `npm test` green (3783), `node --check` clean.

## Checklist (screen 2)
- [x] Questions asked and answered (AskUserQuestion, recommended option first).
- [x] Phone (412 px) and desktop (checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px (tested).
- [x] Only styles from `mosjes-ui.css` / the style guide; the new ones are in the style guide (component Dashboard).
- [x] Reachable from Login, goes on to Collection, Shop, Packs, Vault and the game (both sizes).
- [x] Local data loaded from the save (coins, collection, packs, slabs, stats); a reload keeps it. The dashboard writes nothing.
- [x] Playwright tests at phone and desktop size; all playtests pass; `npm test` passes; `node --check` clean.
- [x] One 1920×1080 and one phone screenshot sent to Gandalf.
- [x] Committed and pushed to its own branch (not `proto/bench-v2`), handoff written.

## Left / open
- Daily goals: which jobs and how many coins (Gandalf, later).
- Decks / Change deck: no screen yet (PLAN open question 4).
- Profile picture: the design shows a photo; we use initials (Login has no avatar pick).
- PLAN.md status row for screen 2 is not updated (I may not edit PLAN.md): screen-1 chat, please set it to "done 29 Nov" with this handoff.
