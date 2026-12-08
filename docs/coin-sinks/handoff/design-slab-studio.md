# Design: Slab Studio (design chat, 8 Dec 2026)

Canvas, boards 3: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided. It can be built.**

## Decided by Gandalf (8 Dec)
- **No label foil.** The label is the official grade ("officially graded by") and is never altered.
- **Only the case changes colour**, as **tinted plastic**.
- Colours: **Current** plastic (free), **Frost White**, **Midnight Black** (off-black, almost a dark blue), and maybe an
  **Obby Red** one (drawn, in). Smoke is gone.
- **A Wavey 10 can get a new case too** (later the same day, relayed by the release chat); "Current" is its black case.

## No engraving, no signing here (8 Dec, later; relayed by the slab-extras chat)
- **Slab engraving is dropped.** No name plate anywhere. (This replaces the line design wrote an hour earlier.)
- A player's name goes on a slab only as the **paid autograph at the Weekend Trader** (silver 100.000, gold 150.000): see design-autograph.md.
- So the Studio screen has no signature button.

## Damage risk (Gandalf, 8 Dec)
- **Every case change has a 5% chance the card loses half a grade**, also going back to Current. Signing has no risk.
  (Relayed by the release chat.)
- The warning sits in an **extra "Sure?" step** after Pay (picked over a line above Pay).
- A damaged 10 **loses its "No."** (design assumes that number is never given out again, as the question said).
- A Wavey or Dubbel zien at 9.5 **can drop to 9**: the usual lowest grade of a shiny does not protect it. Code: check
  that nothing raises it back to 9.5 later (`finishMinGrade`, old-save upgrades).

## Screen
1. Slab, four swatches, Pay (500).
2. "Swap the case?" with the warning for this slab ("10 becomes 9.5 and No. 3 is gone"), "Swap it · 500", "Not now".
3. Result: "Clean swap. Still a 10." or the damaged slab with its new grade on the label.

## Code that has to change (`studio.js`, `sinks-config.js`, the slab drawing)
- Add the 5% risk to `studio.js` (not built: the release has no Studio screen yet).
- Let a Wavey 10 take a case colour (`.mslab.wv` is overridden by the case class).
- Remove `foil` ('none' | 'silver' | 'red').
- `case`: `'clear' | 'frost' | 'midnight' | 'red'` (`smoke` becomes `frost`).
- Remove engraving (done on `feature/slab-extras`, `bf61d685`).

## CSS notes
All on `.mslab`, the label untouched.
- Frost White: `linear-gradient(160deg,#fff,#d3dcee 30%,#aebad4 72%,#e9eef9)`, border `rgba(255,255,255,.92)`.
- Midnight Black: `linear-gradient(160deg,rgba(78,98,170,.42),#0e1430 28%,#060915 72%,#161f45)` over `#060915`,
  border `rgba(120,142,220,.36)`.
- Obby Red: `linear-gradient(160deg,rgba(255,150,160,.55),rgba(190,30,44,.9) 34%,rgba(122,12,26,.92) 70%,
  rgba(236,76,92,.7))` over `#1b1826`, border `rgba(255,178,186,.6)`.
- The grade glow stays on every colour.
