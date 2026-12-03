# Bench v2: where development stands (30 Nov 2026, end of day)

> **3 Dec, Auto battle (branch `feature/bench-autobattle`, from `feature/bench-firebase`; Gandalf's answers):** a lobby button **Auto battle** (`#autobattle`). Your built deck fights a friend's deck or one of the two starter decks; the bot plays both sides on the board (Bot vs Bot speeds) and **Skip to the result** finishes it at once. Opponents: a list (friends' decks with their win/loss record, then the starter decks) plus **Random opponent**. **Win 30 coins, loss or draw 5**, free; only the first **10 fights a day** pay (`p.daily.auto`). A fight stops after **30 turns each: more Knock Outs wins**, same number is a draw (engine `tieBreak: 'ko'`). Your cards **wear** like in Vs bot. Your latest playable deck goes online on every lobby visit: Firestore `benchDecks/{uid}` (rules: only you write it; a friend may only add exactly 1 to your wins or losses; no coins for the defender). `?local`: the other players on the device are the friends. No leaderboard (Gandalf: not now). Code: `js/app/autobattle*.js`, `css/screens/autobattle.css`; tests: `autobattle.test.ts`, `autobattle.spec.js`, `cloud/autobattle-rules.cloud.mjs`.

> **2 Dec, Slab Market (branch `feat/slab-market`, from `feature/bench-firebase`; not merged, not deployed):** a Market tab in the lobby. Live prices per card, grade and finish that move with **Heat** (sales push a card, its friend's other cards, its type and the counter type; recovery every hour, a daily wobble, a meta bonus for winning decks, Trending ×1.5). You can **quick sell** a slab to the Market (90% of the live price), **list** it for players (own price, min 50, 1/3/7 days; a listed slab is locked), buy from the Market, take one of the 3 **Weekly Deals** (every Monday 00:00 Amsterdam) and accept or decline 1–2 **Trade offers** a week. Sell sheet from the slab page ("Sell this slab"); a **Grade check** on the Condition panel shows the average sale of the guessed range next to the 400 coins. **Half grades** (Gandalf's pick via me: the Market rule): grade = the worst part, +0.5 if the other three are all higher; pulls stay 7+ (the 7–10 rows of the plan's odds table, so a 10 is ~7.7 in 100); existing slabs keep their grade. Drop levels: ● Common → Common, ◆ Uncommon → Rare, ★ Rare → Chase. Phase A only: `LocalMarketService` runs in the browser with its own clock, per device (coins and slabs change in the normal save). Every number is in `js/market/config.js`. Dev panel (`?dev` or godmode): +6 h, +1 day, next Monday, start Trending, bots on/off. Online later: `docs/slab-market/SERVER.md`. Code: `js/market/`, `js/app/market*.js`, `js/app/confirm.js`, `css/screens/market.css`; tests: `market.test.ts`, `market.spec.js`. Plan: `docs/slab-market/PLAN.md`.
>
> **2 Dec, condition v2 (Gandalf: "less dramatic"):** a perfect card is a 10; every flaw costs 1 point (a bit off-centre, a dinged corner, a crease, a paint scrape), so a 9 has exactly one flaw. Part score = 10 − its flaws, grade = 10 − all flaws. Flaws tend to pile up on one part. Pull odds unchanged (7+, about 6 in 100 a 10). Old copies and slabs are converted once and keep their grade. Each flaw is one clear mark on the card (look v3). The Condition block has no clue texts or % any more, only rough meters plus "looks like a 7–9", so you look at the card. A wear hit is now always −1 grade. "Slab it" after a pack opens Slab a card with that pulled copy picked. Code: `js/app/copies.js`, `js/mosjes-cards.js`, `css/condition.css`, `js/app/slabs.js`.
>
> **2 Dec, deck-builder (Gandalf):** one deck per player, built from your own loose copies, edited in the Collection (**Edit deck**; the dashboard's Decks tile and Edit deck button go straight there). Any size, at least 1 Mosje; max 2 of each card unless the card prints its own max (Kannetje Melk 4, Nog Niet Klaar 1, The Protector 1); Basic Energy: as many as you own. Adding a card puts in your most worn copy; tap the card to swap in another copy (the viewer's Condition block marks deck copies). Your starter deck is where it starts (old saves get it once). Player vs Bot plays your deck; if it can't be played, the dashboard says why and offers "Fix my deck" or "Play with a random deck". Wear now hits the deck copies. Slabbing a deck copy takes it out of the deck (the viewer warns you). Plan: `DECK-BUILDER-PLAN.md`; code: `js/app/deck.js` (rules), `js/app/deck-ui.js`, `css/screens/deck.css`; test: `deck.spec.js`. The save has a new field `deck` (allowed in `firestore.rules`, live with the next deploy).
>
> **2 Dec, card wear (Gandalf):** pulled cards (packs and starter decks) are always a 7 or better (10s still about 6 in 100). Every card of yours that goes onto the table in Player vs Bot or hot-seat (also with a Random deck, for cards you own) has a 1 in 10 chance to lose 1 point on one part after the match; cards you did not play keep their condition. Since the deck-builder, the copies in your deck play (before: your most worn loose copy). The end screen lists the wear. Code: `js/app/wear.js`; test: `wear.spec.js`.
>
> **2 Dec (branch `feature/bench-firebase`):** all **71 cards** of `card-list-for-design.md` are coded (46 new: 13 Mosjes, 2 Special Energy, 20 Piecies, 6 Snelle, 5 Places), with the bot playing them. The new rules engine runs attacks and Piecies step by step (`s.flow`), so Snelle can answer at the right moment (attack, Piecie, dice, lethal, damaged, KO); DJ 80/20 rerolls dice. `deck.json` is now the card pool plus `decks` (old Obby Crew, and the two starter decks **Sterke Jongens** and **Gamekamer**, per `starter-decks.md`). **New players pick one starter deck** right after sign-up (`#starter`, for good); its 30 cards go into the collection, the rest come from packs. You play your own deck; the bot plays the other one. Cards without art show the type colour + "Art coming". Tests: `tests/proto-bench-v2/engine-cards.test.ts` (one check per new card + 60 starter-deck bot games); soak with `node prototypes/bench-v2/tools/soak.cjs N [deckA deckB | random]`. **Balanced 2 Dec** (was 79% Sterke Jongens; Gandalf: boost Gamekamer + weaken Sterke Jongens a bit, aim for even): Gamekamer Mosjes +20 HP and +20 damage (Coert, Cless, Jeffrey, Binti, Chris; Stepchart unchanged), Michelle Ironman 40→30, Alyssa Charge! 50→40, Gandoe 130→110 HP. Now Gamekamer 507 vs 493 in 1000 bot games.
>
> **2 Dec, random deck (Gandalf's idea):** the game's start screen has **Deck: My deck / Random deck**. With Random, you *and* the bot each get their own random deck from all 71 cards, also cards you don't own. Random but playable, built like the starters: 2 types, 6 Mosjes (4 + 2), 8 + 3 Basic Energy of those types, 2 Special Energy, 7 Piecies, 2 Snelle, 2 Places, every card once. The deck comes from the game seed, so a seed replays it. Player vs Bot games with a random deck count for coins and wins as normal. Code: `js/engine/random-deck.js`; tests: `random-deck.test.ts`, `random-deck.spec.js`.
>
> **2 Dec, rulings made in code (Gandalf can overrule):** Even Prepjes takes Ronald Kip first, else Kannetje Melk (and their attach effects trigger). Vol Gas / Dubbel of Niks discard the Energy the player needs least, automatically. Old accounts (a starter deck without an id) also get the picker and keep their cards.

> **1 Dec:** all four steps of the new card design are done on branch `ui/card-face-final` (pushed, not merged into `proto/bench-v2` yet: Gandalf's call). Details: `docs/design/card-face-final/BUILD-DECISIONS.md`. Firebase is being planned in a side chat (`docs/proto-bench-v2/FIREBASE-PLAN.md` when it lands).

**Read this first.** It's the current state of the prototype. `HANDOFF.md` (28 Nov: engine, bot, game screen) and `screens/PLAN.md` (29 Nov: the screens around the game) are history plus detail.

Branch **`proto/bench-v2`**, pushed. Head on 30 Nov: `652699b`. Code in `prototypes/bench-v2/`. Never commit to `main` or `obby-2.0`. Nothing here is deployed: it runs locally (`npx http-server . -p 5510 -c-1` from the repo root → http://localhost:5510/prototypes/bench-v2/; on the phone through `adb reverse tcp:5510 tcp:5510` or Wi-Fi).

## What's built and working

| Part | State | Where |
| --- | --- | --- |
| Rules engine + bot | Done; 30-card Obby Crew deck | `js/engine/`, `js/bot.js`, `data/deck.json` |
| Game screen | Done on phone and desktop. Desktop at ≥ 1100 px: the board plus a side panel (actions + log). Attacks also start from the Mosje's inspect sheet. "Copy for Claude" debug report in the log sheet and the menu. Pop-ups wait for a tap (menu: *Pop-ups → Close by themselves*). | `js/ui/`, `css/game.css` |
| Login, Dashboard, Collection, Store, Pack opening, Slabs | All 7 screens done, phone + desktop, local save (localStorage `mosjes.benchv2.save`) | `js/app/`, `css/screens/` |
| Holo inspect | Cards and slabs tilt toward the pointer, with glare; **holo copies** get a rainbow foil that also shines at rest (drift, sweep, glints) | `js/holo.js`, `css/holo.css` |
| Eclipse booster | Drag-to-rip opening with a tear effect; the card back | `js/app/rip.js`, `js/eclipse/`, `css/eclipse.css`, `img/` |
| Playtest godmode | `?godmode` in the URL: 9999 coins and the free pack always ready (`?godmode=0` turns it off) | `js/app/godmode.js` |

### Rarity and holo (decided by Gandalf, 30 Nov)
- **Three rarities:** ● Common (the 3 Basic Energies, Kannetje Melk, Kleine Taks, Rebouleh, Kan het?!), ◆ Uncommon (Ronald Kip, Dikke Jonko, Varkenspootjes, Te Hard Gaan, Bowie & Stormey, The Protector, Ff Haaltje Nemen, Gym, Arcade, Bank Chilling), ★ Rare (the 8 Mosjes).
- **Finishes, not rarities:** any card can be Normal, ✦ Holo or ✦ Confetti. Since save v2 (`ui/card-face-final`) every owned copy is `{ finish, scores }` in `copies {cardId: [...]}`, with `collection` kept as the count; a slab remembers its `finish`.
- **Booster (5 cards, lowest first):** C, C, C, then 50% C / 50% U, then 50% U / 50% R; the last card can be Confetti (1%) or Holo (20%). **Free weekly pack:** 3 cards, the last one 75% U / 25% R, Confetti 1%, Holo 5%. (Values on `ui/card-face-final`; `proto/bench-v2` still has the older 33% holo.)
- Source of the numbers: `data/packs.json`. After editing it, run `node prototypes/bench-v2/tools/make-packs-js.cjs` (it writes `js/packs-data.js` and checks the numbers).
- **Where rarity shows today:** only *around* the card. Face-down Rares glow soft gold and holo copies white/pastel in the pack reveal. Each revealed card gets a tag under it (NEW, and ● / ◆ / ★, or just "✦ Holo" for a holo copy). The Store shows drop rates. The Collection shows the rarity in the viewer and "×n · ✦m" on the grid. **The card face itself shows no rarity yet.**

## In progress: building the final card design (from 30 Nov)
The design is signed off: `docs/design/card-face-final/` (start with `HANDOFF.md`, then **`BUILD-DECISIONS.md`**: Gandalf's answers and the progress per step). Work happens on branch **`ui/card-face-final`** (cut from `proto/bench-v2`, head `e469512`). Steps: card face (done) → finishes Holo/Confetti + a save per copy (done) → Eclipse pack in black + Obby red (done) → slabs with condition and the Obby grail (done). The section below is how it started; where it differs, `docs/design/card-face-final/` wins.

### Before the design was signed off
Gandalf is working out how rarity (and holo) shows **on the card face**, in Claude Design. The canvas: https://claude.ai/artifact/Fb5pHL147e1k2Uf2ATYBHf (the brief, the current cards, and the MOSJES Design System). The written brief is `design-brief-rarity.md`. **Nothing has been built for it yet;** the code waits for his final design.

### When the final design arrives: what it must not break
The card is drawn in **one place**, and everything else builds on its markup. Change these with care, and run the full test batch after:

1. **The renderer:** `prototypes/bench-v2/js/mosjes-cards.js`, with `MosjesCards.renderCard(card, opts)` for cards and `renderTile(card, state)` for board tiles. Its styles are in `prototypes/bench-v2/css/mosjes-ui.css`. The copies of those two files in `docs/proto-bench-v2/` are the 28 Nov reference and are not loaded by the game. Change the `prototypes/` copies, and copy the result back to `docs/` (keeping the font paths).
2. **Holo relies on three strings in the card HTML** (`js/holo.js`, `layers()`):
   - the card starts with `<article class="mc …`, and the foil adds `hl-foil` there;
   - the art window is `<div class="art"><img …>` (or `<div class="waves"></div>`), and the foil layers go right after it;
   - the card ends with `</article>`, and the glare goes just before it.

   Keep these, or update `layers()` at the same time.
3. **Class names other files style:** `.mc`, the kind classes `k-mosje / k-piecie / k-place / k-snelle / k-basic / k-special`, `t-<Type>`, `.art`, `.draft`, and `--cw` (card width). They're used in `css/holo.css`, `css/game.css`, `css/screens/*.css` and `css/eclipse.css`.
4. **Rarity data is in `data/packs.json`** (`rarity {cardId: tier}` and `rarities` with symbol and rank), not in `deck.json`. `MosjesStore.rarityOf(id)` reads it. A rarity mark on the card needs the renderer to get that tier, for example as `opts.rarity` (`renderCard` has no `opts.rarity` yet) or by reading `MosjesStore`; don't copy the list into `deck.json` a second time.
5. **Where cards are drawn:**
   - the game: hand, inspect sheets and pile viewers (`js/ui/`), and board tiles through `renderTile`;
   - Collection (`js/app/collection.js`), pack reveal (`js/app/reveal.js` + `packs.js`), Slabs (`js/app/slabs.js`) and Login (`js/app/login.js`).

   The mark has to work in all of them, at hand size on the phone (88 px wide) and on board tiles (132–150 px).
6. **Style guide:** new tokens or components also go into the MOSJES Design System (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH), so it stays the one source.
7. **Tests that look at cards:** `tests/proto-bench-v2/holo.spec.js`, `packs.spec.js`, `collection.spec.js`, `slabs.spec.js`, `store.spec.js`. Run them all: `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs`, plus `npx vitest run tests/proto-bench-v2`.

## Open, parked by Gandalf ("later")
- **A Bot vs Bot game can run forever.** One random seed reached turn 3926 with both decks empty and no KO. This needs a ruling: does running out of cards lose, or is there a turn limit? It also makes the `game-link.spec.js` "#game/watch" test flaky.
- `playtest.spec.js` "vs Bot full game by taps" sometimes hits its 4-minute timeout on a slow run.
- The tweaks after the last full test batch (`c0a0211` … `652699b`: holo at rest, Reveal all as the primary button, haul labels) have each had their own spec run, but not the full batch yet. The last full batch was 51 of 52 Playwright tests (the flaky watch test failed) and all unit tests green.
- Firebase (accounts, a save in the cloud) comes after Gandalf is happy with the game, unpacking and collection.

## Branches
- `proto/bench-v2`: everything above, pushed.
- Merged in and finished, kept for history: `feat/booster-rip` and the five `claude/bench-v2-*` screen branches.
- Separate work, not this prototype: `feature/v2.1-design-update` (the real 2.0 game, release `2.0-A.14` waits for Gandalf's go).
