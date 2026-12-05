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
- A new screen must look like it belongs next to the existing seven. Don't add a new palette, a light theme or a new surface style.

## 2. Typography: two typefaces, used with conviction

- **Sora** (`--font-head`): names, numbers, buttons and labels, using weights 700 and 800. **DM Sans** (`--font-body`): body text. Nothing else. Never use Inter, Roboto, Arial or bare `system-ui` (it's only a fallback in the token), and never add a third family.
- Make hierarchy dramatic, not timid. Big numbers (HP, damage, coins, Energy totals) are Sora 800 at about 3× the label size. Labels are small Sora 700/800 caps with wide letter-spacing (`.14em`–`.16em`). Avoid 400-against-600 or 1.2× steps; they read as generic.
- Small text on art always gets the Pokémon-style outline (`--ink-outline` + `--ink-halo`), as the card face does.

## 3. Colour: few colours, each with one meaning

- Every colour comes from a token. Don't add raw hex values in components. If you need a new colour, add a token in `mosjes-ui.css` (and the styleguide) first, named after its meaning.
- **In battle:** mint `--ui-accent` means you, your turn and legal targets. Orange `--ui-them` means the opponent's turn and actions. `--ui-danger` is for damage and KO only. Gold `--ui-boost`/`--ui-coin` is for boosts and coins.
- **Outside battle:** Obby red `--brand-red` is the main colour (logo, Shop, Collection, headers, primary buttons). Use it as a fill with white text, never as small text on the dark ground, and **never in battle**.
- The only saturated colours on a card are the type and kind colours (`--t-*`). The foil rainbow (`--foil-rainbow`) is for Holo and Confetti finishes only.
- Avoid purple-on-white, rainbow gradients without a meaning, and evenly spread pastel accents.

## 4. Depth: layers, not flat fills

- The VS glow is a fixed layer behind everything and never ends while scrolling. Build depth from it plus glass panels (`--ui-panel-shadow`'s inner highlight + drop shadow), not from heavy borders.
- Use a state-coloured light, not a box, to show focus or importance: mint glow on a legal target, orange edge on the opponent's acting Mosje, red flash for damage.
- Keep it cheap: CSS gradients and box-shadows only, no large background images, and no per-frame JavaScript for backgrounds.

## 5. Motion: a few big moments, choreographed

The cookbook's key point is that one well-orchestrated moment beats many scattered micro-interactions. The packs, holo and slabs already work this way (rip, reveal, tilt, slab drop). **The battle screen is where motion was missing.** Gandalf's direction (5 Dec 2026): **"Its a game we can go bold and big!"** These are the moments, as decided in Phase 75 (`.planning/phases/75-battle-motion-and-depth-midnight-glass/75-CONTEXT.md`):

| Moment | What it should feel like |
|---|---|
| Battle start | **VS splash:** both Active Mosjes slide in from left and right, a big "VS" crashes into the middle with the VS glow flaring, then the board deals in card by card. About 2 s, tap to skip |
| Your turn / their turn | **Full-width sweep:** "YOUR TURN" (mint) or "THEIR TURN" (orange) sweeps across the middle. About 1 s, and it stops blocking taps after about 400 ms |
| Card played / Energy attached | **Fly + slam + burst:** the card flies to its target, slams down with an overshoot, and a ring bursts in its kind/type colour. The Energy bar pops its new pill. About 600 ms |
| Attack | **Full lunge + screen shake:** the attacker lunges at the defender, the board shakes, and a big damage number (Sora 800, `--ui-danger`) pops and settles into the counter. HP drains down. About 900 ms |
| Knock Out | **The loudest moment:** the tile flashes white, cracks and falls, then a huge "KNOCK OUT" slams across the screen with a shake. About 1.5 s |
| Win / lose | **Victory blast:** Obby-head confetti in the foil rainbow, a giant VICTORY and coins counting up. A loss shows a dimmed screen and a DEFEAT slam |
| Screen changes | A depth slide (the old screen sinks back, the new one comes forward). Going into battle, an Obby-red diagonal wipe that is finished before the battle UI shows |

The bot's turn plays step by step: the engine computes instantly, and only the playback is queued. A menu setting **Animations: Normal / Fast / Off** (Fast = half duration, Off = like reduced motion) and phone vibration on hits, KO and victory come with it.

Rules:
- **CSS first.** Use `@keyframes` and transitions. JavaScript only decides *when* to play them: it adds or removes classes and sets `--delay` style properties. There's no animation library and no build step.
- **Re-renders must not kill animations.** The battle UI rebuilds with `innerHTML`, so a moment must be triggered *after* the render (for example from a diff of the state before and after, like a `data-fx` attribute on the new DOM), not by animating elements that are about to be replaced.
- Animate only `transform` and `opacity` (and `filter` sparingly, never `backdrop-filter`). Never animate `width`, `height`, `top`, `left` or box-shadow on large areas.
- Use shared easing and duration tokens (add them to `mosjes-ui.css`): arriving `cubic-bezier(.2,.8,.2,1)`, leaving `ease-in`, landing with overshoot `cubic-bezier(.34,1.56,.64,1)`. Durations: micro (press, hover) 120–180 ms, moves 250–600 ms, hits about 900 ms, and the big moments (KO, VS splash, victory) 1.5–2 s, but always skippable or non-blocking.
- Nothing loops forever except a finish (Holo/Confetti light drift) and the legal-target pulse.
- **Reduced motion is required.** Every `@keyframes` gets a `@media (prefers-reduced-motion: reduce)` override. JavaScript-driven effects check the same media query, as `reveal.js`, `rip.js` and `holo.js` already do. Reduced motion means the state still changes instantly and visibly. Information is never lost.
- Motion never slows play. The bot never waits for an animation, the "Pop-ups → Close by themselves" timing still holds, and the Playwright tests in `tests/proto-bench-v2/` must not depend on animation timing.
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
5. Did you check it at phone size (about 395 px) and desktop (≥ 1100 px)?
6. Does it still match the styleguide and the FINAL card face?
