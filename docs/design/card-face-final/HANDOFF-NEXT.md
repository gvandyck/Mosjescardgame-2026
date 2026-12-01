# Handoff: building the 30 Nov design package

> **1 Dec: step 4 is done too** (see BUILD-DECISIONS.md, Progress). All four steps are on `ui/card-face-final`; what's left is Gandalf's go to merge it into `proto/bench-v2`. The rest of this file is the 30 Nov handoff, kept for history.

## (30 Nov) pick up at step 4

**Start a new chat with:** *"Read docs/design/card-face-final/HANDOFF-NEXT.md and continue with step 4."*

## Where we are
- Branch **`ui/card-face-final`** (cut from `proto/bench-v2`, design docs merged in from `design/card-face-final`). Pushed, head `e469512`. **Not merged into `proto/bench-v2`**: Gandalf decides when.
- Steps 1–3 are done, tested and pushed. **Step 4 (slabs) is not started**: nothing changed yet.
- Every decision Gandalf made, plus what each step did: **`BUILD-DECISIONS.md`** (this folder). Read it first. The design: `HANDOFF.md`, `PACKS-UPDATE.md`, **`SLABS-UPDATE.md`**, `card-face.css`, `reference.html`; the slab preview is `docs/design/styleguide/components/SlabGrades/` (README + `preview.html`, its CSS is at lines ~215–260).
- Overall prototype status: `docs/proto-bench-v2/STATUS.md`.

| Step | State | Commit |
| --- | --- | --- |
| 1. Card face (kind line, edge labels + card number, vector pips, Energy rename) | done | `3b92e62` |
| 2. Holo + Confetti finishes, save v2 (a copy has its own finish + condition) | done | `895140a` |
| 3. Eclipse pack black + Obby red, free pack, glows, brand red outside battle | done | `e469512` |
| 4. Slabs: new grade odds, condition visible on the card, Obby grail | **next** | — |

## Step 4: what to build (from SLABS-UPDATE.md + SlabGrades)
1. **Grade odds** → `prototypes/bench-v2/js/app/copies.js` `ODDS`: 10:6, 9:14, 8:30, 7:28, 6:12, 5:6, 4:3, 3:1 (was 10:4, 9:16). Update `tests/proto-bench-v2/slabs.spec.js` "Odds: about 4 in 100 copies are a 10" to ~6.
2. **Condition on the card**, per copy, scaled by `level = ((10 − score) / 7) ^ 0.7` (0 at 10, 1 at 3):
   - Centering → `.print` wrapper around everything printed on the card, `transform: translate(--cx, --cy)`; x shift by score 9→0.8%, 8→1.6%, 7→2.4%, 6→3.2%, 5→4.2%, 4→5.2%, 3→6.2%, plus a smaller y.
   - Corners → `.wear` overlay at `opacity: --wear`; corners round by `--round` (up to 1.4em).
   - Surface → `.scr` overlay, screen blend, `opacity: --scr`.
   - Print → `.band` overlay at `opacity: --band`; `.print` gets saturate + hue-rotate by `--band`.
   - Copy the CSS from the SlabGrades preview ("Condition on the card itself"). The renderer (`js/mosjes-cards.js`) needs an opt like `condition: scores` that wraps the printed layers in `.print`, adds the three overlays and sets the variables. **Careful:** holo.js `layers()` and `isFoil` rely on `<article class="mc …">` and `</article>` at the end; finish layers live inside `.art`. Keep those working.
   - Where it shows (design: "the same in the Collection, the Condition close-up in SlabReveal and the slab"): the slab card, the Condition close-up (`condMarkup` in `js/app/slabs.js`, used by Collection's viewer and Slab a card). The old fake close-up classes there (`.cond-look c0 s0 k0`, `<i class="scr">`) should give way to the real condition on the card. The hand and the board stay clean.
3. **Obby grail** (Confetti copy that grades 10 only): label in brand red with white text, the Obby mark on the left (`assets/obby-mark.svg`, also in `prototypes/bench-v2/img/card/`), **OBBY GRAIL** instead of MOSJES GRADING, rainbow edge along the bottom, glow `--slab-glow-cf10`. Other 10s keep the white label + rainbow number. The case stays clear. Slab markup: `slab()` in `js/app/slabs.js`, CSS in `css/screens/slabs.css`; the Collection showcase slab is `slabHtml()` in `js/app/collection.js` (different markup: give it the grail look too).
4. **Check:** the slab wrapper `.sfoil::before` (css/screens/slabs.css) still lays a rainbow wash over EVERY slabbed card, from the 29 Nov "only the card is foil" rule. Since the finish is per copy now, a Normal card shouldn't shine: probably remove it (ask Gandalf if unsure).
5. Prompt's check list for slabs: a slab at grades 10, 7 and 3 and a Confetti 10, at phone and 1920×1080; screenshots to Gandalf.

## How Gandalf wants to work (keep doing this)
- **Work first, tests at the end** of a step (full suite once, then fix). Commit + push the step, then send ONE batch of 1920×1080 headless screenshots with a short caption.
- Ask with AskUserQuestion when the design leaves something open; never guess. One step at a time, his go before the next.
- Tests: `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` (52 + 1 tests, ~4 min; run in the background), `npx vitest run tests/proto-bench-v2`, `npm test` (3798), `node --check` on changed `.js`.
- Local server: `npx http-server . -p 5510 -c-1` from the repo root → http://localhost:5510/prototypes/bench-v2/ (also `cards.html` there: every card at full size, at 88 px, and the three finishes). `?godmode` = 9999 coins. Phone: `adb reverse tcp:5510 tcp:5510`.
- Never commit to `main` or `obby-2.0`; don't merge branches without his word.

## Open questions / things to tell Gandalf
- **Card back:** kept as it is (Gandalf, 30 Nov: "Keep it"). Done, don't ask again.
- **Glows at half strength** (his "glow is too much") instead of the design's 75 / 70 / 85 %. He hasn't objected.
- **Free pack Holo chance** stayed 5% (his 1 in 5 was about boosters). Not confirmed by him.
- **Small mint bits left outside battle** (dashboard avatar ring, "All boosters" link, free-pack-ready box). Offered to make them red; no answer yet.
- Parked from before ("later"): endless Bot vs Bot games (deck-out rule?) and the occasionally slow vs-Bot test.
- After step 4: merge `ui/card-face-final` into `proto/bench-v2` when he says so; update the MOSJES Design System artifact (https://claude.ai/artifact/YHFGVgMC6osn6Zmdp6xjYH) only if he asks — the repo copy in `docs/design/styleguide/` came from Claude Design.
