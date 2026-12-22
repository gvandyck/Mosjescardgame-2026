# FieldTile

A Mosje on the board, drawn by `MosjesCards.renderTile(card, state)`. It's a `<button>`: tapping it opens the full Card in the inspect sheet and shows that Mosje's legal actions.

## State
`{ damage, energy: ['P','D','C','S'], tools, active, them, target, status, width, uid }`.
- **Full art** (5:7, like the cards): name, HP and Energy sit over a dark fade at the bottom.
- **type**: a short line under the name in the type colour (no dot, so pips always mean Energy).
- **damage**: red counter top-right; the HP line shows HP left, and the bar turns red at 30% or less.
- **energy**: the Energy bar, one pill per attached Energy in its colour (`S` = Special, amber), plus the total.
- **tools**: a green badge top-left with the number of tools. The tools themselves are shown in the inspect sheet.
- **active**: bigger, with a soft mint light behind yours; with `them`, a soft orange light. No ring or border (22 Dec 2026).
- **target**: a strong pulsing mint light (no ring), and every other tile dimmed, while the player picks a target. Only legal targets get it.
- **status**: a yellow token for "this turn" effects (Can't retreat, +20 this turn).

## Sizes
Active 132px, Bench 96px on a 390px phone. Tap = inspect sheet with the full card, every attached card as a small card (tap to read) and a plain-words "What's active" list.
