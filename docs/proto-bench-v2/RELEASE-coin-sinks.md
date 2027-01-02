# Release: coin sinks (8 Dec 2026)

## What is in it

- **Slab numbers:** every slab gets its own cert number. Old slabs are renumbered once.
- **Coin ledger:** every coin earned or spent is written down.
- **Player level:** XP and a level.
- **Slab extras:** Studio (case colour: Clear, Frost White, Midnight Black, Obby Red), Weekend Trader (takes your slabs, sells them a week later, gives a signed Wavey 10 "Traded Slab"), paid autograph (silver 100.000, gold 150.000). Logic only, no screens yet.
- **Profile flex:** Vitrine pages, sleeves, mats, picture. Logic only, no screens yet.

## Go live, in this order

The database rules go first, then the game. Never the other way round.

| # | Step | How |
|---|---|---|
| 1 | Close the game | Firestore `site/status`: `closed: true`, `shut: true`, `from` = start time, `opens` = reopen time (timestamps) |
| 2 | Backup | In `prototypes/bench-v2`: `node tools/firestore-backup.cjs backup <folder outside the repo>`, then `check <folder>` |
| 3 | Rules | In `prototypes/bench-v2`: `npx firebase deploy --project mosjes-bench --only firestore:rules` |
| 4 | Renumber, dry run | `node tools/renumber-slabs.cjs` and read the result |
| 5 | Renumber, for real | `node tools/renumber-slabs.cjs --yes` (works only while `shut` is true) |
| 6 | Game | Push the release commit to `bench-live` (live in about 1 minute) |
| 7 | Check | The owner can play while the game is closed. Reload your own tab. |
| 8 | End | `site/status`: `shut: false`. The countdown runs on to `opens`, then players press OPEN. |

Do **not** run `npm run bench:deploy` (that also deploys Firebase hosting).

Not ready at reopen time? Leave `shut: true`. The game stays closed.

## If it goes wrong

- Game broken: `shut: true`, then revert the release commit on `bench-live` and push.
- Rules broken: deploy `firestore.rules` from the commit before the release.
- Data wrong: `node tools/firestore-backup.cjs restore <folder>` (dry run first, then `--yes`).

## Watch out

- A phone that has been asleep since before today's 17:35 update, and stays asleep through the whole break, can keep the old game (it only shows the "New version" bar). Run the renumber dry run again tomorrow.
- A Traded Slab counts for trophies (Gandalf, yes). It gets its "No." from the card's Wavey list (2 Jan 2027; before that it had its own list).
- The rules only check that 100.000 was paid for an autograph; the gold price (150.000) is checked by the game.
- The renumber tool does not look in `weekendHold` (slabs the trader holds). That is empty today; add it before ever renumbering again.
- The rules no longer check slab decorations on the main profile (the rules size limit). The game cleans them when it reads them.

## Still to do (with the screens)

- **New case = risk** (Gandalf, 8 Dec): changing a slab's case has a 5% chance the card loses half a grade, **also for a Wavey 10**. Show the chance before paying. Signing has no risk. **Not built:** the Studio screen must not go live without it.
  Decided in the design chat: an extra "Sure?" step; a damaged 10 loses its "No." (never given out again); a Wavey or Dubbel Zien 9.5 can drop to 9. Notes: branch `docs/coin-sinks`, `docs/coin-sinks/handoff/design-slab-studio.md`.
- Cert numbers can have 8 digits; the label pads to 5.
- The profile picker still stops at 3 slabs.
- Designs for the display cases and signatures.
