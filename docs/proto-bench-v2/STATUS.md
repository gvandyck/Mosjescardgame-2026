# Bench v2: where development stands (30 Nov 2026, end of day)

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

## Motion (Phase 75, Dec 2026)
- **Setting:** Menu → **Animations: Normal / Fast / Off**. Fast plays the same moments at half the duration; Off makes everything instant (no shake, no vibration). It is saved per device in localStorage as `mosjes.bench.anim`. The system "reduce motion" setting (Android: Accessibility → Remove animations) forces Off whatever the menu says. Playwright (`navigator.webdriver`) defaults to Off, so tests never depend on animation timing.
- **The moments:** VS splash at battle start (both Actives slide in, VS crashes, the board deals in; tap to skip); YOUR TURN / THEIR TURN sweep; card played or Energy attached (fly, slam, coloured ring burst, Energy pill pops); attack (lunge, board shake, big damage number, HP drain); Knock Out (white flash, the tile cracks and falls, KNOCK OUT slam with a bigger shake); victory blast (Obby-head confetti, VICTORY, coins counting up) or defeat slam; screen changes slide in depth, and going into battle a red diagonal wipe covers the screen first. The bot's turn plays step by step: the bot waits for the effects queue (`js/ui/fx-queue.js`) the same way it waits for pop-ups. The design rules are in `docs/design/FRONTEND-AESTHETICS.md` §5.
- **Phone vibration:** short buzz on a hit, longer on a KO, a pattern on victory. Works on Android Chrome (`navigator.vibrate`); iOS Safari has no vibration. Never with Animations Off.
- **Test hooks:** `window.__bench.anim('normal'|'fast'|'off')`, `__bench.fxHold(true|false)` (freeze the queue so a spec can look at a moment) and `__bench.fxSkip()`; for screen changes `ShellFx.hold(true|false)` and `ShellFx.step()`. Specs: `fx-settings`, `fx-core`, `fx-screen`, `fx-card`, `fx-hit`, `fx-show` (`.spec.js` in `tests/proto-bench-v2/`).
- **Scope of Off (kept by Gandalf, Phase 75 D-11):** Animations Off covers the battle moments (`js/ui/fx-*.js`), the screen changes and, from Phase 76, the moments outside battle (buy, pack build-up, sealing, grade reveal, Put in vault). The pack rip, deal, card flip and holo tilt (`js/app/rip.js`, `js/app/reveal.js`, `js/holo.js`) still follow only the system reduced-motion setting.

## Moments outside battle (Phase 76, Dec 2026)
- **The moments (times at Normal; Fast halves them, Off skips them and shows the result at once):**
  - **Buying a pack** (~0.8 s): five coins fly off the shop's coin counter, then Packs appears without a slide and the pack drops in with a squash. The coins and pack are saved first.
  - **Pack build-up** (~0.9 s Rare/Holo, ~1.5 s Confetti): glow swell, shake, rays behind the card in its face-down hint colour, then the flip; Confetti adds a hard shake, rainbow rays and a big white flash. Commons and Uncommons flip at once. A tap ends only that card's build-up.
  - **Grading** (~3.2 s for 1-8, ~4.2 s for a 10, ~5.5 s for the Obby grail with its finale): sealing (slide, snap, label, shine, ~1 s), then four bars, the slot roll on the label (near-miss on a 9), the hit-stop landing, then the GEM MINT 10 slam, the smaller MINT 9 slam, or the grail finale (red OBBY GRAIL label, Obby mark, OBBY GRAIL slam on a red panel).
  - **Put in vault** (~0.7 s): a copy of the slab flies to its tile in the Slab Vault grid and the tile pops in.
- **Bars layout (D-16):** the number rolls on the slab's own label; the four bars sit in a glass strip right under the slab and stay there on the result as a static report, with the grade-setting bar(s) marked in gold.
- **Phone vibration:** rare flip `[30,40,60]`, case snap `[20]`, MINT 9 `[40]`, GEM MINT `[50,30,50,30,120]`, grail `[60,40,60,40,200]`. Never with Animations Off.
- **How it is built:** `window.MomentFx` (`js/app/moments.js`) plays timed stages on `setTimeout` (never `animationend`); `js/app/fx-pack.js`, `fx-seal.js`, `fx-grade.js`, `fx-travel.js` with matching `css/fx-*.css`. Tokens `--dur-tease`, `--dur-tease-top`, `--dur-flash`, `--dur-seal`, `--dur-bars`, `--dur-roll`, `--dur-hitstop`, `--dur-slam`, `--dur-grail`, `--dur-vault`, `--dur-buy`, `--tease-gold`, `--tease-holo` in `mosjes-ui.css`.
- **Test hooks:** `MomentFx.hold(true|false)`, `MomentFx.step()`, `MomentFx.skip()`, `MomentFx.cancel()`, `MomentFx.stage`, `MomentFx.kind`, and `ShellFx.once(kind)` (the next screen change uses that kind). Specs: `fx-moment`, `fx-pack`, `fx-seal`, `fx-grade`, `fx-travel`, `pages` (`.spec.js` in `tests/proto-bench-v2/`).

## Page check (Phase 76, Dec 2026)
Every page opened at about 395 px and at 1280 px (`tests/proto-bench-v2/pages.spec.js`: Login, Dashboard, Collection, Store, Packs sealed and haul, Slab Vault with 3 slabs, slab detail, Slab a card pick, Slab a card result for a 10 with Animations Off and with Normal, battle). Checked: no sideways scroll, no page errors, every heading fits. `SHOT_DIR=<folder>` saves a screenshot of each.

Small things, fixed:
- **Slab a card result / phone / sideways scroll.** The soft glow behind a graded slab (`.reveal-stage .burst`, 400 px, 560 px on desktop) made the page 3 px too wide at 395 px, and about 85 px too wide while it spins behind a 10. Fix: `.slabs-page { overflow-x: clip }` (screens/slabs.css). Guarded by pages.spec (`slab-result-10`, `slab-result-10-spin`).
- **Sealing / phone / card over the title.** In the first frames of the sealing slide the card (waiting at translateY(-70%)) covered the "Sealing" title and ran off the top of the screen. Fix: while the slab is sealing the stage clips, 20 px past its edge, so the card comes out from just under the top bar (css/fx-seal.css). Guarded by fx-seal.spec ("At 395 px ... never covers the top bar title").

Bigger things, for Gandalf (not changed; Gandalf approved the page check on 5 Dec 2026 and accepted both as-is):
- **GEM MINT 10 rainbow edge uses two card-type colours.** The 10's rainbow text edge is built from `--ui-coin`, `--tease-holo`, `--t-creative` and `--t-snelle` (`--foil-rainbow` only works inside gradients). **Accepted as-is:** it keeps these four tokens.
- **Desktop result page, background edge (to look at).** In a full-page screenshot at 1280 x 800 the page background shows a hard edge where the first screen ends on the tall result page. Probably only the screenshot. **Accepted as-is:** noted, no fix.
- Nothing else found: no page needed a layout change.

## Open, parked by Gandalf ("later")
- **A Bot vs Bot game can run forever.** One random seed reached turn 3926 with both decks empty and no KO. This needs a ruling: does running out of cards lose, or is there a turn limit? It also makes the `game-link.spec.js` "#game/watch" test flaky.
- `playtest.spec.js` "vs Bot full game by taps" sometimes hits its 4-minute timeout on a slow run.
- The tweaks after the last full test batch (`c0a0211` … `652699b`: holo at rest, Reveal all as the primary button, haul labels) have each had their own spec run, but not the full batch yet. The last full batch was 51 of 52 Playwright tests (the flaky watch test failed) and all unit tests green.
- Firebase (accounts, a save in the cloud) comes after Gandalf is happy with the game, unpacking and collection.

## Branches
- `proto/bench-v2`: everything above, pushed.
- Merged in and finished, kept for history: `feat/booster-rip` and the five `claude/bench-v2-*` screen branches.
- Separate work, not this prototype: `feature/v2.1-design-update` (the real 2.0 game, release `2.0-A.14` waits for Gandalf's go).
