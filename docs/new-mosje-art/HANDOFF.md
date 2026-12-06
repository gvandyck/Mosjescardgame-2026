# Handoff: link new Mosje art into the live 2.0 game (bench v2)

Written 5 Dec 2026 by Claude (chat). For Claude Code in the local repo.

## Goal

Six Mosjes in the live 2.0 game have no art, and two new draft Mosjes come with art. Their art is now ready.
Link it in the game data, so the cards show art instead of the empty wave pattern.

| Card in the live game (`MOSJES_DECK`) | Art file (in this folder) |
|---|---|
| Parkour West, The Flow Fighter | `Parkour West The Flow Fighter.png` |
| FPS Coert | `FPS Coert.png` |
| Tuk, The Healing Spirit | `Michelle The Healing Spirit.jpeg` |
| Flightsim Coert | `Flightsim Coert.png` |
| Cless, The Grinder | `Cless The Grinder.png` |
| Jeffrey, The Maple | `Jeffrey The Maple.png` |

Two more Mosjes are **new cards** that don't exist in the 2.0 set yet. Add them as **draft** cards (not FINAL; numbers are placeholders for playtesting), with art:

| New card | Art file |
|---|---|
| Aad, The Master Key | `Aad.png` |
| Chris, Widestance | `Dancing DDR Chris.png` |

Chris, Widestance is **not** Chris, The Beatmaker. That is a different, existing Mosje; leave it as it is.

### Aad, The Master Key (draft)
- Creative Mosje · HP 120 · Weakness Physical · Retreat 2
- **Sleuteltje Bijmaken** [C] — Search your deck for a tool and attach it to one of your Mosjes. Shuffle your deck.
- **Op Slot** [C**] 50 — Your opponent can't play Snelle during their next turn. If you have a Gandoe in play: +20.
- Who: Aad is Gandoe's father (70). His art: a workshop full of keys.

### Chris, Widestance (draft)
- Physical Mosje · HP 90 · Weakness Creative · Retreat 1
- **Stepchart** [P] — Look at the top 3 cards of your deck. Put them back in any order.
- **Full Combo** [P*] 20× — Roll 1 die until you roll 3 or lower. 20 damage for each 4+ before that.
- Who: Chris made lots of stepcharts for a dance game. His art: on a 4-arrow dance pad in a neon arcade.
- Open question for Gandalf: Full Combo is a dice attack, like Gandoe's Hocus Pocus. Keep it, or make it more predictable later.

How to add them:
- Follow the shape of the existing Mosjes in `data/deck.json` (id, number, kind, type, name, epithet, hp, weakness, retreat, attacks, art, artPos). Give each a new id (`aad-master-key`, `chris-widestance`) and the next free numbers. Mark them as draft or new the same way the other new cards are marked (look at how "Flightsim Coert" or "Tuk, The Healing Spirit" are marked, and copy that).
- Don't put them in the starter decks. They are booster or collection cards until Gandalf says otherwise.
- If an effect needs engine code that doesn't exist yet (searching for a tool; blocking Snelle; the roll-until-fail loop; "look at top 3 and reorder"), check first whether an existing card already does the same thing and reuse that code. If not: implement it with a test, or **stop and ask** Gandalf before inventing a new mechanic.
- `artPos` to start with: Aad `"50% 25%"` (his face and beard are high), Chris `"50% 20%"` (his afro and grin at the top; the pad is lower).

All eight art files are 928 × 1312 (Midjourney native, 5:7). Gandalf did the final touch-ups in Photoshop.

## How the live game was checked

On 5 Dec, the live page `https://eightytwenty.nl/Mosjescardgame/prototypes/bench-v2/` loads `MOSJES_DECK` with **71 cards**.
Every `art` path was requested from the server (relative to `/Mosjescardgame/`): **46 OK, 0 broken, 25 with no `art` field**.
The six Mosjes above are among the 25.

## ⚠️ Find the right branch first — do not guess

The branch checked out in the main folder (`docs/frontend-aesthetics`) is **not** the live game.
Its `prototypes/bench-v2/data/deck.json` is the old 30-card test deck.
The live 71-card deck comes from one of the bench-v2 branches or worktrees (`claude/bench-v2-*`, `feature/bench-*`, and so on).

1. Find the branch whose `data/deck.json` (or the file that generates `js/deck.js`) has **71 cards** and includes "Flow Fighter", "FPS Coert" and "Healing Spirit".
2. If more than one branch matches, or none does: **stop and ask Gandalf.** Do not pick one yourself (CLAUDE.md: when in doubt, stop and ask).

## Steps (once the branch is confirmed)

1. Make a new branch from it, for example `card/new-mosje-art-2-0`. Never commit to `main`.
2. Copy the eight art files to `assets/mosje-art/`, with the file names unchanged.
3. Add `art` (and `artPos`) to the three cards in `data/deck.json`. Edit the JSON, not `js/deck.js`. That file is generated; run `node tools/make-deck-js.cjs` afterwards. Suggested `artPos`, as a starting point to check:
   - Parkour West: `"50% 35%"` (he jumps across the top half)
   - FPS Coert: `"40% 35%"` (his face is left of centre)
   - Tuk, The Healing Spirit: `"50% 25%"` (her face is high in the frame)
   - Cless, The Grinder: `"50% 30%"` (axe raised high; keep his face clear of the name bar)
   - Jeffrey, The Maple: `"50% 25%"` (face and sword at the top)
   - Flightsim Coert: `"55% 40%"` (seen from behind; keep his head and the sunset screens clear of the name bar)
4. Open the game in a browser and look at each of the eight cards in the hand, on the field and in the popup. Make sure the face isn't cut off by the name bar or the text box. Adjust `artPos` if it is.
5. Run the checks from CLAUDE.md (`node --check …`, `npm test`) and keep them green.
6. Upload to the server: the eight art files to `/public_html/Mosjescardgame/assets/mosje-art/`, plus the changed deck files. Bump the cache version (the `?v=` on the scripts) so phones get the new data.
7. Check on the live page that `MOSJES_DECK` now has 73 cards (71 + Aad + Chris, Widestance), with 54 with art and 19 without. Once the Piecies from `docs/new-card-art/` are linked too: 58 with art, 15 without.

## Also worth knowing

- The old engine on GitHub (`src/data/mosjes.js`, branch `card/tuk-healing-spirit-art`) already links this art. That is a separate game and doesn't affect the live 2.0 game.
- The art from 1–2 Dec (Mouse, Protein Shake, Koksmes, Texas Pizza, Super Saiyan Mos and others) exists in the local repo, but the branch `docs/frontend-aesthetics` has never been pushed to GitHub. Pushing it is worth doing, so that art is backed up.
