# Display case and trophy cabinet screens (8 Dec 2026)

Branch `claude/screen-showcase-179e6f`. Not pushed, not released. No `firestore.rules` change. No live data written.

## What is in it

- **Profile, yours:** the free row of 3 stays until you buy a case. Buy 6, then 9 (level 20), then rent the 4th column
  (12). The picker goes up to as many slabs as your case holds. Trophy cabinet: place Brons/Zilver/Goud, buy
  De Gouden Mos, "All trophies" list.
- **A friend's:** their case and placed trophies, without prices or rent.
- The level-up screen now says "Unlocked: the display case" (set in `case-ui.js`).

## New files (in `prototypes/bench-v2/`)

- `js/app/case-ui.js`, `js/app/trophy-ui.js`, `js/app/trophy-art.js`, `css/screens/showcase.css`
- **The rent look, reusable:** `js/app/rent-card.js` + `css/rent-card.css`.
  `MosjesRentCard.html(me, itemId, { name, thumb, after })` and `MosjesRentCard.click(ev, redraw)`.
  The shop chat copied both unchanged: keep one copy when merging.

## Shared files touched

- `index.html`: 2 stylesheet links (after `profile.css`) and 4 scripts (after `flex-share.js`).
- `js/app/profile.js`: the old showcase and picker are gone (now in `case-ui.js`); two empty slots, filled by
  `MosjesCaseUI` and `MosjesCabinetUI`, on your Profile and on a friend's.
- `tests/proto-bench-v2/level-screens.spec.js`: expects the new unlock line next to the booster.
- Not touched: `router.js`, `slabs.js`, `sinks-config.js`, `firestore.rules`.

## Tests

- `tests/proto-bench-v2/showcase.spec.js` (phone and 1920×1080).
- `tests/proto-bench-v2/cloud/showcase-live.spec.js`: two players on the emulator with the real rules, nothing refused.
  Ran before the last merge of `bench-live`, which did not change the rules. Needs the rules that are live now.

## Added beyond the design (Gandalf can veto)

- A × to close a "Gone" message, and a confirm before buying a case or renting again.
- The trophy texts are a first draft (`trophy-art.js`).

## Limits

- A friend's case and cabinet update when you open their profile again, not while it is open.
- The small slab labels in the case are styled on the current label class names (`showcase.css`): if those change,
  check the case.
- Still open from `code-profile-flex.md`: should Traded Slabs count for the set and Collection trophies? Today they do.
