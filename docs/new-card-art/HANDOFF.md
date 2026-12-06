# Handoff: new Piecie art for the live 2.0 game (bench v2)

Written 5 Dec 2026 by Claude (chat). For Claude Code in the local repo.
Same approach as `docs/new-mosje-art/HANDOFF.md`. Read that file first: it explains how to find the branch the live game is built from. Do not guess; if it isn't clear, stop and ask Gandalf.

## Art ready to link

| Card in the live game (`MOSJES_DECK`) | Kind | Art file (in this folder) | Copy to |
|---|---|---|---|
| Hawaiishirt | Piecie · Tool · Gear | `Hawaiishirt.png` | `assets/piecie-art/` |
| Dumbbells | Piecie · Tool · Gear | `Dumbbells.png` | `assets/piecie-art/` |
| Shhh, popo komt! | Piecie · Trick | `Shhh popo komt.png` | `assets/piecie-art/` |
| Laat me chillen! | Piecie · Trick | `Laat me chillen.png` | `assets/piecie-art/` |

All four are 928 × 1312 (Midjourney, 5:7). Hawaiishirt and Dumbbells use `assets/piecie-art/Mouse.png` as their style reference, so they belong to the same falling-object series as Mouse, Koksmes and Protein Shake.

Suggested `artPos`: `"50% 40%"` for Hawaiishirt and Dumbbells, the same as Mouse. For Shhh, popo komt!, try `"50% 35%"`: the friends in the second-floor window are the joke, so keep that window clear of the name bar. For Laat me chillen!, try `"50% 45%"`: keep the hooded figure and the bubble with the sparks in view. Check them on the card in the hand, on the field and in the popup.

## Steps

Same as in `docs/new-mosje-art/HANDOFF.md`: work on a branch, edit `data/deck.json` (not the generated `js/deck.js`), run the checks, upload the art files and changed deck files to the server, bump the cache version, and confirm on the live page.
