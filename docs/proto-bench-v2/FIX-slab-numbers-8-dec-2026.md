# Fix: unique cert numbers and a "No." for every grade 10 (8 Dec 2026)

Paste the part under the line into Claude Code. Bench v2, live branch `bench-live`.

Gandalf, 8 Dec: "Right now, slabs have a special ID/cert # which is always the same number. Each slab gets a unique
cert number and a unique #number, starting from 1: each next 10/10 of the same card gets +1. So the second perfect
Kannetje Melk has #2, the third #3 etc. I think this is already in the game but might not be working; I have not
tested it since I have not gotten 2 perfect 10s of the same card."

---

Fix two slab-number bugs in Bench v2 (`prototypes/bench-v2/`). It's a bugfix: follow CLAUDE.md (reproduce first,
make a test fail, then fix). Branch `fix/slab-numbers` from `origin/bench-live`. Do not push to `bench-live` until I
say OK (it deploys). Merge `origin/bench-live` before every push.

## What I found (check it, don't trust it blindly)

**1. Cert numbers are per player, not unique.**
`js/app/slabs.js` `send()` does `v.cert += 1` on `p.slabVault.cert`, and that counter starts at 0 in every save. So
every player's first slab is "Cert 00001", the second "Cert 00002", and so on: friends have the same certs, and a new
account starts again at 1. Slabs the Market makes (deals, trade offers, traders' boosters, bots) use a different
counter, the world's `cert` from 90000 (`fire-act.js`, `fire-jobs.js`, `npcs-fire.js`, `local-service.js`,
`npcs-local.js`, `bots.js`). Those can also clash with player certs over time.

**2. Only Confetti, Wavey and Dubbel zien 10s get a "No.".**
`js/market/toppers.js` `numbered()` only numbers a 10 whose finish is in `config.toppers` (confetti, wavey, dubbel).
Normal and Holo 10s never get a number. `firestore.rules` `validToppers()` also only allows `vissa`, `confetti` and
`dubbel` keys. When the rules refuse, `claimTopper` in `fire-moves.js` catches `permission-denied` and quietly gives
**no** number. So a normal Kannetje Melk 10 never shows "#1" or "#2", by design and by the rules.

## What I want

**A. One cert number per slab, unique across the whole game.**
- One shared counter for every slab ever made: player grading, Daily Deals, Trade offers, traders' boosters, bots.
  Online: claim the next number in a Firestore transaction (like `claimTopper`). `?local`: the local world counter.
- If the counter can't be reached, grading waits with "The grader could not be reached. Try again in a moment."
  It never falls back to a per-player number.
- Existing slabs: give every slab a new unique cert **once** (oldest first, by `at`), so no two slabs in the game
  share a cert. Tell me how you will do this for slabs in other players' saves and on the Market shelf before you do it.
- Cert stays with the slab forever: selling, buying, trading and the Slab Studio (later) never change it.
- Rules: the counter only ever goes up by 1 per write; a slab's `cert` stays a bounded int.

**B. Every grade 10 gets a "No." per card: #1, #2, #3 …**
- Every 10 is numbered, **Normal and Holo too**, not only Confetti, Wavey and Dubbel zien. Keep the existing lists
  and numbers for those three (players already have them).
- Count per card **and per version** (recommended): the first Normal Kannetje Melk 10 is No. 1, and the first Holo
  Kannetje Melk 10 is also No. 1 in its own list. (Ask me with AskUserQuestion if you think it should be one count
  across all versions of a card.)
- Existing Normal and Holo 10s get their number once, in the order they were graded (`at`).
- Update `firestore.rules` `validToppers()` for `normal` and `holo` keys. Tell me when the rules have to be deployed
  before the code.
- A refused claim must not be silent any more: show the error and keep the slab waiting for its number, the same way
  as for a Confetti 10.

**Watch out:** the Market "never makes a numbered topper" (`offers.js` `capped()`, `bots.js`, `fire-jobs.js`: a 10
in a `toppers` finish becomes a 9.5). If every 10 is numbered and you reuse `config.toppers` for that, Daily Deals
lose their Normal and Holo 10s (`deals.gradeFinish` has them). Keep the two apart: "gets a No." (every 10) is not the
same as "the computer never makes one" (Confetti, Wavey, Dubbel zien only). Ask me if the Market should keep selling
Normal and Holo 10s (they would get the next No. when they are made).

## Tests (make them fail on today's code first)
- Two players each grade a slab: the certs are different.
- A Market deal slab and a player slab never share a cert.
- Two Normal 10s of the same card: No. 1 and No. 2. A third: No. 3. A Holo 10 of the same card: its own No. 1
  (or No. 4, if I choose one count per card).
- The existing Confetti/Wavey/Dubbel zien numbers don't change.
- The once-only fixes for old slabs give no duplicates and change nothing when they run a second time.
- `tests/proto-bench-v2/cloud/` rules tests for the counter and the new topper keys.
- All Bench v2 tests stay green.

Done: a short summary of what changed where, a dated note in `docs/proto-bench-v2/STATUS.md`, and a screenshot of two
Normal 10s of the same card showing "No. 1" and "No. 2".
