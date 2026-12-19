# Card wear v4: build context (discuss step, 19 Dec 2026)

Branch `ui/card-wear-v4` (from `origin/bench-live`). Spec: `README.md` next to this file. Waits for Gandalf's OK before code.

## How condition is drawn today (v3)
- `js/mosjes-cards.js`: `renderCard(card, { condition })` wraps the face in `.print` and adds layers.
  `wearKey` = card id + four flaw values (the seed). `conditionVars` sets centering (`--cx/--cy`, 4 fixed `DIRS`),
  corner chips (`--k0..3`, `--o0..3`) and `--fold`. `conditionLayers` adds `.wear` (white corner glow), `.fold`
  (page-curl triangle), `.crease` + `.rim` (from `MosjesCreases`), `.scrape` (grey paint scrapes), `.gem`.
- `css/condition.css`: v3 styles; corners are a `clip-path` polygon (`.mc-chip`); on foils only `.rim` blends.
- `js/mosjes-creases.js`: creases + `MosjesWearRandom` (seeded random).
- `js/app/wear.js`: after a match, 1 in 10 played cards loses 1 point on one of 4 parts (centering included).
- Condition cards show up in 9 places: collection, card pop-up (grade-pop), cond-zoom, slabs (case, look closer,
  pick), packs, box moment, auto-open. All go through `renderCard`, so one change covers them all.

## Plan: change and reuse
Reuse: `wearKey`, `flaws`, `MosjesWearRandom`, corner order, the `.print` wrapper, `MosjesCreases` (+ 6 lines for
crease characters), the `.gem` rule, the 9 call sites untouched.

Change:
- `mosjes-cards.js`: replace `conditionVars`/`conditionLayers` with the v4 drawing (centering at any angle, rounded
  corners + fibre arc + fold line, Chips edges, scratches, ink flaws, wrecked rub at 4 and lower, foil glints).
  Split into a new small file `js/mosjes-wear-look.js` so the cards file stays small. Drop prototype-only parts
  (edge-style switch, "edges" print mode, `opts.copy`, `MosjesCreasesV4`).
- The big shared SVG filters go ONCE into one hidden `<svg>` per page instead of inside every layer of every card
  (the prototype repeats them ~12 times per card); only the per-card rub mask gets a unique id (counter).
- `css/condition.css`: v3 rules out (`.wear`, `.fold`, `.scrape`, `.mc-chip` clip-path, old hidden layers), v4 blend
  modes in. Hover light uses its own variables (`--wx/--wy`), because `holo.js` already uses `--lx/--ly`.
- Foils (phone speed): measure with foil-cost/foil-shimmer + a frame-time check; if slower, merge layers / drop
  blends on foils first (as today: v3 blends only the crease rim on foils).
- `js/app/wear.js`: wear after a match picks from corners, surface, print only. Update `wear.spec.js`.
- Tests: centering never drops, same card + scores = same marks, crease character ranges, unique ids with many cards.

## Open questions for Gandalf
1. Wear after a match without centering: keep the total chance at 1 in 10 (each of the 3 other parts gets a bit
   more likely), or keep each part as likely as now (total chance drops to 3 in 40)?
2. Existing copies look different once (new centering direction, new crease shapes). There is no update-note screen
   in the game: one-time pop-up for players, or only mention it in the PR / docs?
