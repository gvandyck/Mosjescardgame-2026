# How the playmats lie on the battle board (desktop)

This answers "how should the mat be laid out?". Gandalf has approved this layout, so don't ask him again and don't design a new one.
It was tried in the real game (`bench-live` at `26880eba5`). These pictures are the result, so yours must match them:
`layout-real-game-both.jpg`, `layout-real-game-only-you.jpg`, `layout-real-game-1280x800.jpg`.
They show the **layout**. The rings, HP bars and "No Energy" in them are old styling: the rules in `HANDOFF.md`, chat A, replace those.

## The idea in one picture
You sit at a table and look down at it at an angle. Two mats lie on that table, theirs at the back, yours at the front.
**Only the mats tilt.** Cards, attacks panel, hand and text stand flat on top, sharp and straight.

```
 back to front (layers)
 1  .mats > .plane     one tilted sheet with BOTH mats on it          z-index 0
 2  .dboard            Bank, Active, Place, attacks panel, "VS"       z-index 1
 3  .dhand             your hand, over the front edge of your mat     z-index 20
```

## The mistake to avoid
Today the mats are `.zone.dmat` elements **inside the `.dboard` grid**, one per row. That can't work: each mat would tilt on its own,
gets the size of its row, and can't reach under the hand. Take them out of `.dboard` and give them their own layer behind it.

## Step 1: `js/ui/desk-stage.js`
In `board(s)`, remove the `const mat = ...` line with its comment, and remove `mat('them', opp) + mat('you', v) +` from the returned string. Add this function:

```js
/* The table: ONE tilted plane with both mats on it, a layer of its own behind the board. No mat worn = no element. */
function mats() {
  const v = UI.st.viewer, one = (side, p) => {
    const a = window.MosjesPics.mat(p);
    return a ? '<div class="mat ' + side + '"' + a + '></div>' : '';
  };
  return '<div class="mats" aria-hidden="true"><div class="plane">' + one('them', E.other(v)) + one('you', v) + '</div></div>';
}
```
In `renderDesk`, put it first in the stage: `'<div class="stage">' + mats() + UI.deskTop(s) + board(s) + ...`

`MosjesPics.mat()` keeps giving `data-mat style="--mat:url(...)"`. The phone board (`board.js`, `.zone[data-mat]`) stays as it is: flat.

## Step 2: `css/battle-desk.css`
Remove the three `#app.desk .dmat` rules. Add the CSS block at the bottom of `HANDOFF.md` ("Exact CSS from the canvas") at the end of the file.
Copy the numbers exactly. Don't round them and don't turn them into vw or %: the stage is always 1920 x 1080 and `deskFit()` scales it.

What the numbers do:

| Number | Why |
|---|---|
| `perspective: 1700px`, `rotateX(24deg)` on `.plane` | one camera and one tilt for both mats, so their sides line up |
| `.mat` 1400 x 408 | same shape as the art (2800 x 816), so nothing is cut off |
| `.them` top -65, `.you` top 374 | each mat is centred behind its own row, with a thin gap for "VS" |
| their row +18 px, your row +107 px, "VS" +46 px | moves the cards to the middle of the mats |
| `.dhand` bottom -24 px | the hand covers the front edge of your mat a little |

Because the hand sits 24 px lower, a lifted hand card must rise 24 px more (-30 px, was -6 px), or its bottom runs off the screen.
That line is in the CSS block too.

## Step 3: the art on the mat
- The picture fills the whole mat, edge to edge, corners 18 px round. No frame, no line, no fade at the edges.
- Your mat: picture upright. **Their mat: only the picture turned 180 degrees**, so it faces them. Use `::before` for that, as in the CSS.
  Don't turn the `.mat` itself: its shadow would go up.
- The dark smoked-glass layer and one soft shine are part of the CSS. Don't add another dark layer.

## Step 4: measure it
At 1920 x 1080, on screen, after the tilt (2 px off is fine):

| Thing | Left, top, right, bottom |
|---|---|
| Their mat | back corners x 344 and 1576 at y 81; front corners x 286 and 1634 at y 421 |
| Your mat | back corners x 281 and 1639 at y 450; front corners x 210 and 1710 at y 867 |
| Their Active | 862, 114, 1058, 388 |
| Your Active | 862, 521, 1058, 796 |
| Your first Bank card | 686, 561, 826, 757 |
| "VS" | 862, 432, 1058, 444 |

Other sizes, same check: the board stays centred and scales as a whole. On squarer screens (1280 x 800) the stage is taller, so the hand sits
lower and there is a gap between it and your mat. **That is correct. Don't move or stretch the mat to close it.**

## Done when
- [ ] Both mats tilt together: left and right sides run on in one line from back to front.
- [ ] Cards, panel and hand are flat and sharp. Nothing on `.dboard`, `.stage` or `.tile` has a perspective or rotateX for this.
- [ ] All four cases work: both mats, only you, only them, none. **The cards stay on the same pixels in all four.**
- [ ] Mats can't be clicked, and dragging a card to an empty Bank slot still works.
- [ ] While choosing a target both mats go darker.
- [ ] No border, outline or ring around a mat. Depth is only the soft shadow.
- [ ] Under 1100 px (phone) nothing changed.
- [ ] Your own screenshots at 1920x1080 and 1280x800, laid next to the pictures here, look the same. Show Gandalf those.
- [ ] A hovered hand card is completely on screen, 6 px above the bottom edge.
- [ ] Two checks in `desk-board.spec.js` ("the layout") describe the old layout. Change only these:
  - "nothing between the two Actives": also skip elements inside `.mats`;
  - the attacks panel: its **middle** is level with the middle of your Active (it was: their tops).
- [ ] After that, `desk-board`, `desk-hand-drag`, `desk-hand-hover` and `desk-popup-side` give the same result as on `bench-live` without your change.
