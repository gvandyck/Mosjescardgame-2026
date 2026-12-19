# MOSJES frontend aesthetics: how Bench v2 should look and move

This guide applies to UI work on the **Bench v2 prototype** (`prototypes/bench-v2/`): the battle screen, Login, Dashboard, Collection, Store, pack opening and slabs. The older live 2.0 game (`game.html` + `styles/`, Bebas/Rajdhani) keeps its own look. Don't restyle it with this guide.

It adapts Anthropic's cookbook "Prompting for frontend aesthetics" (platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics). The cookbook pushes against the safe, generic look that AI-written UI drifts to: Inter/Roboto, purple gradients on white, flat backgrounds, and scattered micro-animations. One part does not apply here. The cookbook says to vary the look on each generation, but MOSJES already has a locked design system, so **we lock the theme and never vary it**. This guide only adds what the design system doesn't spell out yet: depth, choreography and motion.

## 0. Sources of truth (these win over this guide)

1. `docs/design/styleguide/README.md` + `tokens.json` + `design-system.json`: **Midnight Glass**, the locked UI.
2. `docs/design/card-face-final/` (`HANDOFF.md`, `BUILD-DECISIONS.md`, `card-face.css`): the card face, **FINAL 30 Nov 2026**. Don't restyle cards. Change `card-face.css` there first, then copy it.
3. `prototypes/bench-v2/css/mosjes-ui.css` `:root`: the tokens in code.

If something you need isn't drawn there, ask Gandalf instead of inventing it.

## 1. The theme: Midnight Glass with a VS glow

- A near-black ground (`--ui-bg-base`) with a soft red glow on the opponent's half and a soft blue glow on yours (`--ui-bg`), behind frosted panels (`--ui-panel`, `--ui-line`, `--ui-blur`).
- **Blur goes on panels, bars and sheets only, never on top of cards.** Blur over animated art stutters on phones.
- Cards are always black (`--card-black`) with full-bleed art. They are the brightest, most saturated thing on screen, and the chrome stays quiet around them.
- A new screen must look like it belongs next to the existing seven. Don't add a new palette or a new surface style.
- **Light mode** (Gandalf, 7 Dec 2026): everything outside battle and pack opening can be light (switch on Profile, dark by default). Its tokens are in `prototypes/bench-v2/css/theme-light.css`. Write new CSS with tokens; where a screen needs its own dark colour, write `var(--ui-sheet, <dark colour>)` or another token from that file, so light can replace it. Cards, slabs and packs look the same in both.

## 2. Typography: two typefaces, used with conviction

- **Sora** (`--font-head`): names, numbers, buttons and labels, using weights 700 and 800. **DM Sans** (`--font-body`): body text. Nothing else. Never use Inter, Roboto, Arial or bare `system-ui` (it's only a fallback in the token), and never add a third family.
- Make hierarchy dramatic, not timid. Big numbers (HP, damage, coins, Energy totals) are Sora 800 at about 3× the label size. Labels are small Sora 700/800 caps with wide letter-spacing (`.14em`–`.16em`). Avoid 400-against-600 or 1.2× steps; they read as generic.
- Small text on art always gets the Pokémon-style outline (`--ink-outline` + `--ink-halo`), as the card face does.

## 3. Colour: few colours, each with one meaning

- Every colour comes from a token. Don't add raw hex values in components. If you need a new colour, add a token in `mosjes-ui.css` (and the styleguide) first, named after its meaning.
- **In battle:** mint `--ui-accent` means you, your turn and legal targets. Orange `--ui-them` means the opponent's turn and actions. `--ui-danger` is for damage and KO only. Gold `--ui-boost`/`--ui-coin` is for boosts and coins.
- **Outside battle:** Obby red `--brand-red` is the main colour (logo, Shop, Collection, headers, packs), but **not on buttons** (see below). Use it as a fill with white text, never as small text on the dark ground, and **never in battle**.
- The only saturated colours on a card are the type and kind colours (`--t-*`). The foil rainbow (`--foil-rainbow`) is for Holo and Confetti finishes only.
- Avoid purple-on-white, rainbow gradients without a meaning, and evenly spread pastel accents.

### Buttons: one set, always a hierarchy (Gandalf, 19 Dec 2026)

"Go with B": the same buttons on every screen, battle included. Tokens (`--btn-*`, `--seg-*`) and classes live in `css/mosjes-ui.css` (BUTTONS), their light values in `css/theme-light.css`. The board with the old mess and the chosen set is `tools/button-board/`.

- **Every screen and pop-up has a button hierarchy:** primary `.btn.primary` (bright white, dark text, at most ONE), secondary `.btn` (glass, full white text), tertiary `.btn.link` / `.btn.quiet` (text only). If two actions look equally important, decide which one is the main one.
- In battle the main button is the best attack while you can still attack, otherwise End turn.
- Red is never a main button (it reads as cancel/destroy). Only `.btn.danger` (a red tint) for destroy / give up. Mint, orange and gold are meanings, never button fills.
- Switched off = no colour and faint text, never see-through. Chosen = a soft white fill in a quiet track (`.seg`, `.chip.on`, `.btn.on`). Round icon buttons: `.iconbtn`, `.x-close`. Sizes: `.big` 56 px, normal 44 px, `.small` 36 px.
- A screen's CSS sets a button's size and place, never its colours: `tests/proto-bench-v2/button-colours.test.ts` fails otherwise.

## 4. Depth: layers, not flat fills

- The VS glow is a fixed layer behind everything and never ends while scrolling. Build depth from it plus glass panels (`--ui-panel-shadow`'s inner highlight + drop shadow), not from heavy borders.
- Use a state-coloured light, not a box, to show focus or importance: mint glow on a legal target, orange edge on the opponent's acting Mosje, red flash for damage.
- Keep it cheap: CSS gradients and box-shadows only, no large background images, and no per-frame JavaScript for backgrounds.
- **No borders or outlines on the UI, or as few as possible** (Gandalf, 7 Dec 2026: they feel very 1990's). Tell things apart with fill, space and type; show a state with a fill or a soft glow. Only the keyboard focus ring and thin dividers between list rows remain (Bench v2: `css/borderless.css`; card faces and slabs keep their own). The alert bar on Home and the Market has one stylesheet (`css/alert-bar.css`), and so does the hover: a faint light that fades in on plain glass buttons, nothing moves, and never on a tinted fill such as the alert bar (`css/hover-light.css`).

### Pop-ups in battle (Gandalf, 17 Dec 2026)

`css/screens/battle-panels.css`, with `js/ui/menu-panel.js` (Menu) and `js/ui/end-panel.js` (Game over) as the examples:

- **Show what you use, hide the rest.** In sight: the few things a player wants mid-game (how fast it goes, the way out). Rarely used buttons and playtest tools sit behind one quiet "More" line, closed every time the pop-up opens. Nothing is removed.
- **Solid panel:** no board text shows through, no border.
- **One main (white) button at most.** A chosen setting is a soft white fill inside one shared track; every other button is neutral glass.
- **Result first:** title in Sora 800 at 34–42 px, then what you got as big numbers (32 px) in equal tiles, then the rest as quiet 14 px lines. Everything starts on the same left edge.
- **Spacing:** 24 px between groups, 8–10 px inside one. Tap targets at least 44 px.

## 5. Motion: a few big moments, choreographed

The cookbook's key point is that one well-orchestrated moment beats many scattered micro-interactions. The packs, holo and slabs already work this way (rip, reveal, tilt, slab drop). **The battle screen is where motion was missing.** Gandalf's direction (5 Dec 2026): **"Its a game we can go bold and big!"** These are the moments, as decided in Phase 75 (`.planning/phases/75-battle-motion-and-depth-midnight-glass/75-CONTEXT.md`):

| Moment | What it should feel like |
|---|---|
| Battle start | **VS splash:** both Active Mosjes slide in from left and right, a big "VS" crashes into the middle with the VS glow flaring, then the board deals in card by card. About 2 s, tap to skip |
| Your turn / their turn | **Full-width sweep:** "YOUR TURN" (mint) or "THEIR TURN" (orange) sweeps across the middle. About 1 s, and it stops blocking taps after about 400 ms. The bot's turn then plays step by step (about 650 ms per step) |
| Card played / Energy attached | **Fly + slam + burst:** the card flies to its target, slams down with an overshoot, and a ring bursts in its kind/type colour. The Energy bar pops its new pill. About 600 ms |
| Attack | **Full lunge + screen shake:** the attacker lunges at the defender, the board shakes, and a big damage number (Sora 800, `--ui-danger`) pops and settles into the counter. HP drains down. A short buzz on Android phones. About 900 ms |
| Knock Out | **The loudest moment:** the tile flashes white, cracks and falls, then a huge "KNOCK OUT" (tilted, on one line) slams across the screen with a bigger shake and a longer buzz. About 1.5 s |
| Win / lose | **Victory blast:** Obby-head confetti in the foil rainbow, a giant VICTORY and coins counting up (only when coins were won). A loss shows a dimmed screen and a DEFEAT slam. About 2.2 s, then the usual end sheet |
| Screen changes | A depth slide (the old screen sinks back, the new one comes forward, about 500 ms; the bottom nav stays put). Going into battle, an Obby-red diagonal wipe (about 600 ms) covers the screen, turns dark, and only then is the battle shown |
| Buying a pack (Phase 76) | **Coins fly, the pack drops:** five coins fly off the shop's coin counter (which already shows the new total), then Packs appears and the pack drops in from above with a squash. About 800 ms, tap to skip |
| Pack build-up (Phase 76) | **Before a big card flips:** a foil card (Holo, Confetti, Wavey) gives a short shake and flips with a buzz (about 0.6–0.8 s, no rays or flash: Gandalf, 7 Dec). Commons and Uncommons flip at once. A tap ends only that card's build-up; Reveal all still works |
| Foils in Collection, Vault, Home and the big card views (7 Dec 2026) | Every Holo, Confetti and Wavey card and slab has a soft light drifting over its art, all the time, no mouse needed (about 7 s a drift, each card at its own point). Transform and opacity only; off screen it stops; Animations Off / reduced motion: still. `js/app/foil-shimmer.js` + `css/fx-foil.css` |
| Pulling a foil (7 Dec 2026) | **Only Holo, Confetti, Wavey: just a glow, and the card never moves.** It flips where it lies and a soft glow comes up behind it. No words, bits, dimming, flash, rays or rings. The same glow for all three, only the colours differ: Holo pink-gold, Confetti rainbow, Wavey gold and ice. It stays as long as the card is on screen, on every foil in the pack. Also from Reveal all; never blocks a tap; Animations Off / reduced motion show it standing still. `js/app/fx-pull.js` + `css/fx-pull.css` |
| Sealing a slab (Phase 76) | **Slide, snap, label, shine:** the card slides out from under the top bar into the open case with a small bounce, the lid snaps shut as the case pops (buzz), the white label with "?" drops in, one shine crosses the plastic. About 1 s |
| Grade reveal (Phase 76) | **Bars, slot roll, slam:** the four scores fill one at a time in a glass strip under the slab, the label's number spins like a slot reel (a 9 visibly passes 10 first: the near-miss), lands with a short hit-stop, and the lowest bar(s) light up. A 10 gets the **GEM MINT** 10 slam (rainbow ring, white flash, big shake, long buzz), a 9 a smaller MINT 9 slam, 1-8 just land. As the 10 slam starts, the white label swaps to that finish's own 10 label (`css/slab-labels.css`). The strip stays as a static report on the result. About 3.2 s (1-8), 4.2 s (10), tap to skip |
| Put in vault (Phase 76) | **Fly to the tile:** a copy of the graded slab flies into its spot in the Slab Vault grid and the tile pops in (no depth slide). About 700 ms, tap to skip |

The bot's turn plays step by step: the engine computes instantly, and only the playback is queued. A menu setting **Animations: Normal / Fast / Off** (Fast = half duration, Off = like reduced motion) and phone vibration on hits, KO and victory come with it.

Rules:
- **CSS first.** Use `@keyframes` and transitions. JavaScript only decides *when* to play them: it adds or removes classes and sets `--delay` style properties. There's no animation library and no build step.
- **Re-renders must not kill animations.** The battle UI rebuilds with `innerHTML`, so a moment must be triggered *after* the render (for example from a diff of the state before and after, like a `data-fx` attribute on the new DOM), not by animating elements that are about to be replaced.
- Animate only `transform` and `opacity` (and `filter` sparingly, never `backdrop-filter`). Never animate `width`, `height`, `top`, `left` or box-shadow on large areas.
- Use the shared easing and duration tokens in `mosjes-ui.css` `:root`: easing `--ease-out` (arriving, `cubic-bezier(.2,.8,.2,1)`), `--ease-in` (leaving) and `--ease-land` (landing with overshoot, `cubic-bezier(.34,1.56,.64,1)`); durations `--dur-micro` (150 ms), `--dur-move` (400 ms), `--dur-shake` (360 ms), `--dur-card` (600 ms), `--dur-turn` (1 s), `--dur-turn-block` (400 ms), `--dur-hit` (900 ms), `--dur-ko` (1.5 s), `--dur-vs` (2 s), `--dur-win` (2.2 s), `--dur-screen` (500 ms), `--dur-wipe` (600 ms), `--dur-step` (650 ms, one bot step); and `--fx-k`, the speed factor set by the Animations setting (1 for Normal, 0.5 for Fast, 0 for Off; in a battle it is also scaled by the Bot vs Bot pace). CSS always writes a duration as `calc(var(--dur-x) * var(--fx-k))`; JavaScript reads the same value with `UI.fxMs(name)`. Never hard-code a duration. The big moments are always tap-to-skip or non-blocking.
- **Where each moment lives:** `js/ui/fx-card.js`, `fx-turn.js`, `fx-hit.js`, `fx-ko.js`, `fx-vs.js`, `fx-end.js` and `js/app/transitions.js`, each with a matching `css/fx-*.css` (shared parts in `fx-core.css`, screen changes in `fx-screen.css`). A new moment registers a detector with `UI.fxDetect` (it compares the state before and after a render) and a player with `UI.fxPlayer`; it never animates on its own.
- **Moments outside battle (Phase 76):** they run on `window.MomentFx` (`js/app/moments.js`), a timer-only stage runner (never `animationend`), with matching `css/fx-moment.css`, `fx-pack.css`, `fx-seal.css`, `fx-grade.css` and `fx-travel.css`. Their tokens: `--dur-tease` (900 ms), `--dur-tease-top` (1.5 s), `--dur-flash` (250 ms), `--dur-seal` (1 s), `--dur-bars` (900 ms), `--dur-roll` (1.2 s), `--dur-hitstop` (80 ms), `--dur-slam` (1 s), `--dur-grail` (1.3 s), `--dur-vault` (700 ms), `--dur-buy` (800 ms), and the build-up glow colours `--tease-gold` and `--tease-holo`. The result is always saved before a moment starts; Animations Off or reduced motion show the result at once. Specs step them with `MomentFx.hold` / `MomentFx.step`.
- Nothing loops forever except a finish (Holo/Confetti light drift) and the legal-target pulse.
- **Reduced motion is required.** Every `@keyframes` gets a `@media (prefers-reduced-motion: reduce)` override. JavaScript-driven effects check the same media query, as `reveal.js`, `rip.js` and `holo.js` already do. Reduced motion means the state still changes instantly and visibly. Information is never lost.
- **The engine computes instantly; only playback is queued.** Every moment goes through the effects queue (`js/ui/fx-queue.js`), which runs on timers, never on `animationend`. The bot waits for that queue to drain the same way it waits for pop-ups (Phase 75, D-08), so its turn plays step by step. Long moments (VS splash, KO, victory) are tap-to-skip. The "Pop-ups → Close by themselves" timing is unchanged: a pop-up starts after the board moment has played. With Animations Off the queue does nothing and play is exactly as fast as before.
- **Tests never wait on animation timing.** Playwright runs with Animations Off by default (`navigator.webdriver`). A spec that wants to see a moment turns it on and steps it with `UI.fxHold` / `UI.fxSkip` (battle) or `ShellFx.hold` / `ShellFx.step` (screen changes), never with timing waits.
- Check it on the phone (Pixel, about 395×731). If it stutters there, cut it.

## 6. Avoid list (the "generic AI UI" tells)

- Inter, Roboto, Arial, system fonts, or a third typeface. Purple-on-white gradients. Flat grey panels with drop shadows.
- Blur on cards. Red in battle for anything but damage. Brand red as small text.
- A bounce or pulse on everything, animations on every hover, and long blocking intros.
- Emoji as icons in the chrome, and centred-everything layouts (the card's 2.5em text inset is the model for edge discipline).

## 7. Before you ship UI work

1. Does it use only the existing tokens and the two typefaces?
2. Is there one clear moment rather than many small ones?
3. Does it have a reduced-motion override, and does it still read well with reduced motion on?
4. Does it survive an `innerHTML` re-render, and does play never wait on it?
5. Does it register through the effects queue and do nothing when Animations are Off?
6. Did you check it at phone size (about 395 px) and desktop (≥ 1100 px)?
7. Does it still match the styleguide and the FINAL card face?
8. Outside battle, does the moment run through MomentFx and show its result at once with Animations Off?
