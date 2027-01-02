# Live friend matches (14 Dec 2026)

Gandalf: "PLAY should be versus another player", both on their own phones at the same time.

## Decided (14 Dec)
- Start: an invite link (WhatsApp) **and** a friend list with a pop-up (stage 2).
- No clock: a game waits and is finished later. A Give up button counts as a loss; Leave in "Your games" does the same without opening the game.
- Peeking is fine between friends: no referee server, no paid plan.
- Rewards (stage 3): a friend match pays **more** than Vs bot and Auto battle ("takes the longest time and is the
  hardest"). Ask him the numbers and the limit against farming before building it.

**Stages 1, 2 and 3 are live since 14 Dec.** Database backups from just before: `Mosjes-backups/2026-12-14-before-live-pvp` and `…-before-live-pvp-friends`.

## Stages
1. **Built:** invite link, join, a whole match, leave and come back, give up. No rewards, no wear, not in battle records.
2. **Built:** friend list with who is online, invite pop-up, "joined your game" pop-up, decline, rematch.
3. **Built:** coins, XP, packs, card wear for both seats, win/loss record, battle record (mode `live`).

## Rewards (stage 3, Gandalf said yes on 14 Dec)
| | Win | Loss or draw |
| --- | --- | --- |
| Coins | 500 | 150 |
| Booster packs | 1 | 0 |
| XP | 250 | 100 |
- Only your first 3 matches a day with the same friend pay (`live-pay.js`).
- Given up before turn 6: nothing counts for either player.
- A friend win counts for the Daily challenge. Cards wear as against the bot.
- Each phone pays its own player, once (`p.daily.live`), when the match ends or the next time the game is opened.
  Finished matches are therefore kept 30 days. Matches finished before this release stay unpaid.
- The host's phone writes the battle record.

## How it works (`js/app/live/`)
| File | Does |
| --- | --- |
| `live-rules.js` | Pure: the board from a match, checking a move, what a move writes, the games list |
| `live-store.js` | Firestore `benchMatches/{id}` |
| `live-game.js` | The board: wraps `UI.dispatch`/`tick`/menu/end sheet; `UI.st.mode = 'live'` |
| `live-screen.js` | `#play`: friends, invite by link, join (`?play=<id>`), "Your games" |
| `live-side.js` | Your name, deck and look for a match |
| `live-actions.js` | Invite a friend, take an invite, rematch |
| `live-friends.js` | The friend list |
| `live-watch.js` | On every screen: "I'm online", the pop-ups |

- The engine is seeded, so each phone builds the board from both decks and the seed (match id + the database's join
  time) and plays the same moves. A move the engine refuses stops the game: a friend can't make an illegal move.
- Every move also stores the board (`state`). Moves made by another build are not replayed: the stored board is taken,
  so a game paused across an update goes on (with the new card numbers from then on).
- **What can be cheated:** both phones hold the whole board, so browser tools show the other hand, the deck order and
  coming dice. Rewards are computed from the replayed moves, not from the `winner` field (after an app update the
  stored board has to be trusted).

## Friends, invites, rematch (stage 2)
- **Friend list** = everyone else with a profile (`benchProfiles`). **Online** = `benchOnline/{uid}` stamped by the
  database in the last 2.5 minutes; the game writes it every minute while it is on your screen.
- **Invite by name:** the match starts with both uids in `players` (+ `toName`); only that friend can take or decline it.
- **Pop-up** (`MosjesConfirm`) on any screen, not during a game, a pack opening or over another dialog. A finished friend
  match counts as free, so a rematch is asked right over the result. "Not now" leaves it in "Your games".
- **Rematch** has the fixed id `<match>-r`: when both tap it, the second create is refused and takes the first.
- No notification while the game is closed: the invite waits until the friend opens it.

## Release
Rules first (`benchMatches` block in `firestore.rules`), then the code. Back up the database before.
Tests: `tests/proto-bench-v2/live-rules.test.ts`, `cloud/live-rules.cloud.mjs`, `cloud/live-pvp.spec.js` (two browsers).
