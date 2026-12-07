# Going back from the one-price market (7 Dec 2026)

Gandalf: "I wanna try that setup, but be able to go back to our current system if i dont like it."

**In short: say "roll back the one-price market" to Claude.** This page says what that means.

## What was saved before the change

| What | Where |
|---|---|
| The old code | git tag `backup-bench-pre-oneprice-2026-12-07` (on GitHub) |
| The live data (saves, coins, cards, slabs, market) | `C:\Users\Gandoe\Documents\Mosjes-backups\2026-12-07-pre-oneprice*` on Gandalf's PC |

The data folder holds personal data. Never commit it, upload it or send it.
Use `2026-12-07-pre-oneprice-final`, taken right before the change went live. (The folder without `-final` is an earlier copy from the same afternoon.)

## Step 1: the old code

The change is **one commit**. Undo that commit only. Do **not** reset `bench-live` to the tag: that would also throw away
everything added since, such as the six Substance cards (#77–82).

```
git fetch origin
git checkout -B rollback-one-price origin/bench-live
git log --format="%h %s" --grep="one-price market"
git revert <that commit>
git push origin rollback-one-price:bench-live
```

- If `git revert` reports a conflict, a later change touched the same lines. Keep the later change and take out only the
  one-price part.
- If cards were added after 7 Dec, run `node prototypes/bench-v2/tools/make-card-values.cjs` after the revert.
- The push puts the old market online (eightytwenty.nl) by itself.
- `firestore.rules`: the old code works with the new rules, so nothing has to happen. To put the old rules back anyway:
  `npx firebase-tools deploy --only firestore:rules --project mosjes-bench`, from `prototypes/bench-v2`.
- Whether the game is open or closed (`site/status.closed`) does not change.

## Step 2 (only if wanted): the old data

The old code runs fine with today's data. Put the old data back only if you want the coins and cards **as they were before
the trial**. It throws away everything every player did since the backup: packs, cards, coins, slabs, battles.

From `prototypes/bench-v2` (first take a fresh backup of how it is now, in a new folder):

```
node tools/firestore-backup.cjs backup  C:\Users\Gandoe\Documents\Mosjes-backups\before-restore
node tools/firestore-backup.cjs restore C:\Users\Gandoe\Documents\Mosjes-backups\2026-12-07-pre-oneprice-final
node tools/firestore-backup.cjs restore C:\Users\Gandoe\Documents\Mosjes-backups\2026-12-07-pre-oneprice-final --yes
```

The second line only says what it would do; the third does it. It uses the `firebase login` on this PC. It leaves
`allowlist` (who may get in) and `site` (open or closed) alone. Close every open game first, or it may save over the
restored data.

`tools/firestore-backup.cjs` goes away with the revert; a copy sits in the backup folder (run it with Node from there).

## What the change was

- One Sell number and one Buy number. A grade 10 sells for the full price on screen; a 9, 9.5 or any Holo/Confetti below 10
  for a quarter; the rest for 8%. Loose cards: 8% of their value. Every shop seller asks the price plus a fifth.
- Traders all pay the same and never run out of coins. The "computer pays at most 90% of what you paid" cap is gone.
- Prices swing more (about 0.8x to 1.25x over a few days), with a 7-day graph and "high / low right now".
- Sales between friends move no price.
- Numbers to tune: `js/market/config.js` (`sellPart`, `shopMarkup`, `rawSell.share`, `swing`).
