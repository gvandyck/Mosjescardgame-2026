# Hand-off: no borders around cards in battle (22 Dec 2026)

Branch `ui/no-card-borders`, cut from `bench-live` `2fa828b`. **Built and tested, not merged, not deployed.**
The code is finished: the job is to review it, merge the latest `bench-live`, retest, and put it live once Gandalf says so.

## What Gandalf asked
"Remove the thick ugly borders around cards. The thick cyan and yellow: the cards don't have that." (VS splash and board.)

## What changed
| Where | Was | Now |
|---|---|---|
| Active on the board and in the VS splash | mint / orange ring | soft light behind the card (`--light-you` / `--light-them`) + shadow |
| Player pictures in the VS splash | 3px ring | soft light only |
| Card pop-up (`#popup .pcard`) | 2px ring | soft light; still mint / orange / red (KO) through `--pc-ring` |
| Legal target, empty Bank slot while dragging | thick pulsing mint ring | strong pulsing mint light (`--light-target`); the slot also gets a light mint fill |
| Benched tiles | 1px light line | shadow only (`--card-lift`) |
| Tile corners | `.9em` (13.8% of the width) | `--tr`, 5.45% of the width: the same corner as a real card (1.5 / 27.5) |

Files, all CSS under `prototypes/bench-v2/css/`: `mosjes-ui.css` (tokens, `.tile`, `pulse`), `battle-desk.css`, `game.css`, `fx-vs.css`.
Also the styleguide's `components/FieldTile/README.md`. No JS, rules, engine or save changes. The phone board uses the same `.tile`, so it changes too.

## Rules to keep
- No ring around a card: every `box-shadow` layer on a tile or pop-up card has blur. Never `0 0 0 Npx colour`.
- The coloured line inside Energy / Piecie / Snelle / Place cards is the FINAL card face. Leave it.
- The dashed empty slots ("De Bank", "No Place") and the keyboard focus outline stay.

## Tests
- New: `tests/proto-bench-v2/no-card-rings.spec.js` (desktop + phone). It fails on the old CSS and passes on this branch.
- Run: `npx playwright test -c tests/proto-bench-v2/playwright.config.cjs no-card-rings popup-caption fx-show fx-hit fx-card desk-board desk-hand-drag desk-popup-side battle-panels`
- And: `npx vitest run tests/proto-bench-v2/motion.test.ts tests/proto-bench-v2/button-colours.test.ts`
- Result on this branch (22 Dec): 76 of 78 browser tests pass, unit tests 7 of 7. The full suite was not run.
- The 2 failures are `desk-board.spec.js:130` ("a hand card: click opens its pop-up...", both sizes). **They fail the same way on plain
  `bench-live` `2fa828b`**: the spec still reads `players[0].attached` (one Energy per turn), while that commit made it one Energy per Mosje
  per turn. Not caused by this branch and not fixed here. Check first whether another chat already fixed the spec.

## Steps
1. Check out the branch, merge the latest `origin/bench-live` into it, run the tests above.
2. Look at it at 1920x1080 and at phone size: VS splash, board, a card pop-up, a real target pick, dragging a Mosje to an empty Bank slot. In the pictures here the target state was staged by adding the class, and the drag was only covered by its spec.
3. Show Gandalf, and ask before going live. After the yes: fast-forward `bench-live` (that push deploys) and check the live CSS.
4. Then add a line to `STATUS.md`.

## Open
- The orange light is faint against the red glow at the top of the board. If Gandalf wants it clearer: raise the 38% in `--light-them`, don't bring a line back.
- Phone only, not asked, not changed: `.banner.pick`, `.banner.them` and `.recap` still have a thin inset line. Ask Gandalf.
- The online MOSJES Design System (claude.ai) still describes the old rings in FieldTile.

## Pictures (from the running game)
Before: `before-desk-vs.jpg`, `before-desk-popup.jpg`. After: `after-desk-vs.jpg`, `after-desk-popup.jpg`, `after-desk-target.jpg`, `after-phone-board.jpg`.
