# MOSJES Bench v2 prototype: handoff for Claude Code (28 Nov 2026)

> **Exploration, not FINAL.** A separate, throwaway playtest prototype. It doesn't touch the real 2.0 engine in `src/`, the `obby-2.0` branch or the deploy. Gandalf (the designer) wants to playtest the Pokémon-style "Bench" version of MOSJES with the new Energy rules, one 30-card deck and the new design style, **on his phone**.

You're picking this up from a claude.ai chat that designed everything and already built and tested the rules engine and the bot. **Your job: build the game screen (the UI) on top of it, playtest it in a browser at phone size, and hand Gandalf a link to play.**

---

## 1. Where everything is

Branch: **`proto/bench-v2`** (made from `feature/v2.1-design-update`). Never commit to `main` or `obby-2.0`.

| Path | What | Status |
|---|---|---|
| `docs/proto-bench-v2/HANDOFF.md` | This file | |
| `docs/proto-bench-v2/RULES.md` | **The rules.** Build exactly these | ✅ final for this prototype |
| `docs/proto-bench-v2/mockups/*.jpg` | The approved designs (section 4) | ✅ |
| `docs/proto-bench-v2/card-sheet.html` | All 30 cards exactly as they must look; open in a browser | ✅ |
| `docs/proto-bench-v2/board-phone.html` | The phone board layout; open at 390px wide | ✅ |
| `prototypes/bench-v2/data/deck.json` | The 30 cards (source of truth for numbers and texts) | ✅ |
| `prototypes/bench-v2/js/deck.js` | Generated from deck.json (`node prototypes/bench-v2/tools/make-deck-js.cjs`) so the page also works from `file://` | ✅ |
| `prototypes/bench-v2/css/mosjes-ui.css` | **Design system in CSS**: tokens, cards, board tiles, glass panels, buttons, banners | ✅ copy as is |
| `prototypes/bench-v2/js/mosjes-cards.js` | `MosjesCards.renderCard(card, opts)` and `renderTile(card, state)`: exact markup for cards and tiles | ✅ copy as is |
| `prototypes/bench-v2/js/engine/*.js` | **Rules engine** (pure reducer, seeded RNG) | ✅ built + tested |
| `prototypes/bench-v2/js/bot.js` | **Bot** for Player 2 | ✅ built + tested |
| `prototypes/bench-v2/css/game.css` | Start of the game-screen layout (board, sheets, overlays) | 🟡 draft, finish it |
| `prototypes/bench-v2/index.html` + `js/ui/*.js` | **The game screen** | ❌ **to build (your job)** |
| `tests/proto-bench-v2/engine.test.ts` | 10 Vitest tests for the engine (runs in `npm test`) | ✅ green |

The design system is also browsable as a claude.ai artifact (for Gandalf): https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH

---

## 2. What's done: engine and bot

All plain browser scripts (classic `<script>`, no build step, no modules), hanging off `globalThis.MosjesEngine` and `globalThis.MosjesBot`. Load order:

```html
<script src="js/deck.js"></script>
<script src="js/mosjes-cards.js"></script>
<script src="js/engine/core.js"></script>
<script src="js/engine/setup.js"></script>
<script src="js/engine/costs.js"></script>
<script src="js/engine/damage.js"></script>
<script src="js/engine/legal.js"></script>
<script src="js/engine/actions.js"></script>
<script src="js/engine/effects.js"></script>
<script src="js/bot.js"></script>
<!-- then your UI scripts -->
```

Then `MosjesEngine.setDeck(MOSJES_DECK)`.

### Engine API (everything the UI needs)
- `E.newGame({ seed, names: ['Speler 1','Speler 2'], turnLimit })` → state. It shuffles, draws 7, handles mulligans and flips a coin, then queues `chooseActive` for both players.
- `E.apply(state, action)` → **new** state (never mutates). Throws on illegal actions; show the message as a toast.
- `E.actor(state)` → who has to act now: the head of `state.queue` (choose Active, promote, react), else `state.current`.
- **Actions:** `chooseActive {uid}` · `promote {uid}` · `attach {uid, target}` · `bench {uid}` · `place {uid}` · `play {uid, target?, energyUid?, pay:[uids]}` (Piecies) · `retreat {target, pay:[uids]}` · `ability` (Youri) · `attack {index, target?}` · `respond {use: bool, pay:[uids]}` (Snelle reactions) · `endTurn`.
- **What's legal** (only ever offer these):
  - `E.playInfo(s, p, handCard)` → `{ ok, reason, kind: 'bench'|'attach'|'place'|'piecie', cost, targets, targetSide, energyFromHand }`
  - `E.attackInfo(s, p)` → per attack `{ index, atk, ok, reason, calc, needs: 'oppBench'|'ownBench'|null }`
  - `E.retreatInfo(s, p)` → `{ ok, reason, cost, arcade, targets }`
  - `E.abilityInfo(s, p)` → Youri's Bench ability, or null
  - `E.reactInfo(s)` → the pending reaction (The Protector, Ff Haaltje Nemen)
  - `E.payOptions(s, p, 'all'|'active')` → attached Energy a cost can be paid with. If `pay` is empty and there's only one way to pay, the engine pays automatically.
- **Damage preview:** `E.calcAttack(s, attacker, defender, index)` → `{ total | range, parts, ko, hpLeft }` and `E.mathLine(calc)` → "Deadlift 60 + Gym 10 + weak 20 = 90". Hocus Pocus (dice) returns a `range`.
- **Log:** `state.log[]` = `{ n, t (turn), p (player), text, big }`. Use it for the log sheet, the "Their last turn" recap and the 1.5 s pop-ups (section 4).
- State shape: `state.players[p]` = `{ name, deck, hand, discard, active, bench, ko, attached, retreated, abilityUsed, arcadeUsed }`; a Mosje in play = `{ uid, id, damage, energy: [cards], tools: [cards], boost, movedUp, cantRetreatOn }`; `state.place`, `state.queue`, `state.phase` ('setup'|'main'|'over'), `state.winner`, `state.reason`, `state.turn`, `state.seed`.
- Helpers: `E.def(cardOrId)` (card data), `E.energySym(card)` ('P'|'D'|'C'|'S'), `E.findMos(s, uid)`, `E.mosjesOf(player)`.

### Bot
`MosjesBot.next(state, p)` → the next single action (or `{type:'endTurn'}`). It handles choose Active, promote and reactions too. **Run it one action at a time with a pause** so Gandalf can follow every move (section 4, pop-ups).

### Verified
- `npx vitest run tests/proto-bench-v2` → 10/10 green: Special Energy only paying the any part, attach once per turn, Piecie costs paid by discarding attached Energy, weakness/Gym/Iron Tuk maths, The Protector, KO → attacker's KO row + promote, 3 KOs win, no attack on turn 1, seeded replay, 150 bot-vs-bot games without errors.
- Soak test, 400 bot games: 0 errors, 0 stuck; median about 23 turns in total; about 2.4 retreats per game (the Bench is used); The Protector played about 0.8× per game.

---

## 3. What to build: the game screen

`prototypes/bench-v2/index.html` + `js/ui/*.js` (+ finish `css/game.css`). Vanilla JS, one state object (`E.apply` returns the next one), re-render from state. Art paths: `'../../' + card.art` (the repo's `assets/`); put that prefix in one constant (`ART_BASE`) so it can change for hosting.

### Screens and flows
1. **Start screen** (glass panel): mode **vs Bot** / **Hot-seat**, a seed field (empty = random, always shown later), an optional turn limit (Off / 5 / 10 each), **Start**, and 4–5 lines of "How to play" from RULES.md.
2. **Choose your Active** (setup): a sheet with the Mosjes in your hand as cards; tap one.
3. **The board**: exactly `board-phone.html` / `mockups/01-board-final.jpg`, from the point of view of the player holding the phone (bottom = you, blue side; top = opponent, red side):
   - opponent bar (name, hand/deck/discard counts, their KO track, a ☰ menu button);
   - their Bench (3 slots) and their Active;
   - the Place strip;
   - the **turn banner** (mint "Your turn", orange outline "Speler 2's turn", or the pick prompt with Cancel);
   - your Active and your Bench;
   - the **action panel**: "Their last turn" recap (their log lines from their last turn), one button per attack with pips, final damage and a KO tag, Retreat · cost, Youri's ability, and the maths line;
   - your **hand** (88px thumbnails, scroll sideways);
   - the bottom bar (your KO track, Log, **End turn**).
4. **Tap any card or tile → inspect sheet** (`mockups/02-inspect-sheet-and-popup.jpg`, middle): the full card at `--cw: min(78vw, 320px)`, then:
   - for a Mosje: **"Attached to X · tap to read"**, a row of every attached card as small cards (tap one → full card), and **"What's active"** in plain words (tool effects, Energy and what it pays, damage / HP left, statuses);
   - **only the legal actions** as buttons (Put on Bench, Attach to…, Play, Play Place, Use ability, Retreat), and the engine's `reason` in small grey text when something can't be played.
5. **Targeting:** after picking an action that needs a target, close the sheet, pulse the legal targets (`state.target` on the tile → `.tile.target`), and show the prompt with a Cancel button in the banner. Rebouleh asks first which Basic Energy from your hand (a small pick sheet), then the Bench target.
6. **Paying:** if a cost has more than one way to pay, open a sheet with each Mosje's attached Energy as tappable pips; Confirm unlocks when exactly N are selected.
7. **Reactions:** when `E.reactInfo` says the opponent can respond (The Protector on an attack, Ff Haaltje Nemen on a KO): show what's happening ("Jeffrey attacks with Deadlift: 90 to Gandoe, KO"), the card, **Play it** / **Pass**.
8. **Promote:** after a KO, the owner picks a Bench Mosje to move up (sheet with tiles).
9. **Hot-seat:** whenever `E.actor(s)` isn't the player holding the phone, show a full-screen scrim "Pass the phone to Speler 2", with a button that flips the view. Both hands are hidden under it. In vs-Bot mode the human is always Player 1 (bottom).
10. **Log sheet** (newest first; you = mint edge, them = orange edge), **menu** (seed, Log, Restart same seed, New game, **Stop and rate**).
11. **End screen** on a win, the turn limit, or Stop and rate: winner and reason, turns, minutes, one-tap ratings Fun 1–5, Meaningful choices 1–5, Waiting time 1–5, two one-line fields (Best moment, Biggest annoyance), **Copy summary** (plain text with the seed), **Play again**.

---

## 4. Design decisions made with Gandalf (all final for this prototype)

| Topic | Decision | Reference |
|---|---|---|
| Overall style | **Midnight Glass**: near-black table, frosted glass panels (blur on panels and sheets only, **never on top of cards**) | `css/mosjes-ui.css` |
| Background | **"VS soft"**: a soft **red** glow at the top (opponent) and **blue** at the bottom (you), middle dark. A fixed layer (`body::before`), so it never ends while scrolling. In hot-seat the player holding the phone is always blue | `mockups/05-background-options.jpg` (D) |
| Cards | Full-art 5:7 frame, black; Mosjes have no frame line, other kinds a 2px line in their colour. Rendered only by `MosjesCards.renderCard` | `card-sheet.html` |
| Board tiles | **Full art** (5:7 like the cards), with name, HP and Energy over a dark fade. Never crop the art with a stats panel | `mockups/01-board-final.jpg` |
| Type on a tile | A **short line under the name** in the type colour (no dot, so pips always mean Energy) | `mockups/03-tile-labels.jpg` (C) |
| Energy on a tile | The **Energy bar**: one pill per attached Energy in its colour (P orange, D teal, C magenta, Special amber) + the total | `mockups/04-energy-bar-options.jpg` (B) |
| Tools on a tile | A small **green badge with the count**, top-left. **No tucked card strips** (too crowded); everything attached is shown in the inspect sheet | `mockups/03-tile-labels.jpg` |
| Damage | Red counter top-right | |
| Statuses | Yellow token under the damage counter ("+20 this turn", "Can't retreat") | |
| Rings | Mint = your Active; orange = their Active; **pulsing mint = a legal target** | |
| Hand | **88px thumbnails**, tap to read | |
| Pop-ups (Gandalf loved this in MTG Online) | **Every** play, attach, ability, attack, Snelle and Knock Out pops up big over the board for **about 1.5 s**: the card (or the attacking Mosje), one line on what it did with the numbers, a timer bar, **tap to skip**. The bot's moves too, one at a time, so you can follow its whole turn. Pop-ups queue; don't stack them | `mockups/02-inspect-sheet-and-popup.jpg` (right) |
| Language | English for core terms and keywords; Dutch card names and flavour; no real brand names. "Speler 1/2" for players | |
| Pips and tags overview | Every pip, tag and badge in one place. **Note:** its "Type dot" row is outdated; it's the name underline now | `mockups/06-pips-and-tags.jpg` |

Accessibility: buttons ≥ 44px; tiles are real `<button>`s (`data-mos` holds the uid); text contrast as in the CSS.

---

## 5. How to work

- **Ask Gandalf** (AskUserQuestion, options with your recommendation) when something is unclear. Don't invent cards, effects or numbers; `deck.json` and `RULES.md` are the only sources.
- **This prototype is exempt from the repo's "one function per file / ~80 lines" rule**, on purpose: it is throwaway exploration, plain classic scripts with no build step, and splitting it into dozens of files would slow it down. Keep files small and readable anyway (split the UI into a few `js/ui/*.js` files by screen). If you think it should follow the rule, ask Gandalf first.
- Keep the engine pure. If a rule bug shows up, **reproduce it first** with a failing test in `tests/proto-bench-v2/engine.test.ts`, then fix it.
- **Playtest it yourself** in a real browser at 390×844 (Playwright): a full game vs the bot, and a hot-seat game through the pass cover, a Protector reaction and a KO + promote. Check the console for errors.
- Before committing: `npx vitest run tests/proto-bench-v2` green and `node --check` on every new `.js` file. (`npm test` runs the whole suite; the proto tests are part of it.)
- Commit to `proto/bench-v2` and push. Don't touch `.github/workflows` or `obby-2.0`.

## 6. Getting it onto Gandalf's phone
The page is static, so it needs a static host. **Ask Gandalf which he prefers** before doing anything that publishes:
1. **GitHub Pages** for the branch (simplest; it's public, which is fine for friends but ask), or
2. A new subfolder on eightytwenty.nl through a **new** workflow (don't change `deploy-obby2.yml`), or
3. Run it locally (`npx serve .` from the repo root, then open `http://<pc-ip>:3000/prototypes/bench-v2/` on the phone on the same Wi-Fi).

## 7. Done when
Gandalf can play a full game on his phone vs the bot and in hot-seat; every rule in `RULES.md` works when it comes up; the board matches `mockups/01-board-final.jpg` and the cards match `card-sheet.html`; the pop-ups show every action for 1.5 s; the tests are green; the branch is pushed. Then stop, tell him how to open it, and wait for his playtest notes (the Copy summary from the end screen).

## 8. Watch in the playtest (pass on to Gandalf)
- Michelle + Bowie & Stormey takes 30 less: too tanky?
- Is Hocus Pocus (3 dice, 20 per 4+) fun or too swingy?
- Does paying Piecies with Energy feel too slow, or like a good choice?
- Is 12 Energy in 30 cards right?
- Is the Bench used now? (Count retreats per game.)
