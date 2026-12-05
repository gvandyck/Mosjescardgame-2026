# Phase 75: Battle Motion and Depth (Midnight Glass) - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning

<domain>
## Phase Boundary

The Bench v2 prototype (`prototypes/bench-v2/`) gets **bold, big, slow-enough-to-feel motion**: choreographed battle moments (battle start, turn change, card played / Energy attached, attack, Knock Out, win/lose), bold screen-to-screen transitions, phone vibration on big moments, an animation speed setting, and a `prefers-reduced-motion` override for every animation. All of it stays inside the locked Midnight Glass design and the FINAL card face. No change to rules, card faces, card backs or colour token values.

Gandalf's direction, in his words: "make everything slow/loud. Its a game we can go bold and big!"

</domain>

<decisions>
## Implementation Decisions

### Overall direction
- **D-01:** Go bold and big everywhere. Motion is part of the game's personality, not a subtle polish layer. Where this guide's earlier "subtle" defaults in `docs/design/FRONTEND-AESTHETICS.md` §5 are smaller than the decisions below, **these decisions win** (update the guide's §5 table to match during the phase).

### Battle moments
- **D-02 Attack: full lunge + screen shake.** The attacker lunges across to the defender, the whole board shakes, a big red damage number (Sora 800, about 3× normal, `--ui-danger`) pops and settles into the damage counter, and HP drains down (eases, no jump). About 900 ms.
- **D-03 Knock Out: shatter + KO slam (the loudest battle moment).** The tile flashes white, cracks and falls off the board, then a huge "KNOCK OUT" (Sora 800) slams across the screen with a screen shake. About 1.5 s.
- **D-04 Battle start: VS splash.** Both Active Mosjes slide in from left and right, a big "VS" crashes into the middle with the red/blue VS glow flaring, then the board deals in card by card. About 2 s. **Tap to skip.**
- **D-05 Turn change: full-width sweep.** "YOUR TURN" (mint `--ui-accent`) or "THEIR TURN" (orange `--ui-them`) sweeps across the middle of the screen, holds briefly and leaves. About 1 s. It must stop blocking taps after about 400 ms.
- **D-06 Card played / Energy attached: fly + slam + burst.** The card flies from the hand to its target, slams down with an overshoot, and a ring bursts in its kind/type colour (`--t-*`). The Energy bar pops its new pill. About 600 ms.
- **D-07 Win/lose: victory blast.** A win shows confetti Obby heads in the foil rainbow (reuse the Confetti-finish look and `--foil-rainbow`; this is an approved exception to "foil rainbow is for finishes only"), a giant VICTORY, and coins counting up. A loss shows a dimmed screen and a heavy DEFEAT slam.

### Bot turn pacing
- **D-08 Step by step.** Each bot action plays its full animation in order, with a short pause between, so the player sees everything the bot did. The engine still computes instantly. Only the **playback** is queued: the bot loop waits for the effects queue to drain (in the same way it already waits on `UI.popupsBusy()`), but engine logic and tests never wait on CSS timing.

### Speed setting
- **D-09 Menu setting "Animations": Normal / Fast / Off**, next to "Pop-ups → Close by themselves" in the menu sheet, saved per device (same pattern as `mosjes.bench.popups`).
- **D-10 Fast = the same moments at about half the duration.** The VS splash and win screen are shortened, and the bot's step pauses get shorter.
- **D-11 Off = behaves like reduced motion** (instant, visible state changes; no shake, no vibration). The system `prefers-reduced-motion: reduce` forces Off-like behaviour regardless of the setting.

### Outside battle
- **D-12 Screen transitions: bold slide + red wipe.** Between Dashboard, Collection, Store and the other screens, the old screen sinks back and the new one comes forward with depth. Going **into battle**, an Obby-red diagonal wipe hands over to the VS splash. About 400–600 ms. The red wipe must be finished before battle UI is visible (brand red never in battle, per the styleguide).

### Haptics
- **D-13 Vibrate on big moments.** A short buzz on attack hits and a longer pattern on KO and victory (`navigator.vibrate`, Android Chrome; no-op elsewhere). It is off when the speed setting is Off or reduced motion is on.

### Rules carried in from the design system (not re-discussed)
- Sora + DM Sans only. No blur on cards (shake/fly transforms on cards are fine; never animate `backdrop-filter`). Red = damage/KO only in battle. Tokens only; new motion tokens (easing, durations) go in `mosjes-ui.css` `:root`. CSS keyframes first; JS only adds classes / `--delay` and triggers effects after the `innerHTML` render. Animate transform/opacity (and `filter` sparingly). Every `@keyframes` in `prototypes/bench-v2/css/` gets a reduced-motion override (currently missing in `game.css` and `mosjes-ui.css`).

### Claude's Discretion
- Exact easing curves and per-moment durations within the sizes above; shake amplitude; how the "crack/shatter" is drawn (CSS clip-path shards vs. pseudo-elements) as long as it stays smooth on the Pixel.
- How effects are detected (state diff before/after vs. engine events) and how the effects queue is structured.
- Exact vibration patterns.
- Whether the legal-target pulse gets a bolder look to match.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Look and motion
- `docs/design/FRONTEND-AESTHETICS.md` — the aesthetics guide (Midnight Glass + cookbook principles); §5 motion rules, §7 ship checklist. D-01 says the decisions above win where they're bolder.
- `docs/design/styleguide/README.md` — Midnight Glass: VS glow, blur only on panels, colour meanings, brand red outside battle only.
- `docs/design/styleguide/tokens.json`, `docs/design/styleguide/design-system.json` — token values.
- `docs/design/card-face-final/HANDOFF.md`, `docs/design/card-face-final/BUILD-DECISIONS.md` — the FINAL card face; don't restyle.

### Prototype state
- `docs/proto-bench-v2/STATUS.md` — what's built, branch line, how to run it on the phone.
- `docs/proto-bench-v2/RULES.md` — the Bench v2 rules (for which events exist: attack, KO, Energy, tools, retreat).

### Source of the approach
- Anthropic cookbook "Prompting for frontend aesthetics" (platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics) — one orchestrated moment over scattered micro-interactions; staggered reveals with `animation-delay`; CSS-only motion.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `prototypes/bench-v2/css/mosjes-ui.css` `:root` — all colour/type tokens; add motion tokens here.
- `prototypes/bench-v2/css/finish.css`, `css/holo.css` — the Confetti/Holo rainbow and Obby-head confetti look to reuse for the victory blast (D-07).
- `prototypes/bench-v2/js/app/reveal.js`, `js/app/rip.js`, `js/holo.js` — existing reduced-motion check pattern (`RM()` via `matchMedia`).
- `prototypes/bench-v2/js/ui/popups.js` — the per-device menu setting pattern (`mosjes.bench.popups`, `UI.POPUP_NAMES`) and a queue with `UI.popupsBusy()`; copy both for the Animations setting and the effects queue.
- `prototypes/bench-v2/js/ui/sheets.js` ~line 206 — the menu sheet where the new segmented control goes.

### Established Patterns
- The battle UI re-renders with `innerHTML` (`js/ui/board.js` and friends), so effects must be applied to the **new** DOM after render, not to elements about to be replaced.
- The bot loop (`js/ui/app.js` `botStep`, `BOT_DELAY = 650`, scaled by `UI.pace()`) already waits on `UI.popupsBusy()`; D-08 adds an effects-busy check the same way. `UI.pace()` / `UI.SPEEDS` exist for Bot-vs-Bot watching; the new speed setting must combine with it, not replace it.
- Battle today has almost no motion: `popin` in `game.css` and the target `pulse` in `mosjes-ui.css` (both without reduced-motion overrides).
- The router (`js/app/router.js`) shows screens on `hashchange`; screen transitions (D-12) hook in there.

### Integration Points
- Tests: `tests/proto-bench-v2/*.spec.js` (Playwright, phone + desktop) and `engine.test.ts`. They must stay green and must not depend on animation timing; force speed Off (or reduced motion) in test setup.
- Phone check: Pixel at about 395×731 via `adb reverse tcp:5510 tcp:5510` (see STATUS.md).

</code_context>

<specifics>
## Specific Ideas

- "Bold and big": it's a game, so loud is right. Biggest moments, in order: KO slam > VS splash > victory blast > attack lunge > turn sweep > card slam.
- Every long moment (VS splash, KO, victory) should be skippable or non-blocking so playtesting stays quick; Fast mode halves everything.

</specifics>

<deferred>
## Deferred Ideas

- **Sound effects** (hit, KO, victory, card slam): a natural partner to these moments and to haptics, but a new capability; its own phase.
- **Bold motion for the live 2.0 game** (`game.html` + `styles/`): reduced-motion gaps there (`store.css`, `arena.css`, `main.css`, `account.css`), ~40 hard-coded font names, and 7 `transition: all`. Not in this phase; the live game keeps its own look.

</deferred>

---

*Phase: 75-battle-motion-and-depth-midnight-glass*
*Context gathered: 2026-12-05*
