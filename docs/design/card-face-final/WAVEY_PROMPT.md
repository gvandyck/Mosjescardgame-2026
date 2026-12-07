# Claude Code prompt: add the Wavey finish (7 Dec 2026)

Add a fourth card finish, **Wavey**, next to Normal, Holo and Confetti. "Wavey" is the name in the game and the code. It was called "Waved" on the design canvas.

## Where to look (branch `design/card-face-final`)

All files are in `docs/design/card-face-final/`:

- `assets/wavey.svg`: the Wavey tile, seigaiha scales where each scale has its own strength. Do **not** use `assets/seigaiha.svg`. That one is the even Energy-card background.
- `card-face.css`: search for `fin-wavey`. Wavey reuses the Confetti layers (`.pat-base`, `.pat-glow`, `.pat-lit`, their `.b` twins, `.foil`). Only the tile (`18em × 6em`), the base strength (22%) and the still patches are different.
- `reference.html`: shows Gandoe and Kleine Taks in Wavey, both at rest and live. The light follows the pointer. This is the target look.
- `HANDOFF.md` (Finishes section) and `PACKS-UPDATE.md` (glow colour and odds).

## What to build

1. Add `'wavey'` to the finish of an owned copy: `'normal' | 'holo' | 'wavey' | 'confetti'`.
2. Render a Wavey copy with the same markup as Confetti, with `.fin-wavey` instead of `.fin-confetti`. It has the faint rainbow kind line and the ✦ after the number, like the other foils.
3. Pack odds: Wavey about **1 in 20 packs** on any card. This is a **placeholder**, so keep it in one constant. Confetti stays 1 in 100 and Holo stays about 1 in 3. A pack gets at most one finish upgrade, and the rarest one wins.
4. Pack opening: a face-down Wavey copy glows soft blue `#86c9ff`. The finish glow wins over the rarity glow.
5. Collection, Store drop rates and the slab: show Wavey wherever Holo and Confetti appear. Only a Confetti 10 gets the red grail slab. A Wavey 10 gets the normal slab.

## Rules

- Follow `CLAUDE.md`: start with `/gsd-discuss-phase`, work on a new branch (e.g. `feature/wavey-finish`) and never commit to `main`.
- Do not change the Holo or Confetti look.
- If anything above clashes with the code or the docs, stop and ask. Don't guess.
- Verify in a real browser with Playwright: a Wavey Mosje and a Wavey Piecie at 440px and 88px, compared against `reference.html`. Also a pack that forces a Wavey pull. Then run the full verification sequence from `CLAUDE.md` (`node --check …`, `npm test`) and keep it green.
