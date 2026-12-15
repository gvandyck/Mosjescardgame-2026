# Building the 30 Nov design package: Gandalf's decisions (30 Nov 2026)

These answer the open points in `CLAUDE_CODE_PROMPT.md`, `HANDOFF.md` and `PACKS-UPDATE.md`. Where they differ from those files, this file wins.

| Question | Decision |
| --- | --- |
| Base branch | **`ui/card-face-final`, cut from `proto/bench-v2`** (not from `main`): the Eclipse pack, the rip, holo and slabs already live there. The design docs come in through a merge of `design/card-face-final`. |
| Which game first | **The Bench v2 prototype** (`prototypes/bench-v2/`). The live 2.0 game (`src/ui`) comes later, if at all. |
| Card numbers | In the order of `deck.json`, fixed from now on; new cards get #026 and up. Mosjes #001–008: Jeffrey, Michelle, Alyssa, Gandoe, Youri, Coert, Ronald, Binti. Energy #009–011: Physical, Digital, Creative. Special Energy #012–015: Kannetje Melk, Ronald Kip, Dikke Jonko, Varkenspootjes. Piecies #016–020: Te Hard Gaan, Kleine Taks, Rebouleh, Kan het?!, Bowie & Stormey. Snelle #021–022: The Protector, Ff Haaltje Nemen. Places #023–025: Gym, Arcade, Bank Chilling. (`reference.html` shows Kleine Taks #016, The Protector #020, Gym #022: that's a slip; this list wins.) |
| Which pack slot can be foil | **Only the last card of a pack** can be Holo or Confetti, in boosters and in the free pack. |
| Holo odds | **1 in 4 packs (25%) since 15 Dec** (was 1 in 5, before that 1 in 3). Confetti stays **1 in 100 packs** (from `PACKS-UPDATE.md`). |
| The save | **Start fresh**: the new save keeps a list of copies, each with its own `finish` and four condition scores. The old local save is not converted. |
| Board tiles | **Plain for now**: Holo and Confetti show on the full card (hand, inspect, Collection, packs, slabs), not on the 140 px tiles. |
| Order | Card face → finishes (+ save per copy) → Eclipse pack in black + Obby red (+ brand red in the Shop) → slabs with condition and the Obby grail. Screenshots for Gandalf after each step. |

## Answered by Claude on Gandalf's request (1 Dec: "answer the questions for me")
| Question | Answer |
| --- | --- |
| Free weekly pack Holo chance | Stays **5%** (his 1 in 5 was about boosters; the free pack is a small extra). Confetti 1% in both. |
| Mint bits outside battle | Avatar ring, nav marker, packs-to-open box, Collection meter, pack picker and slab pick: **Obby red**. Small links: white (no small red text on dark). **Mint stays** for NEW tags, the free pack (its design glow is mint) and focus rings. In battle nothing changes. |
| Card back | Kept as it is (Gandalf, 30 Nov). |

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
- **Step 2, finishes + a save per copy: done 30 Nov.**
  - `css/finish.css` is generated from `card-face.css` (FINISHES + MOTION) by `tools/make-finish-css.cjs`; run it again when the design file changes. `renderCard(card, { finish, anim })` draws the Holo / Confetti layers inside the art; `anim` only for a card that is big on screen (pack reveal, Collection viewer, slab detail). Hovering a card moves the finish too; `js/holo.js` drives the light from the pointer with the reference's variables.
  - The old holo foil (rainbow wash, sweep, white glare) is gone. The tilt glare on cards is the design's soft one; a slab's plastic case keeps its stronger glare.
  - Save v2 (old saves are dropped, as decided): `copies {cardId: [{ finish, scores }]}`, with `collection` kept as the count (`js/app/copies.js`). The four condition scores are rolled when a copy becomes yours (grade odds still 29 Nov's until step 4). Slabs store the copy's `finish`.
  - Packs: the last card rolls Confetti 1% then Holo (boosters 20%, free pack 5% as before); a Confetti copy is always revealed last. Face-down glow: Confetti uses the rainbow glow for now (exact glows are step 3). The Store's drop rates list ✦ Confetti.
  - The Collection grid shows the shiniest copy you own (×n · ✦m); the viewer lists Holo and Confetti copies.
- **Step 3, Eclipse pack in black + Obby red: done 30 Nov.**
  - `img/eclipse-art.svg` is now made from the design's `assets/eclipse-pack.svg` (`tools/make-eclipse-pack.cjs` strips its text, pill and crimps; those stay HTML / `eclipse-top.svg`, crimps gunmetal). Pack text red per PACKS-UPDATE, solid red pill, red sheen and tear glow, no ★ row.
  - Free weekly pack: the same Eclipse pack, "FREE WEEKLY PACK" and "3 CARDS · FREE", soft mint glow (Store tile and rip screen).
  - Face-down glows: design colours and motion (Confetti rainbow with a slow hue shift) but at about **half** the design's strength, because Gandalf said on 30 Nov the glow was too much. Hints under the face-down row: "A golden glow…", "A shimmering glow… Holo!", "Rainbow confetti… the top pull!".
  - Brand red: tokens `--brand-red` / `--brand-red-text`, `--ui-accent-2` is now Obby red; every `.btn.primary` outside battle (`#screen`) is red with white text. The game keeps mint.
  - **Not done, on purpose:** the card back stays as it is. The PackOpening notes want its ring soft red, but `CLAUDE_CODE_PROMPT.md` says not to touch card backs (and `card-face-final/` wins). Ask Gandalf.
- **Step 4, slabs: done 1 Dec.**
  - Grade odds 10: 6, 9: 14, 8: 30, 7: 28, 6: 12, 5: 6, 4: 3, 3: 1 (`js/app/copies.js`).
  - Condition on the card: `renderCard(card, { condition: scores })` wraps the print in `.print` and adds `.band`, `.scr`, `.wear`; the variables follow `level = ((10 − score) / 7) ^ 0.7` and the centering table. CSS `css/condition.css`, copied from the SlabGrades preview and scoped to `.mc-cond`. Shown on every slab (Slabs screens and the Collection's showcase) and in the Condition close-up (Collection viewer, Slab a card); the hand, board and grid stay clean.
  - The old slab extras are gone: the rainbow wash and light sweep over every slabbed card (`.sfoil::before`, `.shine`) and the fake close-up shifts (`.cond-look c1/s1/k1`). A Normal card in a slab no longer shines.
  - The Obby grail: a Confetti copy that grades 10 gets the red label, the Obby mark, OBBY GRAIL and a rainbow edge, with the red + pink + blue glow; on the slab screens and the Collection showcase. Other 10s keep the white label.
- **Next:** Gandalf's go to merge `ui/card-face-final` into `proto/bench-v2`, then try it on the Pixel.

## Wavey (7 Dec 2026): Gandalf's calls, over WAVEY_PROMPT.md / PACKS-UPDATE.md
| Question | Decision |
|---|---|
| Rank and odds | Wavey is the **top** foil, above Confetti: **3 in 1000 packs since 15 Dec** (was 1 in 500; `data/packs.json` `waveyPct`), any card. **Not** listed in the Store's drop rates (the brief's "1 in 20, between Holo and Confetti" does not apply). |
| Holo odds | Unchanged: 1 in 5 boosters (the brief's "about 1 in 3" is old). |
| Grade floors | A foil never drops below: Holo 8, Confetti 8.5, Wavey 9.5 (`config.finishMinGrade`). Copies owned before keep their grade. |
| Face-down glow | None (his 6 Dec call stays). The soft blue `#86c9ff` shows in the flip build-up. |
| Grail slab | Only a Confetti 10, as in the brief. |
| Prices (placeholders) | Market ×15, raw sell ×30. |

## Every card in every version (7 Dec 2026): Gandalf's rule, over the Common / Uncommon / Rare labels above
"Mosjes moeten ook in common kunnen bestaan... ALLE KAARTEN KUNNEN IN ALLE VORMEN BESTAAN, van common tot confetti/wavey."
| Question | Decision |
|---|---|
| Which card you pull | Only its strength decides it (stronger = rarer). Any card can sit in any slot. A booster holds 0.5 Mosje on average (`tools/make-card-values.cjs` solves the weights for that). |
| Which version | The same for every card: Common (the plain copy, `finish: 'normal'`), Holo, Confetti, Wavey. Only the last card of a pack can be shiny; odds, grade floors and prices unchanged. |
| Shake before a flip | Only a Holo, Confetti or Wavey copy; a Common one flips at once, a Mosje too. |
| Labels | Cards have no rarity any more. `data/packs.json` `rarity` is only a hidden price group (grading fee, deals, base price). |
| Drop chances | Not shown anywhere: no Drop rates box, no percentages in the card list ("remove chances of droprates, makes it more exciting"). |
| Wavey stays secret (7 Dec) | Only the player who pulled it sees it: no Market filter, stock, listing, trade or sale, and never on a friend's view ("keep any mention of wavey out of the UI/market for now"). Rule in `js/app/copies.js` `secret()`. |

## No frame line on Mosjes (15 Dec 2026): Gandalf's decision, over the 30 Nov design
"Try remove the colored line from the Mosje slabs, it looks off. The lines are purposefully only for other type cards."
- A Mosje has the clean black frame in every finish, Confetti and Wavey included, everywhere the card face is drawn (slabs, loose cards, zoom, packs, battle, Market). Piecie, Place, Snelle and Energy keep their line. Check: `tests/proto-bench-v2/mosje-no-line.spec.js`.
