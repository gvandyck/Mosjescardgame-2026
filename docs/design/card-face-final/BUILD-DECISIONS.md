# Building the 30 Nov design package: Gandalf's decisions (30 Nov 2026)

These answer the open points in `CLAUDE_CODE_PROMPT.md`, `HANDOFF.md` and `PACKS-UPDATE.md`. Where they differ from those files, this file wins.

| Question | Decision |
| --- | --- |
| Base branch | **`ui/card-face-final`, cut from `proto/bench-v2`** (not from `main`): the Eclipse pack, the rip, holo and slabs already live there. The design docs come in through a merge of `design/card-face-final`. |
| Which game first | **The Bench v2 prototype** (`prototypes/bench-v2/`). The live 2.0 game (`src/ui`) comes later, if at all. |
| Card numbers | In the order of `deck.json`, fixed from now on; new cards get #026 and up. Mosjes #001–008: Jeffrey, Michelle, Alyssa, Gandoe, Youri, Coert, Ronald, Binti. Energy #009–011: Physical, Digital, Creative. Special Energy #012–015: Kannetje Melk, Ronald Kip, Dikke Jonko, Varkenspootjes. Piecies #016–020: Te Hard Gaan, Kleine Taks, Rebouleh, Kan het?!, Bowie & Stormey. Snelle #021–022: The Protector, Ff Haaltje Nemen. Places #023–025: Gym, Arcade, Bank Chilling. (`reference.html` shows Kleine Taks #016, The Protector #020, Gym #022: that's a slip; this list wins.) |
| Which pack slot can be foil | **Only the last card of a pack** can be Holo or Confetti, in boosters and in the free pack. |
| Holo odds | **1 in 5 packs** (was 1 in 3). Confetti stays **1 in 100 packs** (from `PACKS-UPDATE.md`). |
| The save | **Start fresh**: the new save keeps a list of copies, each with its own `finish` and four condition scores. The old local save is not converted. |
| Board tiles | **Plain for now**: Holo and Confetti show on the full card (hand, inspect, Collection, packs, slabs), not on the 140 px tiles. |
| Order | Card face → finishes (+ save per copy) → Eclipse pack in black + Obby red (+ brand red in the Shop) → slabs with condition and the Obby grail. Screenshots for Gandalf after each step. |

## Check on every screenshot (from Claude Design)
- The pip letters P, D, C, S sit dead centre.
- Edge labels and the breaks in the kind line at hand size (88 px): clipping shows there first.
- The Confetti light follows the pointer; the rainbow kind line is faint, not loud.
- The rip on the phone: dragging doesn't scroll the page.

## Progress
- **Step 1, card face: done 30 Nov** on `ui/card-face-final`. The renderer (`prototypes/bench-v2/js/mosjes-cards.js`) and `css/mosjes-ui.css` follow `card-face.css`: kind line, edge labels with the card number, one text inset, kind tag, vector pip glyphs, the Energy card renamed and on seigaiha. `deck.json` has `number` on every card. Check page with every card at full and 88 px: `prototypes/bench-v2/cards.html`.
  - One addition to `card-face.css`: `.mc { text-align: left }`. Without it a screen that centres its content (the Collection grid) centred the card text too.
  - Measured: every pip is round and its letter is within 0.01 px of the centre; no edge label is clipped at 88 px. All 52 Playwright tests and the engine tests pass.
  - Holo still uses the old foil until step 2.
