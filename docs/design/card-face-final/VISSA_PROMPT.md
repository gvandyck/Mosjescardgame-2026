# Claude Code prompt: add the Vissa finish (7 Dec 2026)

Add a fourth card finish, **Vissa**, next to Normal, Holo and Confetti. "Vissa" is the name in the game and the code. It was called "Waved" on the design canvas.

## Where to look (branch `design/card-face-final`)

All files are in `docs/design/card-face-final/`:

- `assets/vissa.svg`: the Vissa tile, seigaiha scales where each scale has its own strength. Do **not** use `assets/seigaiha.svg`. That one is the even Energy-card background.
- `card-face.css`: search for `fin-vissa`. Vissa reuses the Confetti layers (`.pat-base`, `.pat-glow`, `.pat-lit`, their `.b` twins, `.foil`). Only the tile (`18em × 6em`), the base strength (22%) and the still patches are different.
- `reference.html`: shows Gandoe and Kleine Taks in Vissa, both at rest and live. The light follows the pointer. This is the target look.
- `HANDOFF.md` (Finishes section) and `PACKS-UPDATE.md` (glow colour and odds).

## What to build

1. Add `'vissa'` to the finish of an owned copy: `'normal' | 'holo' | 'vissa' | 'confetti'`.
2. Render a Vissa copy with the same markup as Confetti, with `.fin-vissa` instead of `.fin-confetti`. It has the faint rainbow kind line and the ✦ after the number, like the other foils.
3. Pack odds: Vissa about **1 in 20 packs** on any card. This is a **placeholder**, so keep it in one constant. Confetti stays 1 in 100 and Holo stays about 1 in 3. A pack gets at most one finish upgrade, and the rarest one wins.
4. Pack opening: a face-down Vissa copy glows soft blue `#86c9ff`. The finish glow wins over the rarity glow.
5. Collection, Store drop rates and the slab: show Vissa wherever Holo and Confetti appear. Only a Confetti 10 gets the red grail slab. A Vissa 10 gets the normal slab.

## Rules

- Follow `CLAUDE.md`: start with `/gsd-discuss-phase`, work on a new branch (e.g. `feature/vissa-finish`) and never commit to `main`.
- Do not change the Holo or Confetti look.
- If anything above clashes with the code or the docs, stop and ask. Don't guess.
- Verify in a real browser with Playwright: a Vissa Mosje and a Vissa Piecie at 440px and 88px, compared against `reference.html`. Also a pack that forces a Vissa pull. Then run the full verification sequence from `CLAUDE.md` (`node --check …`, `npm test`) and keep it green.
