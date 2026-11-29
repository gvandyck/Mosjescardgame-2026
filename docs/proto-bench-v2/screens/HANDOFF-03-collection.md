# Handoff 03: Collection + Slab Vault row (29 Nov 2026)

Branch `claude/bench-v2-collection-f25c6a` (worktree, cut from `proto/bench-v2`). Read `PLAN.md` first. The screen-1 chat merges it into `proto/bench-v2`.

## What was built
- **`#collection`** (`prototypes/bench-v2/js/app/collection.js`, `needsPlayer: true`), replacing the placeholder. Design: canvas board `Collection` (phone 390); the desktop layout is new.
  - Top bar: "‹ Dashboard" (→ `#dashboard`), title, "Shop" (→ `#store`).
  - Counts: "Cards collected X / 25" (different cards owned out of `deck.json`) with a mint meter; "Gem Mint 10s" (slabs with grade 10, rainbow number) + "N slabs in your vault".
  - **Slab Vault** (read-only): the **showcase** slab big (the one the player picked: `MosjesSlabs.featured()` from the Slabs screen, else `slabVault.featured`, else the first slab made), the rest in a sideways row (best grade first), and a dashed "Slab a raw card" tile. The case is **clear plastic** (Gandalf, via the Slabs chat): only the card is shiny, a glow around the case grows with the grade, a 10 glows rainbow. Tapping a slab calls `MosjesSlabs.open(id)` (falls back to `#slabs` if the Slabs code isn't there); the dashed tile goes to `#slabs-grade` (`#slabs` without it). Empty vault: a hint + the dashed tile. Slabs whose `cardId` isn't in `deck.json` are skipped.
  - Filter chips: All, Mosjes, Piecies, Places, Snelle, **Energy** (Gandalf added it: 3 Basic + 4 Special), Missing. "Missing" with nothing missing says "you have every card".
  - Grid: only `deck.json` cards, in `deck.json` order, drawn with `MosjesCards.renderCard`; 3 columns on the phone, auto-fill (6 at 1920) on desktop. "×N" count badge. Cards you don't own: a "?" slot with the card number (#01–#25 = its place in `deck.json`). **New** = dashed outline for cards you own but haven't `seen`; opening Collection marks them seen (the outline stays for that visit).
  - Tap a card → big card viewer ("You own 3 copies · #09"), Close / Escape / tap outside.
  - **Grade guess in the viewer** (Gandalf, via the Slabs chat): when the Slabs code is loaded, the viewer calls `MosjesSlabs.mountCondition(box, cardId)` and shows its Condition block (a tab per copy, close-up, "looks like a 7–9", four meters with clues, "Send this copy to grading · 400 coins"); it handles its own taps. Under the card on the phone, beside it on desktop; the scrim turns near-solid then so the text stays readable. Without the Slabs code the viewer is just the card. Checked with the Slabs branch (4d4ef74) swapped in, phone + 1920×1080; the spec checks the block whenever `mountCondition` exists, so it covers it after the merge.
  - Desktop (≥1100 px): counts + vault in a sticky left column (420 px), chips + grid on the right; checked at 1920×1080.
- **Starter deck:** `window.MosjesCollection.giveStarter()` gives a player the starter deck once: adds every `deck.json` card with its copies to `collection` (30 cards), marks them `seen` and sets **`starterDeck: { name, at }`** on the player (new save field, owned by Collection). Collection calls it on open; it's a no-op the second time. It is additive, so a pack opened before the first visit isn't lost.
- `css/screens/collection.css`: every new style (meter, rainbow, vault band, slab case + grading label, chips `.on`, grid cell, count badge, new outline, missing slot, viewer). `.bar` was avoided because `game.css` already uses it.
- **Style guide** (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH, version 8): new component **Collection** (README + preview); components table in `project/README.md` updated. No new tokens. The rainbow gradient (grade 10 only) and the pink case for a 10 come from the sketch.

## Gandalf's decisions (29 Nov, AskUserQuestion)
- **Starting cards:** "you will get 1 starter deck (whichever we decide later) and that's it. The start deck is given and that will be your collection." For now that is the one 30-card deck in `deck.json`.
- **"No 10-graded cards drop in the start deck, ever."** → for the **Slabs** chat (grade odds). Collection doesn't track which copy came from where; Slabs can use `starterDeck` or its own field.
- **Decks / Change deck / deck builder:** not now, later (its own screen). PLAN open question 4 is answered.
- **Energy filter chip:** yes, added.
- Rarity: decided by the Store + Packs chat (Common / Uncommon / Rare / Holo Rare). Collection shows it **as text only** (in the card viewer, and on the slab label) from `window.MOSJES_PACKS.rarity[cardId]` (`js/packs-data.js`, comes with the Store branch); without that file nothing is shown. The test uses test data. The value is printed as it is stored, so it should be the display name ("Holo Rare"); if packs-data stores keys like `holo`, map them in `rarity()` in collection.js.

## How to run and test
- Play: `npx http-server . -p 5510 -c-1` from the repo root → `http://localhost:5510/prototypes/bench-v2/#collection`.
- Tests: `BENCH_PORT=5532 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection.spec` → 4 green (phone: starter deck once, counts, every chip, Missing, new outline, viewer, back, touch targets ≥ 44 px, no sideways scroll; phone: vault with test slabs, featured = best, tap → `#slabs`, Shop → `#store`; desktop 1920×1080: two columns, ≥ 5 grid columns, viewer fits, Escape; no player → Login). `SHOT_DIR=<folder>` saves screenshots.
  - **Port note:** 5522 (the planned Collection port) is taken on this PC by an unrelated program (`RGSUpdater.exe`), so I used **5532**. Pass `collection.spec`, not `collection`: the worktree folder name contains "collection", so the short filter runs every spec.
- All of `tests/proto-bench-v2` (16 specs) pass on 5532; `npm test` green (3783); `node --check` clean.

## Checklist (screen 3)
- [x] Questions asked and answered (AskUserQuestion, recommended option first).
- [x] Phone (390–430 px) and desktop (≥1100 px, checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px (tested).
- [x] Only styles from `mosjes-ui.css` / the style guide; the new ones are in the style guide (component Collection).
- [x] Reachable from the dashboard (`#collection`; the Dashboard chat adds the tile/button) and goes on: back to `#dashboard`, Shop → `#store`, slabs → `#slabs`.
- [x] Local data saved and loaded: starter deck, `seen`; a reload keeps it.
- [x] Playwright tests at phone and desktop size; all playtests pass; `npm test` passes; `node --check` clean.
- [x] One 1920×1080 and one phone screenshot sent to Gandalf.
- [x] Committed and pushed to **this chat's branch** (per the parallel rules, not `proto/bench-v2`), handoff written. PLAN.md status table not edited (screen-1 chat owns it).

## Left / open
- **Which starter deck** is "decided later" by Gandalf; when there are several, `giveStarter` should take a deck id (today it uses all of `deck.json`).
- **Login could give the starter deck** right when a player is made (call `MosjesCollection.giveStarter()` after `MosjesSave.create`), so the Store/Packs and Dashboard see it before Collection is ever opened. That's `login.js` (screen-1 chat); until then Collection gives it on first open.
- **Rarity look:** only text now. A rarity colour/glow on grid cards or a rarity filter is a design call for Gandalf (reuse whatever Pack opening uses for its rarity glow).
- Card numbers (#01–#25) are just the `deck.json` order, not a real set number.
