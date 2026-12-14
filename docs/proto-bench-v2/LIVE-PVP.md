# Live friend matches (14 Dec 2026)

Gandalf: "PLAY should be versus another player", both on their own phones at the same time.

## Decided (14 Dec)
- Start: an invite link (WhatsApp) **and** a friend list with a pop-up (stage 2).
- No clock: a game waits and is finished later. A Give up button counts as a loss.
- Peeking is fine between friends: no referee server, no paid plan.
- Rewards (stage 3): a friend match pays **more** than Vs bot and Auto battle ("takes the longest time and is the
  hardest"). Ask him the numbers and the limit against farming before building it.

**Stage 1 is live since 14 Dec.** Database backup from just before: `Mosjes-backups/2026-12-14-before-live-pvp`.

## Stages
1. **Built:** invite link, join, a whole match, leave and come back, give up. No rewards, no wear, not in battle records.
2. Friend list with who is online, invite pop-up, rematch.
3. Coins/XP/packs, card wear (`wear.js` assumes seat 0), battle records (`battle-record.js` and its rule need mode `live`).

## How it works (`js/app/live/`)
| File | Does |
| --- | --- |
| `live-rules.js` | Pure: the board from a match, checking a move, what a move writes, the games list |
| `live-store.js` | Firestore `benchMatches/{id}` |
| `live-game.js` | The board: wraps `UI.dispatch`/`tick`/menu/end sheet; `UI.st.mode = 'live'` |
| `live-screen.js` | `#play`: invite, join (`?play=<id>`), "Your games" |

- The engine is seeded, so each phone builds the board from both decks and the seed (match id + the database's join
  time) and plays the same moves. A move the engine refuses stops the game: a friend can't make an illegal move.
- Every move also stores the board (`state`). Moves made by another build are not replayed: the stored board is taken,
  so a game paused across an update goes on (with the new card numbers from then on).
- **What can be cheated:** both phones hold the whole board, so browser tools show the other hand, the deck order and
  coming dice. A changed client could also claim a win on the last move; nothing is paid for it yet (stage 3: compute
  the reward from the replay, not from the `winner` field).

## Release
Rules first (`benchMatches` block in `firestore.rules`), then the code. Back up the database before.
Tests: `tests/proto-bench-v2/live-rules.test.ts`, `cloud/live-rules.cloud.mjs`, `cloud/live-pvp.spec.js` (two browsers).
