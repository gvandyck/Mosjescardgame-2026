# Handoff 07: Slab reveal + slab detail (the Slab Vault) (29 Nov 2026)

Branch `claude/bench-v2-slabs-2033bd` (own worktree, cut from `proto/bench-v2`; the screen-1 chat merges it). Read `PLAN.md` first.

## What was built
Everything is in `prototypes/bench-v2/js/app/slabs.js` + `css/screens/slabs.css` (no other files touched). Three routes, registered from `slabs.js` with `Shell.route` (no edit to `router.js`):

| Route | What |
| --- | --- |
| `#slabs` | **The vault.** Top bar (back to the dashboard, title, coins). Hero = your showcase slab (or "No slabs yet" + what a slab is). "Slab a card · 150 coins" with a hint when you can't (too few coins / no loose cards). Grid of every slab, newest first, the showcase marked. Desktop: hero text left, tilted slab right (like `SlabHeroes` hero 1). |
| `#slabs-grade` | **Slab a card** (canvas `SlabReveal`). Pick a loose card (grid with "×2 loose") → the seal panel shows the **Condition** guess for each copy (copy tabs, a close-up of that copy, "Looks like a 7–9", four meters with clues) and why the button is off → **Seal & grade · 400 coins** for the copy you picked → the slab drops in with "?" and the number flickers ~1.8 s → result: grade, word (GEM MINT, MINT, NM-MT…), a headline ("GEM MINT 10!", "Mint 9. So close.", "Solid 8.", "Rough one: 5."), which score set the grade, and "Put in vault" / "Slab another". A 10 adds a spinning rainbow burst. Desktop: pick grid left, seal panel in a 360 px column right. |
| `#slab` | **One slab** (canvas `Slab`). Big slab + cert number, name, grade, the **grade report** (Centering, Corners, Surface, Print; the lowest is marked because it is the grade), "Make it my showcase" / "Your showcase slab", and "How grading works" (opens a short explainer). Desktop: slab left, report right; fits 1920×1080 without scrolling. |

**The slab** (`.mslab`): a clear plastic case (faint glass sheen, white edge), a white grading label (MOSJES GRADING, name · epithet, cert, grade + word) and the card inside drawn with `MosjesCards.renderCard`. Only the card is foil (a drifting holo tint + a light sweep). A glow around the case grows with the grade: 10 rainbow, 9 gold, 7–8 soft, 6 and lower none. "Reduce motion" turns the animations off.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- **Price: 400 coins** (first answer was 150, asked again once we knew packs cost 100 and you start with 500). Grading = sending your card off to be graded, like real life, so it is expensive.
- **Look before you send:** each copy you own looks different. Before paying you see your own guess: clues per part (off-centre picture, scratches, soft corners, print specks), a meter + percentage band per part, and a range like "looks like a 7–9" that always holds the real grade. You pick which copy to send. He wants this guess in the **Collection's card viewer** too (tap a card → see it in full + the guess).
- **The copy leaves your loose cards** (`collection[cardId]` − 1; at 0 the key is removed).
- **Grades 1–10, a 10 is rare** (the sketch's table): out of 100, 10 → 4, 9 → 16, 8 → 30, 7 → 28, 6 → 12, 5 → 6, 4 → 3, 3 → 1. Grades 1–2 never come out.
- **No limit** on slabs.
- **The grade is secret from the moment a copy is yours**; slabbing reveals it (not rolled at sealing).
- **The case is clear plastic.** In his words: the card is the only foil/shiny thing, like real life; a glow/drop shadow around the case is fine.
- **Grade = the lowest of the four scores** (centering, corners, surface, print).
- **"Feature in vault" = pin one showcase slab** (shows big in the vault; Collection and Dashboard can show it too). The first slab becomes the showcase until he picks another.

## Save fields (all via `MosjesSave.changeMe`)
- `coins` − 150 per slab; `collection` − 1 copy.
- `slabs`: `[{ id, cardId, grade, at, scores: { centering, corners, surface, print }, cert }]` (**new:** `scores`, `cert` = running cert number).
- **New field `slabVault`**: `{ featured: slabId|null, open: slabId|null, cert: lastCertNumber, hidden: { cardId: [scores, …] } }`. `hidden` holds the secret report of every loose copy. The slab screen gives every loose copy its report the first time it sees it (`syncHidden`), and trims it when copies disappear; the player can't tell this from "rolled at pull". The slab is saved the moment you tap Seal (before the animation), so a reload can't re-roll it.

## API for other screens (`window.MosjesSlabs`)
- **Open one slab's detail: `MosjesSlabs.open(slab.id)`** (remembers it in `slabVault.open`, goes to `#slab`). Collection's slab row and the Dashboard's latest-slab tile should call this; a plain `Shell.go('slabs')` opens the vault.
- **Collection's card viewer: `MosjesSlabs.mountCondition(el, cardId)`** fills `el` with the Condition block (copy tabs, close-up, range, meters, clues and **Send this copy to grading · 400 coins**) and handles its own taps; Send opens `#slabs-grade` with that card and copy already picked (`MosjesSlabs.gradeCopy(cardId, copy)`). Styles are global in `slabs.css` (`.cond*`).
- `MosjesSlabs.featured()` → the showcase slab (or the newest), or null.
- `MosjesSlabs.syncHidden()` → optional for Pack opening, right after adding pulled cards, so the secret grade is literally made at the pull.
- Also: `seal(cardId, copy)` → `{ slab }` or `{ error }`, `condition(scores)`, `guessRange(scores)`, `rollGrade(rng)`, `rollScores(rng)`, `gradeOf(scores)`, `COST`, `ODDS`, `LABEL`.

## Things the merge must know
- **Class clash avoided:** Collection (screen 3) has its own small `.slab`, `.slab-label`, `.rainbow` in `collection.css`. Mine are `.mslab`, `.mslab-label`, `.mslab-well`, `.foil`, `.slab-rainbow`, and every other rule is scoped under `.slabs-page` / `.slab-bar`, so both screens work side by side. Collection draws its case dark with a pink border for a 10; Gandalf's ruling here is a **clear** case. I told the Collection chat (message + note in the shared notes folder); if its row still looks different at merge time, it can reuse `.mslab`.
- `shell.spec.js` still passes: the vault's back button is `data-do="home"` like the old placeholder.
- Routes `slabs-grade` and `slab` are new names (no clash with other routes I know of).

## How to run and test
- Play: `npx http-server . -p 5510 -c-1` from the repo root → `http://localhost:5510/prototypes/bench-v2/#slabs`. To try it before Store/Packs land, in the console: `MosjesSave.changeMe(p => { p.coins = 1000; p.collection = { 'gandoe-cloude-wizard': 3, 'kannetje-melk': 2 }; })`, then reload.
- Tests: `BENCH_PORT=5525 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` → **17 green** (7 playtests, 5 shell, 5 in `slabs.spec.js`: the Collection hook (`mountCondition` → Send → that copy graded); phone 412 px full flow with a seeded secret grade + reload; rules (too few coins, last copy, a 10, showcase swap, unknown slab → vault); the odds and that the guessed range always holds the grade, over 20,000 rolls; desktop 1920×1080 layouts with no scrolling). `SHOT_DIR=<folder>` saves screenshots.
- `npm test` green (3783). `node --check` clean.

## Checklist (screen 7)
- [x] Questions asked and answered (AskUserQuestion, 2 rounds, recommended option first).
- [x] Phone (412 px) and desktop (≥1100 px, checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px (tested).
- [x] Only styles from `mosjes-ui.css` / the style guide; the new ones are in the style guide (components **Slab** and **SlabReveal**, version 12, with README + preview; tokens `--slab-label`, `--slab-case`, `--slab-rainbow`, `--slab-glow-10/9/7` defined in `slabs.css`).
- [x] Reachable (`#slabs` from the dashboard / Collection; `MosjesSlabs.open(id)` for one slab) and goes back to the dashboard; vault → grade → result → vault → detail → vault on both sizes.
- [x] Local data saved and loaded; a reload keeps slabs, coins, the showcase and the open slab.
- [x] Playwright tests at phone and desktop size; all `tests/proto-bench-v2` specs pass on port 5525; `npm test` passes; `node --check` clean.
- [x] One 1920×1080 and one phone screenshot sent to Gandalf.
- [x] Committed and pushed to my branch (not `proto/bench-v2`), handoff written. PLAN.md's status table is for the screen-1 chat to update at merge.

## Left / open
- **Collection must add the guess to its card viewer** (Gandalf's wish): one call, `MosjesSlabs.mountCondition(box, cardId)`, guarded with `window.MosjesSlabs &&`. I messaged that chat.
- Rarity (Store branch, `window.MOSJES_PACKS.rarity`) isn't used here: the case is clear and the glow follows the grade.
- **Nothing links here yet from the real dashboard/collection in this branch**: those screens are other branches; they should call `MosjesSlabs.open(id)` / `Shell.go('slabs')`.
- **No rarity yet:** the sketch coloured the case by stars; there are no stars in `deck.json`, and the case is clear anyway. If rarity arrives, the glow could also grow with rarity (ask Gandalf).
- **Selling / breaking open a slab** isn't asked or built.
- The canvas `SlabHeroes` hero 2 ("3 new on the shelf") and hero 3 ("The chase", a shop banner) aren't built; they fit the Dashboard or Store if Gandalf wants them.
