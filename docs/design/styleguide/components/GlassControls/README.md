# GlassControls

The glass panel and the controls that sit on it.

- **Glass panel** (`.glass`): `ui-panel` fill, `ui-line` border, 24px blur, `sh-panel`. Needs the coloured table light behind it.
- **Buttons** (19 Dec 2026, Gandalf: "go with B"): ONE set on every screen, battle included. Tokens `--btn-*` / `--seg-*` and classes in `prototypes/bench-v2/css/mosjes-ui.css` (BUTTONS), light values in `theme-light.css`; the board is `prototypes/bench-v2/tools/button-board/`.
  - **Every screen and pop-up has a hierarchy:** 1 `.btn.primary` = bright white, dark text (at most ONE; in battle the best attack while you can attack, else End turn) · 2 `.btn` = glass, full white text · 3 `.btn.link` / `.btn.quiet` = text only.
  - `.btn.danger` (red tint) only for destroy / give up. Red is never a main button: it reads as cancel/destroy. Mint, orange, gold are meanings, never button fills.
  - Off (`:disabled`): no colour, faint text, never see-through. Chosen (`.seg button.on`, `.chip.on`, `.btn.on`): a 22% white fill in a quiet track. Round icons: `.iconbtn`, `.x-close`. Sizes `.big` 56 / 44 / `.small` 36. Busy: `.busy`.
  - Screens set size and place only; `tests/proto-bench-v2/button-colours.test.ts` fails on any button colour outside the button set.
- **Banners** (`.banner.you` / `.banner.them`): always visible on the board.
- **Chips** (`.chip`): counts and small facts.
