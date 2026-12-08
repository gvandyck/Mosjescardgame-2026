# Design: player level (design chat, 8 Dec 2026)

Canvas, board 9: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided. It can be built.** Logic: `code-ledger-level.md`.

## Picked by Gandalf
- Badge: **a ring** that fills one fifth every 10 levels (over a shield).
- Play screen: **a thin XP line** under your name (over a card).
- Titles stay: **De Taksert** (duelist), **De Handelaar** (trader), **De Verzamelaar** (collector).

## The ring
Five parts, `badge` = floor(level / 10), 5 at most. Parts not filled: `rgba(140,135,163,.32)`.

| Levels | Filled | Colour (dark) | On light |
|---|---|---|---|
| 1 to 9 | 0 | none | none |
| 10 to 19 | 1 | `#e29a5c` | same |
| 20 to 29 | 2 | `#e6ebf7` | `#7f8aa3` |
| 30 to 39 | 3 | `#ffd36e` | `#c8901a` |
| 40 to 49 | 4 | `#ff5fc4`, `#ffd36e`, `#6dffc9`, `#62a0ff` | same |
| 50 and up | 5 | `#9fd2ff` / `#e8f5ff` in turn | `#9fd2ff` / `#3b6fb0` |

SVG 100×100, circle r 43, stroke 11 (13 under 40px), `stroke-dasharray: 48 222.2`, part i rotated `-88 + i*72`.
Level number in Sora 800, text colour of the theme.

## Screens
- Play: ring (28px), thin bar, "4.120 XP".
- Profile: a card with the ring, "Level 23", bar, "4.120 of 11.030 XP"; below it the play style (title big, one
  three-colour bar: Duelist `#ff5fc4`, Trader `#ffd36e`, Collector `#6dffc9`).
- After a game: "+250" coins, then "+30 XP" pills stacked, each with its reason, then the thin line.
- Level up: ring big, "Level 20", one card per reward (free booster, unlock), one button.
- Friends list: picture, name, title, ring.

## Check with code
`sinks-config.js` `level.unlocks` still lists `engraving: 15` (dropped) and `signing: 25` (Gandalf: signing needs no
level). The level-up moment must not announce either. Drawn unlocks: Studio cases 5, display case for 6 at 20,
playmats 30.

## Not drawn
The level-up animation.
