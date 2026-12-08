# Design: Slab Studio (design chat, 8 Dec 2026)

Canvas, boards 3: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: case colour and screen are decided. Engraving is still open.**

## Decided by Gandalf (8 Dec)
- **No label foil.** The label is the official grade ("officially graded by") and is never altered.
- **Only the case changes colour**, as **tinted plastic**.
- Colours: **Current** plastic (free), **Frost White**, **Midnight Black** (off-black, almost a dark blue), and maybe an
  **Obby Red** one (drawn, in). Smoke is gone.
- A Wavey 10 keeps its black case.

## Open: engraving
Gandalf likes the **metal name plate**, but leans to leaving engraving out and selling only the case colour. Gandalf also
mentioned players engraving their name for 100.000; design found no such thing in `PLAN.md` or in the code.

## Screen
Slab, four swatches, one Pay button (500), then the Obby signature with its own button. No tabs, no list.

## Code that has to change (`studio.js`, `sinks-config.js`, the slab drawing)
- Remove `foil` ('none' | 'silver' | 'red').
- `case`: `'clear' | 'frost' | 'midnight' | 'red'` (`smoke` becomes `frost`).

## CSS notes
All on `.mslab`, the label untouched.
- Frost White: `linear-gradient(160deg,#fff,#d3dcee 30%,#aebad4 72%,#e9eef9)`, border `rgba(255,255,255,.92)`.
- Midnight Black: `linear-gradient(160deg,rgba(78,98,170,.42),#0e1430 28%,#060915 72%,#161f45)` over `#060915`,
  border `rgba(120,142,220,.36)`.
- Obby Red: `linear-gradient(160deg,rgba(255,150,160,.55),rgba(190,30,44,.9) 34%,rgba(122,12,26,.92) 70%,
  rgba(236,76,92,.7))` over `#1b1826`, border `rgba(255,178,186,.6)`.
- The grade glow stays on every colour.
