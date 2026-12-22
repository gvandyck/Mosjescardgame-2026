# BoardDesktop

The battle board on screens of 1100px and wider: a table seen at an angle, with a playmat on each side. Approved by Gandalf on 22 Dec 2026. The phone keeps **BoardPhone**, and its mat stays flat.

Exact CSS, code steps and screen positions: `docs/proto-bench-v2/mats-and-levels/LAYOUT.md` and `HANDOFF.md` in the repo (branch `docs/mats-and-levels` until it is merged).

## The stage
- Drawn at **1920 x 1080** and scaled as one piece. All numbers here are stage pixels. Never turn them into vw or %.
- **Layers, back to front:** the table with both mats, the board (Bank, Active, Place, attacks panel, "VS"), the hand.
- **Only the mats tilt.** Cards, panels, hand and text stand flat, sharp and straight on top.

## Playmats
- Both mats lie on **one** tilted plane: `perspective: 1700px`, `rotateX(24deg)`. Never tilt each mat on its own.
- A mat is **1400 x 408**, corners `r-mat`, shadow `sh-mat`. The art is 2800 x 816 (`assets/mat-art/<id>.webp`) and fills the whole mat.
- **Smoked glass:** a dark see-through layer over the art and one soft shine. No border, outline, frame or faded edge.
- **The opponent's picture is turned 180 degrees**, so it faces them. Only the picture, never the light, the cards or the text.
- **No mat worn = no mat there.** The cards stay on the same pixels in all four cases: both, only you, only them, none.
- Very red or busy mats (Ronnie's Kitchen, Silverstone, Pre-order Market) and Bank Chilling get `brightness(.72) saturate(.8)`.
- **Choosing art:** cards cover the middle, so the subject sits far left or far right. Dark overall. Red and blue work best. No real brand names.

## Rows and hand
- Each row is centred on its own mat. "VS" sits in the gap between the mats, without lines beside it.
- The attacks panel is level with the middle of your Active.
- The hand sits 24px lower than before, partly off the screen, and covers the front of your mat a little. A lifted card shows completely, 6px above the edge.
- On squarer screens (1280 x 800) there is a gap between your mat and the hand. That is correct.

## Colour and light
- **Blue is you (`side-you`), red is them (`side-them`).** No mint and no orange on this board.
- Actives: `light-you` / `light-them`. Bank cards and the Place card: soft white `light-card`. Never a ring.
- **Choosing a target:** legal targets pulse in their side's colour, both mats go darker, and every other tile goes darker but not see-through.
- Tiles follow **FieldTile**.
