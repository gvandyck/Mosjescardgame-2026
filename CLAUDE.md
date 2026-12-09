# MOSJES Card Game — Claude Code Instructions

## ⚠️ Most important rule: when in doubt, STOP and ask
Never assume, guess, or work around missing information. If something is unclear — a file is missing, a rule is ambiguous, instructions conflict — stop and ask the user before proceeding. A wrong assumption can silently break things. One clarifying question is always better than 20 minutes of work in the wrong direction.

---

## 🧩 New feature or bugfix? Start with `/gsd-discuss-phase` — don't wait to be told
Whenever the user asks for a new feature, or a bugfix that isn't a trivial one-liner, **kick off the `gsd-discuss-phase` skill yourself before writing any code or making a plan.** Do not wait for the user to type `/gsd-discuss-phase` — they've asked for this to be automatic because they kept forgetting to invoke it manually. The skill asks adaptive, scoped, multiple-choice-style questions (via `AskUserQuestion`) that pin down intent before implementation starts, which has repeatedly produced clearer, higher-confidence scope than diving straight into code.

Skip this step only for genuinely trivial changes (typo fixes, one-line tweaks, "just run X") where there's no real ambiguity to resolve — use judgment, but default to running it rather than skipping it.

---

## 🐛 Reproduce every reported bug in a live browser BEFORE fixing it
When the user reports a bug, **do not start coding a fix until you have reproduced it in a real browser** (Playwright, driving the actual `.js` game). Seeing the exact cause on a real board — not just reasoning from logs — is the whole point: it confirms the diagnosis for both of us before any code changes.

The workflow that works (we proved it on the deck-out turn-skip freeze):
1. **Diagnose from the report** (console log, battle log, repro steps) and form a hypothesis about the root cause.
2. **Write a Playwright spec under `tests/ui/`** that recreates the user's scenario as closely as possible — same matchup/cards/board state. Use `seedOfflineSession` + `GAME_URL_TEST` and the `window.__testHooks` (e.g. `setMosjeOnField`, `setHand`, `injectGraveyardCard`, `emptyDeck`, `getGameState`) to force the exact conditions. Add a new test hook if you need one (they're gated behind `testMode=true`, so they never affect real play).
3. **Make the spec FAIL on the current code** — it should hang/throw/assert-wrong, demonstrating the bug live. If it passes, you haven't reproduced it yet — keep going.
4. **Prove it's the real cause:** confirm the spec fails on the buggy code and passes once fixed. The strongest proof is running the same spec against the pre-fix code (e.g. temporarily `git revert` the fix) and watching it break, then restoring the fix and watching it pass.
5. **Only then fix the code**, keep the repro spec in the suite as a permanent regression guard, and run the full verification sequence below.

If a bug genuinely can't be reproduced in the browser (e.g. it lives in pure-engine logic with no UI surface), say so explicitly and fall back to a failing unit test that reproduces it — never skip the "make it fail first" step.

---

## 🃏 Obby Card Game 2.0 — build the 15 Nov design update into the online game
Work in GSD milestones and phases, ask Gandalf with AskUserQuestion when unsure, and version every deploy (`2.0-A.<n>`, git tag, changelog entry): see `docs/obby-2.0/handover/claude-code-prompt.md`.

The design is done for the rules and the three starter decks (FINAL on 15 Nov 2026). **Gandalf playtests online**, so the job now is to continue the 2.0 web game at **https://eightytwenty.nl/obbycardgame2/** with the new cards and rule changes.

- **Start here:** `docs/obby-2.0/handover/README.md` (what to build, in what scope, and what is still open). Then `handover/rules.md` and `handover/cards.json` / `handover/card-list.md`.
- **Scope now:** the rules and the three starter decks. Booster cards are not FINAL; don't add or change them until Gandalf says so.
- **Deploy:** the 2.0 game deploys by FTP from the branch `obby-2.0` through `.github/workflows/deploy-obby2.yml` (GitHub secrets hold the FTP login; nothing is uploaded by hand). Work on a branch and merge into `obby-2.0` only with green tests. Never merge `obby-2.0` into `main`: `main` is the old V4 game at eightytwenty.nl/cardgame2026.
- The older docs in `docs/obby-2.0/` (phase docs, the 10 Oct Card List and Claude Code Handoff) are history; `docs/obby-2.0/README.md` says which docs are current.
- **Where the work happens (milestone v2.1, from 15 Nov 2026):** branch `feature/v2.1-design-update`; one release at the end as `2.0-A.14`. Plan and progress: `.planning/STATE.md` and `.planning/ROADMAP.md` (Phases 68–74). Rulings Gandalf makes go into `docs/obby-2.0/handover/rules.md` §15; every live version gets an entry in `docs/obby-2.0/CHANGELOG.md` and a git tag. The phone layout (Phase 65) is parked on `ui/mobile-play-65`.

---

## What this project is
A card game engine for the Mosjes Card Game — a friend-group trading card game where players level their Mosjes up to Level 3 by earning Momentum Points (MP) through Quests (2.0: and then win with a Personal Quest). **This is a digital prototype used to playtest the rules, card interactions, chains, and multiplayer before printing a physical card game.** Priorities: a clean prototype, easy editing of cards/abilities, working multiplayer (P2P + bot), and tests that verify *real* card behavior (not hallucinated).

## 🧭 Architecture: ONE engine — single source of truth
There used to be **two** engines defining every card (a duplication tax — every change needed two edits). We are consolidating to a **single source of truth: the imperative JavaScript engine** that actually runs the live game.

- **The live game = the imperative `.js` engine.** It runs raw `.js` in the browser (no build step), so a `.js` file can never import a `.ts` file. Everything players touch — cards, abilities, quests, bot, multiplayer, UI — lives in `.js`:
  - `src/data/*.js` (card data), `src/abilities/*.js` (effects), `src/engine/*.js` (game loop: mpManager, turnManager, victoryChecker, gameState, deckEngine, synergyResolver), `src/ui/*.js`, `src/bot/`, `src/multiplayer/`, `src/rules/`.
- **Tests that matter test the REAL engine** via the browser (Playwright): `tests/ui/cards/` (card-test-library), `tests/ui/cinema/` (narrated demos), `tests/ui/*.spec.js`. These boot the actual game and assert on-screen MP/results — the antidote to hallucinated tests. Plus the imperative-engine unit tests in `tests/` that import the `.js` modules.

### 🚫 `/_archive/` — do NOT read or scan it
The retired **declarative TypeScript engine** (the old second definition of every card) is being moved to **`/_archive/`**. It is parked, not deleted (recoverable any time from git history + the `backup-pre-ssot-*` tag).

**Never read, grep, scan, edit, or reason about anything under `/_archive/`.** It does not run, it is not the source of truth, and scanning it wastes tokens and risks confusing the live engine with dead code. If a search hits `/_archive/`, ignore those results. Only touch it if the user explicitly asks to restore something from the archive.

> The old "two card systems — reconcile both + docs" rule is **obsolete**. There is now ONE source of truth (the `.js` engine). When you add or change a card, edit it **once** in the `.js` engine + its docs. Do not create or maintain a parallel `.ts` definition.

Read these docs before touching anything:
- `/docs/developer-handoff.md` — full architecture overview (and the deploy)
- For Obby 2.0 work: `docs/obby-2.0/handover/README.md`, `handover/rules.md` (canonical 2.0 rules) and `handover/cards.json` / `card-list.md` (card texts)
- For V4 work on `main` only: `/docs/card-reference.md`, `/docs/phase0-rulings.md` (V4 rules), `/docs/phase10-report.md` (old simulation results)

### 🛑 If a doc file is missing — STOP
If any of the above files do not exist, **do not proceed**. Do not guess, do not infer from the code, do not work around it. Stop and tell the user which file is missing and ask them how to proceed. Example: "I can't find `/docs/phase0-rulings.md`. Should I continue without it, or can you add it first?" Never silently fall back to reading source code as a substitute for missing documentation.

---

## Git: always work on branches

**Never commit directly to `main`.** Every feature, fix, or experiment gets its own branch.

```bash
git checkout -b feature/selection-modal
git checkout -b fix/mp-calculation-overflow
git checkout -b card/new-jisca-ability
```

Name branches clearly: `feature/`, `fix/`, `card/`, `ui/`, `test/`. Only merge to `main` when tests are green and the work is complete.

---

## File and code structure rules

### One function per file
Every exported function lives in its own file. No barrel files with multiple function exports.

```
src/engine/mp/applyMpGain.js       ✅
src/engine/mp/index.js (re-exports only, no logic)  ✅
src/engine/mp/mpUtils.js (3 functions)  ❌
```

### Small files are better files
Prefer many small files over few large ones. A file over ~80 lines is a warning sign. If it's getting long, split it. Smaller files are easier to test, easier to find bugs in, and easier to reason about.

### Keep card definitions as pure data
No logic inside card definition files. Card files describe *what* a card is (name, type, cost, traits, effect references). All behaviour lives in `src/abilities/` and `src/engine/` (the examples below show the idea; the live code is plain `.js`).

```typescript
// ✅ Card file — data only
export const jiscaCard: CardDefinition = {
  id: 'jisca',
  name: 'Jisca',
  type: 'Mosje',
  mpCost: 3,
  effects: [applyHealEffect, drawCardEffect],
};

// ❌ Never put logic in a card file
export const jiscaCard: CardDefinition = {
  effects: [(state) => { /* inline logic */ }],
};
```

### Pure functions in engine and effects
New code in `src/engine/` and `src/abilities/` should be pure functions where the engine allows it: same input → same output, no hidden side effects.

---

## 🎨 Frontend look and motion: read `docs/design/FRONTEND-AESTHETICS.md` first
Before any styling or animation work on the Bench v2 prototype (`prototypes/bench-v2/`: battle, Login, Dashboard, Collection, Store, packs, slabs), read that guide. The older live 2.0 game (`game.html` + `styles/`) keeps its own look. In short:

<frontend_aesthetics>
- **The theme is locked: Midnight Glass.** The sources of truth are `docs/design/styleguide/` (UI), `docs/design/card-face-final/` (card face FINAL 30 Nov) and the `:root` tokens in `prototypes/bench-v2/css/mosjes-ui.css`. Never invent a new palette, surface or look. Don't restyle cards. If something isn't drawn, ask Gandalf.
- **Fonts:** Sora (`--font-head`, 700/800) and DM Sans (`--font-body`) only. Never use Inter, Roboto, Arial or system fonts, and never add a third family. Make the hierarchy dramatic: big Sora 800 numbers at about 3× the label size, small caps labels with wide spacing.
- **Colour:** tokens only. In battle, mint means you, orange means them, and red means damage/KO only. Outside battle, Obby red is used as a fill, never as small text and never in battle.
- **Depth:** the VS glow plus glass panels. Blur on panels, bars and sheets, **never on cards**. CSS only.
- **Motion:** a few choreographed battle moments (battle start, turn banner, card played or Energy attached, attack, KO) rather than scattered micro-animations. Use CSS keyframes, with JavaScript only adding classes after the `innerHTML` render. Animate only transform and opacity, with shared easing and duration tokens. Every keyframe gets a `prefers-reduced-motion` override. The engine never waits on an animation; the bot and pop-ups wait only for the timer-based effects queue (Phase 75, D-08), and Animations Off makes everything instant.
</frontend_aesthetics>

---

## Modular UI components: build once, reuse everywhere

When building UI, **always ask: could this component be used in more than one context?** If yes, make it generic and reusable.

### The golden example: SelectionModal
A modal that asks the player to pick something from a list should work for *all* of these cases:
- Picking which Mosje to play
- Choosing a card type (Fighting / Digital / Artistic)
- Guessing a card in an opponent's hand
- Selecting a target player
- Picking a Place card

Build it once as a generic `<SelectionModal>` with configurable title, options, and callback — not as four separate modals.

```typescript
// ✅ Generic, reusable
<SelectionModal
  title="Choose a card type"
  options={['Fighting', 'Digital', 'Artistic']}
  onSelect={(choice) => handleCardTypeGuess(choice)}
/>

// ❌ Don't build one-off modals
<GuessCardTypeModal onGuess={...} />
<PickMosjeModal onPick={...} />
```

Apply this principle broadly: lists, selection UIs, confirmation dialogs, player pickers — if a pattern appears more than once, abstract it.

---

## Testing rules

### The full verification sequence — run this before every commit
Run these three commands in order. All three must pass before committing.

**Step 1 — Syntax check (catches parse errors in files the test suite never imports):**
```bash
node --check src/main.js src/ui/modalManager.js src/ui/boardRenderer.js src/ui/handRenderer.js src/ui/logRenderer.js src/ui/actionAnimations.js
```
No output = clean. Any output = syntax error, fix before continuing.

**Step 2 — Unit tests:**
```bash
npm test
```
If tests fail after your change, fix it before doing anything else. Do not stack changes on a broken base.

**Step 3 — After any change to MP gain/loss, quests, or level logic:**
Re-run the Ronald Kip stacking test specifically, then the full simulation:
```bash
npx vitest run tests/engine/ronald-kip-stacking.test.ts
npm run test:sim
```
Target: 0 crashes, timeout rate < 25%.

### Why syntax-checking UI files matters
The unit test suite does **not** import `src/main.js` or any `src/ui/` files. A syntax error in those files will not be caught by `npm test` — the game will simply fail to load in the browser. `node --check` catches parse errors in under a second. Always run it first.

### Every new feature or card gets a test
When you add something, add a test for it in the same PR/branch. The test must be added to the existing test suite so `npm test` catches it automatically.

A new card needs at minimum:
1. A test that the card definition is valid (correct fields, correct types)
2. A test that its effect does what it's supposed to do
3. If it touches MP, re-run the Ronald Kip stacking test

### When adding a new card
Add the data in `src/data/*.js`, the effect in `src/abilities/` or `src/engine/`, and a card test in `tests/ui/cards/` (the card-test-library registries). Follow the nearest existing card of the same kind.

---

## MP calculation: extra caution required

If your change touches MP gain, MP costs, level thresholds, or Quest completion logic:
1. Re-run the Ronald Kip stacking test specifically
2. Run the full simulation after
3. Check the rules doc to confirm the ruling before assuming something is a bug (`docs/obby-2.0/handover/rules.md` for 2.0, `/docs/phase0-rulings.md` for V4)

---

## ⏸️ Bench v2 "Take a break": closed until 19:45 Amsterdam on 7 Dec 2026, then it opens by itself
Until then players see only "Take a break, people" with a countdown; Gandalf gets the whole game at all times. The page (`js/app/launch.js`) and `firestore.rules` (`closed()`) use the same moment, 18:45 UTC. The switch is the Firestore document `site/status` (project mosjes-bench; no browser can write it): `closed: true` closes the game until that moment, `closed: false` opens it at once, and `shut: true` closes it again with no end. Pages loaded before this deploy (94a0d04) read only `closed`, so they switch over only when `closed` is set to `false` by hand or the player clicks Reload on the "New version" bar. Pushing and deploying stays normal and does not change the switch, but merge `origin/bench-live` **before deploying `firestore.rules`**: older rules drop the Market lock. Test: `tests/proto-bench-v2/cloud/closed.spec.js`.

---

## 🔜 Bench v2: next up (7 Dec 2026): read this first for Bench v2 work
Finish the card art and build the "New Effects" cards on the live Bench v2 (branch `bench-live`). Start with `docs/proto-bench-v2/TODO-ART-7-dec-2026.md`, then the card spec `docs/proto-bench-v2/NEW-EFFECTS-6-dec-2026.md`. "Phase 1" there = art + the cheap cards (see the to-do). Card numbers go per set since 9 Dec (`docs/proto-bench-v2/CARD-NUMBERS.md`): new cards go at the end as a new set. Merge `origin/bench-live` before every push (other chats push to it).

---

## Current project state at a glance

| What | Status (15 Nov 2026) |
|---|---|
| V4 game | On `main`, live at eightytwenty.nl/cardgame2026; leave it alone |
| Obby 2.0, 10 Oct design | Live at eightytwenty.nl/obbycardgame2 as `2.0-A.3` (branch `obby-2.0`) |
| Obby 2.0, 15 Nov design update | Being built on `feature/v2.1-design-update` (milestone v2.1) |
| Phone layout | Parked on `ui/mobile-play-65` |
| Online rooms, accounts | Later (slices B and C) |

Up-to-date numbers (tests, phases) are in `.planning/STATE.md`, not here.

---

## Quick reference: key paths

```
src/data/         — card data (data only, no logic)
src/abilities/    — card effects
src/engine/       — game loop and rules
src/rules/        — rule tables
src/bot/          — the bot
src/ui/           — board, hand, card faces, modals
tests/            — unit tests (npm test); tests/ui/ = Playwright against the real game
docs/obby-2.0/    — the 2.0 design; handover/ is current
docs/             — V4 docs and the developer handoff
```
