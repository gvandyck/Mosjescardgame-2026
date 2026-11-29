# Handoff 05 + 06: Store and Pack opening (29 Nov 2026)

Branch `claude/bench-v2-store-packs-65a656` (worktree, cut from `proto/bench-v2`). Read `PLAN.md` first. Screen-1 chat: merge this branch into `proto/bench-v2` when Gandalf says so (see "Needs a change elsewhere").

## Gandalf's decisions (29 Nov, AskUserQuestion)
- **Start coins: 500** for a new player.
- **One booster for now:** "Obby Crew Booster", any of the 25 `deck.json` cards. More boosters once all cards exist.
- **5 cards per pack:** 3 Common, 1 Uncommon, 1 Rare at the end ("now always a Mosje, but just a Rare").
- **Price: 100 coins, Buy 5 for 400** (one free).
- **Free pack: once per WEEK** (he toned down "daily"), a new one every Monday, a **small 3-card pack** (2 Common + 1 Uncommon or better).
- **Duplicates: keep them**, the count goes up (×2, ×3…).
- **Rarity per card:** he asked me to pick it "the way Pokémon does it". Pokémon-style tiers: ● Common, ◆ Uncommon, ★ Rare, ★ Holo Rare. Holo = 1 in 3 packs (like the old Pokémon sets).
  - Common (7): Physical / Digital / Creative Energy, Kannetje Melk, Kleine Taks, Rebouleh, Kan het?!
  - Uncommon (10): Ronald Kip, Dikke Jonko, Varkenspootjes, Te Hard Gaan, Bowie & Stormey, The Protector, Ff Haaltje Nemen, Gym, Arcade, Bank Chilling
  - Rare (4): Gandoe, Coert, Binti, Youri
  - Holo Rare (4): Jeffrey, Michelle, Alyssa, Ronald (the Mosjes with 100+ HP)
- Drop rates: last card of a booster Rare 67% / Holo Rare 33%; last card of the free pack Uncommon 75% / Rare 20% / Holo Rare 5%.
- No pity counter, no foil chance per card, no selling (not asked; the sketch had them).

## The numbers live in ONE file
`prototypes/bench-v2/data/packs.json` (start coins, rarity tiers, rarity per card, packs and their slot odds). After editing run `node prototypes/bench-v2/tools/make-packs-js.cjs` → `js/packs-data.js` (`window.MOSJES_PACKS`, works from `file://`). The tool checks that every deck card has a rarity and every slot's odds add up to 100.
**Collection and Slabs: read rarity with `MOSJES_PACKS.rarity[cardId]`** (→ `common|uncommon|rare|holo`) or `MosjesStore.rarityOf(cardId)` (→ `{id, name, symbol, rank}`), and use the `.rtag.r-<id>` tag + `--rar-*` colours from `css/screens/store.css`.

## What was built
- **`js/app/store.js`** → route `#store` + `window.MosjesStore` (all pack logic): `buy(packId, n)`, `claimFree()`, `freeReady(player)`, `open(packId)` (removes the pack, rolls, adds the cards to `collection`, all in one `changeMe`; returns `{packId, cards:[{id, rarity, isNew, count}]}`), `roll(packId)`, `rarityOf`, `pack`, `unopened`, `monday/nextMonday/day`, plus markup helpers `coins(n)`, `rarityTag(id)`, `packFace(pack)`. Tests can swap `MosjesStore.rng` and `MosjesStore.now`.
  - Screen: back, Shop + coins pill, "Earn coins by winning battles", the booster (pack face, Buy 1 pink / Buy 5 with "save 100", disabled with a reason when you can't pay), free pack box (Claim / "Next free pack: Monday 7 Dec"), unopened packs + Open, drop rates, the card list by rarity. Desktop: big booster left, the rest in a right column.
- **`js/app/packs.js`** → route `#packs` + `window.MosjesPacks` (`want(packId)` = which pack to show first; `ripMs`). Sealed (chips to pick when you own two kinds) → tap to rip (top strip flies off; the pack is opened and saved at that moment, so a reload never gives it twice) → card back glowing by rarity → tap flips → NEW or ×n + rarity tag; Holo Rare gets a light sweep and a rainbow burst → "Reveal all" → **Pack haul** (grid, dashed outline for new, Slab it panel for a holo → `#slabs`, To collection → `#collection`, Open another / Open your next pack / Back to the shop). No packs → "No packs to open" with To the shop / Back to the dashboard.
- Buying goes straight to `#packs`; Claim too. Bought and claimed packs wait in `packs` until opened.
- **Save fields used:** `coins`, `packs` (`obby-crew`, `free-weekly`), `collection`, `daily.packClaimed` (= the local date you claimed, `YYYY-MM-DD`; ready again when that is before this week's Monday). No new fields. `seen` is NOT touched (Collection owns the "new" outline).
- **Style guide** (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH, version 14): new components **Store** and **PackOpening** (README + preview), rarity tokens `--rar-common`, `--rar-uncommon`, `--rar-rare`, `--rar-holo`, `--rar-holo-sheen` (defined in `css/screens/store.css`), components table + lastChange updated.

## Needs a change elsewhere (asked the screen-1 chat by message)
- **`save.js`: DEFAULTS `coins` → 500** (Gandalf's start coins; `MOSJES_PACKS.startCoins`). Until then new players start with 0 and need a won game (or a test seed) to buy.
- **`index.html`: I added one line** (unavoidable: the data must load before the screens): `<script src="js/packs-data.js"></script>` right before `js/app/save.js`. Keep it when merging.
- `shell.spec.js` "placeholder routes load" clicks `#screen [data-do=home]` on `#store` and `#packs`: still works (the Store back button and the empty Packs screen both have it), but it is a placeholder test; screen 1 may want to drop store/packs from that loop.

## How to run and test
- Play: `npx http-server . -p 5510 -c-1` from the repo root → `http://localhost:5510/prototypes/bench-v2/#store`. To try it now: in the console `MosjesSave.changeMe(p => p.coins = 500)`.
- Tests: `BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` → **19 green** (my 7: `store.spec.js` data/odds check over 600 rolls, phone buy/disable/reload, weekly free pack with a fake clock, desktop layout; `packs.spec.js` phone rip → flip 5 lowest first → haul + saved + duplicates ×2/×3, holo + Slab it + two kinds of pack + empty state, desktop big pack/holo/haul in one row of 5). `SHOT_DIR=<folder>` saves screenshots. `npm test` green (3783). `node --check` clean.

## Checklist (screens 5 + 6)
- [x] Questions asked and answered (AskUserQuestion, recommended option first, 3 rounds).
- [x] Phone (390–430 px) and desktop (≥1100 px, checked at 1920×1080). No sideways scrolling; touch targets ≥ 44 px (tested).
- [x] Only styles from `mosjes-ui.css` / the style guide; the new ones are in the style guide (Store, PackOpening, rarity tokens).
- [x] Reachable: Store from any `#store` link (Dashboard's shop panel), Store → Packs → Collection / Shop / Slabs; back buttons on both. Works on both sizes.
- [x] Local data saved and loaded (via `MosjesSave.changeMe`); a reload keeps coins, packs and cards.
- [x] Playwright tests at phone and desktop size; all `tests/proto-bench-v2` specs pass on port 5524; `npm test` passes; `node --check` clean.
- [x] One 1920×1080 and one phone screenshot sent to Gandalf.
- [x] Committed and pushed to this screen's own branch (per "Working in parallel"), handoff written. PLAN.md's status table NOT edited (not mine to edit): screen-1 chat, please mark 5 and 6 done.

## Left / open
- Start coins depend on the `save.js` change above.
- More boosters (the sketch had Kroegavond / Festival / Gouden): Gandalf wants to decide that once all cards exist. Adding one = a new entry in `data/packs.json` `packs` + a booster panel per pack in `store.js` (it shows the first non-free pack now).
- The rarity split is my Pokémon-style pick; Gandalf may want to swap cards between tiers (edit `data/packs.json` only).
- Pity counter, holo-per-card foil chance and selling duplicates were in the sketch but not asked; not built.
- The holo shimmer is a moving light band on the card (no blur, per the style guide). Real foil look can come with the Slabs screen.
