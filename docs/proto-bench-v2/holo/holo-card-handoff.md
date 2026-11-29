# Obby Card Game 2.0 — Holo Card Inspect Effect, Handoff for Claude Code (29 Nov 2026)

Approved by Gandalf on 29 Nov 2026 ("amazing!") after one round of softening. Working prototype: `holo-card-prototype.html` (sent alongside this file; open it in a browser, it's the reference for look and feel).

## What it is
A card in the collection/hand that:
1. **Tilts toward the pointer:** the side under the pointer lifts toward the viewer, so each corner leans its own way.
2. **Catches the light:** a glare spot follows the pointer on every card; **foil cards** also get a rainbow holo wash, fine foil lines, a light sweep and three glints that move with the pointer.
3. **Pops out on click:** flies to the screen centre, scales up to fit and spins one full turn (the card back shows halfway), then stays tiltable. Click again, click the dim backdrop or press Esc to send it back (it spins back the other way).

## Rules for the build
- **Branch only** (e.g. `feat/holo-inspect`), never commit to main; keep all tests green before any merge. Merge only when Gandalf says so.
- Use the **real card renderer** (locked full-art layout from `Card Design Lock.md` / `Card Design Spec.md`); the prototype redraws the face by hand only for the demo. Don't copy its card markup; copy the **behaviour and layers**.
- **Foil only where the spec says:** Ultimates and ★★★★★ (limit-1) cards. In the prototype Coert and FPS West are foil just for the demo.
- **No code from `simeydotme/pokemon-cards-css`** (GPL-3.0). The prototype's code is our own; use that.
- No new libraries needed (plain CSS + ~80 lines of TS). If the UI is React, wrap it in a component/hook; the maths stays the same.

## Behaviour (values approved after "make it softer")
Spring per value, run in one `requestAnimationFrame` loop that stops when everything is still:
`vel += (target - v) * k; vel *= 1 - d; v += vel`

| Value | k (stiffness) | d (damping) | Target |
|---|---|---|---|
| rotateX / rotateY | 0.035 | 0.38 | `ry = -(px - 50) / 5` (±10°), `rx = (py - 50) / 4` (±12.5°); px, py = pointer in % of the card rect |
| light position mx / my | 0.04 | 0.36 | pointer % (50 / 50 at rest) |
| light opacity o | 0.04 | 0.40 | 1 on hover, 0 on leave |
| pop translate x / y, scale | 0.022 | 0.42 | to viewport centre; scale = min(0.88·vw / w, 0.86·vh / h, 3), never below 1 |
| spin | 0.016 | 0.36 | on open `spin.v += 360`, on close `spin.v -= 360`; target stays 0 |

- Transform on the card: `translate3d(tx, ty, 0) scale(s) perspective(900px) rotateY(ry + spin) rotateX(rx)`; card has `transform-style: preserve-3d`, both faces `backface-visibility: hidden` (+ `-webkit-`), back face `rotateY(180deg)`, `overflow: hidden` on the faces (not on the 3D parent, or Safari flattens).
- On pointer leave all tilt and light targets go back to rest.
- Pop-out: measure the **slot** (untransformed placeholder) rect, not the card. Raise the slot's z-index above a fixed dim backdrop (`rgba(5,5,10,.82)` + 5 px blur). Recompute on resize and scroll. Only one card open at a time.
- While open, `touch-action: none` on the card so a finger drag tilts instead of scrolling.
- **Reduced motion:** springs snap, no spin, tilt ×0.3, glints static.

## Light layers (CSS variables set from the springs)
`--mx --my` = light position %, `--bx --by` = 50 + (m − 50)·0.5 %, `--sx` = 100 − mx %, `--o` = opacity.
- **Glare (every card, every face):** radial gradient at `--mx --my`, white .8 → white .25 at 22 % → black .45, `mix-blend-mode: overlay`, opacity `--o`.
- **Holo (foil, inside the art window so it hits the art):** a 115° repeating rainbow (`#FF5FC4 #FFD36E #6DFFC9 #62A0FF #C58BFF`, size 400 %, position `--bx --by`) screened over 35° fine white foil lines; `mix-blend-mode: color-dodge`, `filter: brightness(.75) contrast(1.5) saturate(1.3)`, opacity `.18 + o·.62`.
- **Sweep (foil):** 105° white band (.4) 24 % wide, size 300 %, position `--sx`, screen blend, opacity `--o`.
- **Glints (foil):** the three Tier 5 glints from the spec, twinkle 3.2 s, opacity `.35 + o·.65`.
- **Open point, Gandalf to decide:** the prototype's foil is stronger than the spec's "keep tier 5 faint". Make the holo strength one constant (`HOLO_STRENGTH`, default 0.5 of the prototype) so it can be tuned in playtests.

## Where it goes
1. Collection / deck builder: click a card → inspect pop-out (this whole effect).
2. Hand and detail panel: tilt + light only (no pop-out), smaller range is fine.
3. Board tiles: no tilt (too busy during play); maybe glare on hover only, ask Gandalf.

## Done when
- Effect works on mouse and touch, in Chrome, Firefox and Safari.
- Back face uses the real chosen card back (`Card Back.md`).
- No layout jumps; 60 fps with ~20 cards in the collection (loop stops when idle).
- Tests green, on a branch, screenshots/GIF for Gandalf before merge.
