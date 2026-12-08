# Design: the trophy cabinet (design chat, 8 Dec 2026)

Canvas, board 8: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided, the black cabinet. It can be built.** Logic: `code-profile-flex.md`.

## Picked by Gandalf
- **Black cabinet** (like the slab display case), over open shelves.

## As drawn
- On the Profile, under the display case. De Gouden Mos on its own lit shelf on top ("De Gouden Mos · No. 3"), the
  other trophies **4 across** under it. Computer: the Mos left, trophies beside it.
- One shape per trophy, the tier is the material (Brons, Zilver, Goud): booster pack (packs), cup (wins), slab
  (graded), card fan (collection), crown (Top Tier), coin stack (tycoon), medal with the friend's initial (14 sets).
- De Gouden Mos is the Obby mark in gold on a gold base (`img/card/obby-mark.svg`).
- Reached but not paid: a pale shape with its price. Only you see it; a friend sees placed trophies only.
- Tap a trophy: the three tiers, "Put it in my cabinet · 10.000", a progress bar to the next tier.
- "All trophies": progress per trophy. The Mos has its own buy screen (price big, "You would be No. 4").

## Drafts
Trophy names in the UI: Wins, Packs opened, Slabs graded, Collection, Top Tier, Market tycoon, "<Friend> set".

## CSS notes
`.cab` (frame, radius 8px, same black gradient as the display case), `.cab-top`, `.cab-grid` (4 columns, gap 8px),
`.cab-cell` (dark hole, warm light from above; no borders). Shapes: the SVG paths on board 8. Names wrap, never cut.
