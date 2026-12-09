# Battle tracking (9 Dec 2026)

Gandalf: "tracking all battles done, so we can later analyse what decks did well. include all fights."
His answers: all kinds of fights, everybody's fights, small detail with how often each card was played, and a simple owner-only page.

## Which fights are written down

| Kind | `mode` | Where it comes from |
|---|---|---|
| Player vs Bot | `bot` | the start screen, `#game/bot`, the Daily challenge |
| Auto battle | `auto` | the Auto battle screen (also when you press Skip) |
| Bot vs Bot (watching) | `watch` | the start screen, `#game/watch` |

Not written down: a fight you leave halfway (it pays nothing either), hot-seat (no screen leads to it), a replay from a debug report, and PVP (not built; the rules and `battle-record.js` need a new `mode` when it comes).

One place does it for all of them: `UI.onGameOver` in `js/app/boot.js` calls `MosjesBattles.finished(s)` the moment a fight ends, once per fight.

## What one record holds (about 1.5 KB)

`js/app/battle-record.js` builds it. Fields: `v` (1), `uid`, `name` (the player's name), `at` (start time in ms), `mode`, `seed`, `n0`/`n1` (the names in the game), `l0`/`l1` (deck labels: a starter deck's id, `my-deck`, `random`, `opp:<player>`), `d0`/`d1` (both decks as `card-id:times,card-id:times`), `winner` (0, 1 or null for a draw), `end` (`ko` = 3 Knock Outs, `nomosje` = no Mosje left, `limit` = turn limit), `turns`, `ko` (Knock Outs per side), `first` (who went first), `p0`/`p1` (cards each side played from the hand, same text format). Seat 0 is the player (or Bot 1); seat 1 is the opponent.

The seed plus the decks lets a fight be replayed in the debug tool. Moves are not stored.

## Where it is kept

- Signed in: Firestore collection `benchBattles`, one document per fight, id `<uid>_<start time>`. Rules (`firestore.rules`): create only, never changed or deleted; you write only your own; only the allowlist (Gandalf) reads. The rules also refuse extra fields, too-long text, a start time that is not within the last 30 days, and a winner that does not fit how the fight ended. They cannot see the game, so a friend could still invent a believable fight (friends' honour, like the rest).
- `?local` (tests): the last 500 records in `localStorage` key `mosjes.benchv2.battles`, on that device only.
- Writing is fire and forget (`js/app/battle-store.js`): it never waits, and when it fails there is only a console warning. A broken recording never touches the fight, the coins or the end screen. Offline, the database's own queue sends it later.

Free-limit check: 1.5 KB a fight, so 1,000 fights is about 1.5 MB (limit 1 GiB). Writes: one per fight (limit 20,000 a day). Reads: opening the Battles page reads up to the 2,000 newest records (limit 50,000 a day).

## Looking at it

`#battles` (link "Battles" in the top bar, next to Card index): only for the allowlist online, with `?godmode` locally. Filter by kind of fight; fights and turns; how fights ended; how often the one who goes first wins; win rate per deck (decks with 3+ fights); win rate per card (cards with 5+ fights: how often a deck holding it won, and how often it was played per fight); a "Download all" button gives every record as a JSON file. Numbers come from `js/app/battle-stats.js`. Every fight counts for both decks.

## Tests

- `tests/proto-bench-v2/battle-record.test.ts`: record content from real engine games, win-rate maths.
- `tests/proto-bench-v2/battles.spec.js`: the real game, `?local`: every kind is written down, the ones that must not are not, a broken recording changes nothing, the page.
- `tests/proto-bench-v2/cloud/battle-rules.cloud.mjs` and `battle-live.spec.js`: the rules and real fights on the emulator (`npm run test:bench-cloud`).

## Release order

Rules first (`firebase deploy --only firestore:rules`), then the code (merge to `bench-live`). Until the rules are live, writes are refused and only logged.
