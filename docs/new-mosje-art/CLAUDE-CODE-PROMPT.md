Put the new card art from today into the live 2.0 game (bench v2) and deploy it to the server, together with any of your own finished work that is waiting to go live.

## Read first
1. `CLAUDE.md` (the rules: branches, checks, stop and ask when in doubt)
2. `docs/new-mosje-art/HANDOFF.md`: 4 Mosjes get art, and 2 NEW draft Mosjes (Aad, The Master Key; Chris, Widestance) get added with art
3. `docs/new-card-art/HANDOFF.md`: 4 Piecies get art (Hawaiishirt, Dumbbells, Shhh popo komt!, Laat me chillen!)

The art files are in those two folders. Both handoffs say exactly where each file goes, which card it belongs to and a starting `artPos`.

## Step 1 — Back up first (before you change anything)
The branch checked out now (`docs/frontend-aesthetics`) holds art from 1–2 Dec (Mouse, Protein Shake, Koksmes, Texas Pizza, Super Saiyan Mos and more) and has **never been pushed**. Commit what's uncommitted there (docs and art only, no `.claude/settings.local.json` or other local or secret files) and push it to GitHub as a backup. Don't merge it anywhere yet.

## Step 2 — Find where the live game comes from
The live page is `https://eightytwenty.nl/Mosjescardgame/prototypes/bench-v2/`. It loads `MOSJES_DECK` with **71 cards**.
Find the branch or worktree whose `prototypes/bench-v2/data/deck.json` matches that: 71 cards, including "Flow Fighter", "FPS Coert", "Healing Spirit" and "Flightsim Coert". The main folder's branch has an old 30-card deck, so it is NOT that one. Look through the `claude/bench-v2-*` and `feature/bench-*` branches and the worktrees under `.claude/worktrees/` and `C:/tmp/`.
**If it isn't clear which one is live, or the live server has files that no branch has: stop and tell me what you found. Don't guess.**

## Step 3 — Gather what goes live
On a new branch from the live source (for example `release/art-5-dec`):
- Everything in the two handoffs (10 art links + 2 new draft Mosjes)
- Your own work that is **finished and tested** but not live yet. First give me a short list of what that is (branch, what it does, whether its tests pass) and **wait for my OK** before you include it. Leave anything half-done out.

## Step 4 — Check
- The checks from `CLAUDE.md` (`node --check …`, `npm test`): all green
- Open the game in a browser (Playwright is fine) and look at every card that got new art: in the hand, on the field and in the popup. The face mustn't be hidden by the name bar or the text box; adjust `artPos` where needed.
- The new draft Mosjes must actually work in a game, including their attacks. Effects that need new engine code: reuse code from an existing card that does the same, or write it with a test. Ask me before you invent a new mechanic.

## Step 5 — Deploy to the FTP server
- Server: `ftp.eightytwenty.nl`, folder `/domains/eightytwenty.nl/public_html/Mosjescardgame/`. I have it open in FileZilla.
- Use the deploy method the repo already uses (look for a deploy script or notes in `.planning/` or `docs/`). If there isn't one, or it needs the FTP password: **ask me**. Never write the password into the repo, a file or a commit.
- Before uploading, show me the exact list of files that will be uploaded or overwritten, and wait for my OK.
- Upload only the changed files: art under `assets/mosje-art/` and `assets/piecie-art/`, the changed deck and engine files, and bump the cache version (`?v=`) so phones load the new data.
- Delete nothing on the server.

## Step 6 — Confirm live
On the live page, `MOSJES_DECK` should have **73 cards: 58 with art, 15 without**, and every `art` path should load (no 404s). Then give me a short report: what went live, which branch it's on, and what's still open (for example the Full Combo dice question in the Mosje handoff).

Don't merge into `main`. Work on branches only.
