# FieldTile

A Mosje on the board: full art, coloured HP number, Energy bar, and soft light instead of rings. Drawn by `MosjesCards.renderTile(card, state)`. It's a `<button>`: tapping it opens the full Card in the inspect sheet and shows that Mosje's legal actions.

## State
`{ damage, energy: ['P','D','C','S'], tools, active, them, target, status, width, uid }`.
- **Full art** (5:7, like the cards): name, HP and Energy sit over a dark fade at the bottom.
- **type**: a short line under the name in the type colour (no dot, so pips always mean Energy).
- **HP**: only the number, close together ("90 / 100 HP"). The number has the colour: `hp-full` green when full, `hp-mid` yellow in between, `ui-danger` red at 30% or less. **No HP bar** (22 Dec 2026).
- **damage**: red counter top-right.
- **energy**: the Energy bar, one pill per attached Energy in its colour (`S` = Special, amber), plus the total. No Energy attached = no line at all, so no "No Energy" text.
- **ability or synergy** (Bank tiles on desktop): one short line over the lower part of the art, ability first. Label `ui-boost` for ability, `side-you-text` for synergy. Grey (`ui-muted`) when its condition isn't met.
- **tools**: a green badge top-left with the number of tools. The tools themselves are shown in the inspect sheet.
- **active**: bigger, with a soft blue light behind yours (`light-you`); with `them`, a soft red light (`light-them`).
- **target**: a strong pulsing light in that side's colour while the player picks a target. Only legal targets get it. Every other tile goes darker (`brightness(.42) saturate(.7)`), not see-through.
- **status**: a yellow token for "this turn" effects (Can't retreat, +20 this turn).

## No borders
- **No ring, border or outline around a card, ever** (Gandalf, 22 Dec 2026). Every shadow or light on a tile has blur. Depth is `card-lift`.
- Corners are 5.45% of the tile's width, the same corner as a real card.
- Allowed lines: the kind line inside the FINAL card face, the dashed empty slots, and the keyboard focus outline.

## Sizes
Desktop (1920 x 1080 stage): Active 196px, Bank and Place 140px.

Active 132px, Bench 96px on a 390px phone. Tap = inspect sheet with the full card, every attached card as a small card (tap to read) and a plain-words "What's active" list.
