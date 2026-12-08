# Design: Slab Studio (design chat, 8 Dec 2026)

Canvas, boards 3: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided. It can be built.**

## Decided by Gandalf (8 Dec)
- **No label foil.** The label is the official grade ("officially graded by") and is never altered.
- **Only the case changes colour**, as **tinted plastic**.
- Colours: **Current** plastic (free), **Frost White**, **Midnight Black** (off-black, almost a dark blue), and maybe an
  **Obby Red** one (drawn, in). Smoke is gone.
- A Wavey 10 keeps its black case.

## Engraving (decided, 8 Dec)
- **Not in Slab Studio.** The weekend trader (**Slab Searcher**, Friday 18:00 to Sunday 23:59) does it.
- **100.000 coins.**
- Look: the **metal name plate** under the card. "UIT DE COLLECTIE VAN" small, the newest name big, earlier names in
  one small line ("eerder: Gandoe, Coert"). 3 names, then full. The name stays when the slab is sold.
- Under 200px slab width the plate shows only the newest name.
- Way in: a button on the Slab Searcher screen, "Engrave a slab · 100.000", then pick a slab, see the plate, pay. The rest
  of that screen belongs to priority 2 and is not drawn yet.

## Screen
Slab, four swatches, one Pay button (500), then the Obby signature with its own button. No tabs, no list.

## Code that has to change (`studio.js`, `sinks-config.js`, the slab drawing)
- Remove `foil` ('none' | 'silver' | 'red').
- `case`: `'clear' | 'frost' | 'midnight' | 'red'` (`smoke` becomes `frost`).
- Move engraving from the Studio to the Slab Searcher, price 100000, only while he is visiting.

## CSS notes
All on `.mslab`, the label untouched.
- Frost White: `linear-gradient(160deg,#fff,#d3dcee 30%,#aebad4 72%,#e9eef9)`, border `rgba(255,255,255,.92)`.
- Midnight Black: `linear-gradient(160deg,rgba(78,98,170,.42),#0e1430 28%,#060915 72%,#161f45)` over `#060915`,
  border `rgba(120,142,220,.36)`.
- Obby Red: `linear-gradient(160deg,rgba(255,150,160,.55),rgba(190,30,44,.9) 34%,rgba(122,12,26,.92) 70%,
  rgba(236,76,92,.7))` over `#1b1826`, border `rgba(255,178,186,.6)`.
- The grade glow stays on every colour.
- Name plate: `linear-gradient(115deg,#8d95a6,#eceff6 30%,#b3bac9 55%,#f5f6fa 75%,#8d95a6)`, ink `#17141f`, radius
  `.4em`, margin `0 6%`, small drop shadow; font size slab width / 24. Small line DM Sans 700 `.62em` letter-spacing `.14em`,
  name Sora 800 `1.05em`, earlier names DM Sans 600 `.66em`.
