# Bench v2: the screens around the game (login, dashboard, collection, store…)

> **30 Nov: all 7 screens are done and merged.** The current state (rarity, holo, the card design in progress) is in [`../STATUS.md`](../STATUS.md).

Started 29 Nov 2026. Branch `proto/bench-v2`, code in `prototypes/bench-v2/`. Each screen is built in its **own Claude Code chat**; chats talk through the handoff files in this folder (see "How chats hand over" at the end).

## Gandalf's decisions (29 Nov)
- **Order:** chronological, in the order a player meets the screens: Login → Dashboard → Collection → Game (exists) → Store → Pack opening → slabs.
- **Theme:** E · Midnight Glass (dark glass, Sora + DM Sans), the same look as the game.
- **Responsive:** every screen works on the phone (Pixel 8 Pro, 412 px) AND the desktop (1920×1080). Same breakpoint as the game: wide layout from 1100 px.
- **Style guide:** use the MOSJES Design System (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH) and `prototypes/bench-v2/css/mosjes-ui.css`. Any **new** style a screen needs (token, component) is **added to the style guide** too, so it stays the one source.
- **Data:** local only for now (saved in the browser per device, no login server). Firebase comes later, once all screens exist and the game, unpacking and collection work the way he wants.

## Designs that exist (canvas "Mosjes — Packs, Opening & Collection sketches", https://claude.ai/artifact/UW11RnyEi3uB8tsBtGzC4A)
| Screen | Board | Size | Note |
| --- | --- | --- | --- |
| Login | — | — | **No design.** |
| Dashboard / home | Lobby themes page, **E · Midnight Glass** (`LobbyGlass` → `Lobby` theme `glass`) | desktop 1280×800 | Top nav (Play, Decks, Collection, Shop, Vault), coins, avatar; Battle hero with Play / Vs bot / Change deck; tiles Decks, Collection, Slab Vault; Shop card with Daily Pack; Daily goals; latest slab. **No phone version.** |
| Collection + Slab Vault | `Collection` | phone 390 | Counts, featured slab, slab row, filter chips (All, Mosjes, Piecies, Places, Snelle, Missing), 3-column grid, "new" outline. No desktop version. |
| Game | — | both | Built (`prototypes/bench-v2/`). |
| Store | `Main` (1 · Shop) | phone 390 | Coins, Daily Pack claim, 3 boosters, drop rates, Buy 1 / Buy 5. Uses an older palette (Space Grotesk/Inter, #0E0B1F): restyle to Midnight Glass. No desktop version. |
| Pack opening | `Opening` | phone 390 | Sealed → tap to rip → flip cards lowest first, glow by rarity → Pack haul summary. |
| Slab detail + grading | `Slab` | phone 390 | Grade report (centering, corners, surface, print). |
| Slab reveal | `SlabReveal` | phone 390 | Pick a raw card → seal & grade (150 coins) → rolling grade → result. |
| Slab hero headers | `SlabHeroes` | desktop | Headers for new slabs, Midnight Glass. |

There's also a third canvas page (`#page-c71058556eba`) that isn't in the saved canvas yet.

## Open questions for Gandalf (ask with AskUserQuestion when you reach the screen; don't guess)
1. ~~**Login:**~~ answered 29 Nov: built from the style guide; name only, saved profiles per device, remembers the last player (see HANDOFF-01).
2. **Card pool:** the sketches show old 2.0 cards (Gandoe The Destroyer, Lucky Cóin, De Box, MP/Power). Bench v2 has only the 25 cards in `deck.json`. Collection and packs use **only `deck.json` cards** unless he says otherwise.
3. **Numbers that aren't in RULES.md:** coin prices, rewards per win, booster contents, drop rates, rarity per card, slab costs and grade odds. The sketch values are placeholders; ask him before using them as real numbers.
4. **Decks:** does "Change deck" / a deck builder belong in this track, and where in the order?

## Checklist per screen (copy it into that screen's handoff and tick it off)
- [ ] Questions for this screen asked and answered (AskUserQuestion, with a recommended option).
- [ ] Phone layout (390–430 px) and desktop layout (≥1100 px, checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px.
- [ ] Only styles from `mosjes-ui.css` / the style guide; every new style is also added to the style guide artifact (tokens, or a component with a README and preview).
- [ ] Reachable from the screen before it, and goes on to the next one (navigation works on both sizes).
- [ ] Local data saved and loaded (localStorage) where the screen needs it; a reload keeps it.
- [ ] Playwright test(s) in `tests/proto-bench-v2/` at phone and desktop size; all playtests pass; `npm test` passes; `node --check` is clean on the new files.
- [ ] One 1920×1080 screenshot and one phone screenshot sent to Gandalf.
- [ ] Committed and pushed to `proto/bench-v2` (never `main` or `obby-2.0`), handoff written.

## Build order and status
| # | Screen | Status | Handoff |
| --- | --- | --- | --- |
| 1 | Login (+ the app shell: router, local save, nav) | done 29 Nov | [HANDOFF-01-login.md](HANDOFF-01-login.md) |
| 2 | Dashboard | done 29 Nov | [HANDOFF-02-dashboard.md](HANDOFF-02-dashboard.md) |
| 3 | Collection (+ Slab Vault row, read-only at first) | done 29 Nov | [HANDOFF-03-collection.md](HANDOFF-03-collection.md) |
| 4 | Game: link it into the shell (Play / Vs bot from the dashboard, back after the end screen; coins for a win) | done 29 Nov | [HANDOFF-04-game-link.md](HANDOFF-04-game-link.md) |
| 5 | Store | done 29 Nov | [HANDOFF-05-06-store-packs.md](HANDOFF-05-06-store-packs.md) |
| 6 | Pack opening | done 29 Nov | [HANDOFF-05-06-store-packs.md](HANDOFF-05-06-store-packs.md) |
| 7 | Slab reveal + slab detail | done 29 Nov | [HANDOFF-07-slabs.md](HANDOFF-07-slabs.md) |

## Working in parallel (from 29 Nov, Gandalf: "start all screens at once")
Screens 2–7 are built at the same time, one chat each, each in its **own git worktree on its own branch** (cut from `proto/bench-v2`). The screen-1 chat merges the branches back into `proto/bench-v2` when Gandalf says so. To keep the chats out of each other's way:
- **Own files only.** Each screen has its own route file and stylesheet, already linked in `index.html`: `js/app/<route>.js` + `css/screens/<route>.css`, with routes `#dashboard` (2), `#collection` (3), `#store` + `#packs` (5 + 6, one chat), `#slabs` (7). Screen 4 (game link-up) owns `js/ui/*.js`, `js/app/boot.js` and `css/game.css`. Don't edit another screen's files, `index.html`, `save.js`, `router.js`, `shell.css` or this PLAN.md; if you need a change there, say so in your handoff (or message the screen-1 chat). New files of your own are fine (add a script tag to `index.html` only if you can't avoid it, and say so in the handoff).
- **Shared save.** Use `MosjesSave.me()` (read) and `MosjesSave.changeMe(fn)` (write) for the logged-in player. Shared fields (defaults in `save.js`): `coins`, `collection {cardId: count}`, `seen {cardId: true}`, `packs {packId: count}`, `slabs [{id, cardId, grade, at}]`, `stats {games, wins, losses}`, `daily {}`. Need another field? Add it under your own name (for example `store: {...}`) and list it in the handoff.
- **Who decides which numbers** (ask Gandalf once, only in that chat): starting coins, pack prices, Daily Pack, which boosters exist, cards per pack, card rarity and drop rates → **Store + Pack opening**; coins for a win or loss → **Game link-up**; which cards you start with, decks → **Collection**; slab cost and grade odds → **Slabs**. Other chats read the result from the save or use test data until it lands.
- **Questions** to Gandalf: only via AskUserQuestion, each question and option explained in plain words (what it means for the player, with an example, no jargon).
- **Tests:** your own `tests/proto-bench-v2/<route>.spec.js`, and run Playwright with your own port: `BENCH_PORT=<your port> npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` (Dashboard 5521, Collection 5522, Game link-up 5523, Store + Packs 5524, Slabs 5525).
- **Style guide:** add your own component folder; if the publish is refused because another chat saved first, read again and retry (the README components table and `design-system.json` are shared).
- **Handoff:** `HANDOFF-<nn>-<screen>.md` as usual, then push your branch (not `proto/bench-v2`).

## How chats hand over
- One chat per screen. When a chat finishes (or runs low on context), it writes `docs/proto-bench-v2/screens/HANDOFF-<nn>-<screen>.md`: what was built, the files, how to run and test it, decisions Gandalf made, what's left, and the open questions. Then it updates the status table above, commits and pushes.
- The next chat starts by reading this PLAN.md, the latest handoff, `docs/proto-bench-v2/HANDOFF.md` (game) and the style guide README.
- Gandalf starts each chat with: *"Read docs/proto-bench-v2/screens/PLAN.md and the latest handoff, then build screen <n>."*
