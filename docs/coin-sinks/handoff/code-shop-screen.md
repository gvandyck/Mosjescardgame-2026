# Looks shop: profile pictures, foil frames, playmats (screen-shop chat, 8 Dec)

Branch `ui/shop-screen`, with bench-live eaced82a merged in (8 Dec, evening). Local: not pushed, rules not deployed,
no live data written.

## What is built
- `#looks`, opened from the Shop: buy, rent, wear and take off. Bought things are worn straight away.
- What you wear shows on Profile, the friends list, a friend's profile, Auto battle, the VS splash and the battle
  (pictures in both bars, playmat under each side).
- Holo, Confetti and Wavey are frames (`frame-*`, `wear.frame`) around your own picture, no longer pictures.

New files: `js/app/pics.js`, `js/app/looks.js`, `css/pics.css`, `css/screens/looks.css`, `img/pics/*.webp`,
`tests/proto-bench-v2/looks.spec.js`.

## Rent card: one for both chats
I use the display case chat's `js/app/rent-card.js` + `css/rent-card.css`, an unchanged copy. **At merge: if the two
copies differ, take theirs.** I call only `MosjesRentCard.html(me, id, { name, thumb, after })` and
`MosjesRentCard.click(ev, redraw)`.

## Shared files touched
- `index.html`: css and script tags (`pics`, `rent-card`, `looks`).
- `js/app/store.js`: one line, the door to Looks. `js/app/app-nav.js`: `looks` belongs to Shop.
- `js/app/profile.js`: three avatars use `MosjesPics`; your own links to `#looks`.
- `js/app/autobattle.js`, `autobattle-pool.js`, `flex-share.js`, `flex-shop.js`: pictures and the `frame` slot.
- `js/app/sinks-config.js`: 10 pictures and 3 frames replace the placeholder pictures; `reasons.frame`;
  `level.announce.playmats`.
- `js/ui/board.js`, `fx-vs.js`, `fx-api.js`: pictures and mats in battle.
- Tests: `flex-shop.test.ts`, `flex-rules-sync.test.ts`, `cloud/flex-rules.cloud.mjs`.

## firestore.rules (deploy BEFORE the code)
`wear`, `benchDecks` and `benchFlex` accept `frame` (`frame-holo|confetti|wavey`); the picture ids are the 10 new ones.
**Not tested on the emulator** (no `firebase` tool in this worktree). Run `npm run test:bench-cloud` before deploying.

## Tests run (after the merge, own BENCH_PORT)
`vitest run tests/proto-bench-v2` 385 passed. Playwright, 395px and 1920x1080: 99 of 101 across the related specs, then
`looks`, `store`, `trader`, `gifts` 23 passed on the newest merge.
**Two fail on plain bench-live too (checked), not from this branch:** `desktop-nav.spec.js:63` (Market now has 3 banners,
the test expects 2) and `phone-width.spec.js:159` (Market page 5010px high, limit 5000).

## Gandalf's answers (8 Dec), already built this way
1. Sleeves: left out until there is art.
2. Playmats: sell the four with art (Gym, Arcade, Bank Chilling, Woonkamer). Het Podium and Ronnie's Kitchen (the
   rented ones) appear by themselves once their card has art.
3. Pictures: all 10 at 50.000; the placeholder pictures without art are removed.

## Not done
Home's top bar still shows initials. No Market sales history. The turning frames are not timed on a real phone.
