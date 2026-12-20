# "Track" a card (Gandalf, 7 Dec 2026)

Track a card from Market → All cards or its Market page: choose Slabs / Loose and the versions. A new version (`dubbel`)
is on by itself. The Market menu item counts the tracked cards you can get now; your own sales never count.

## Where it looks

| Place | Badge | Message |
|---|---|---|
| Shelf (also what traders and Daggoe Van Obby put back), friends' listings, Daily Deals, loose cards | yes | yes |
| Daggoe Van Obby's prize, on his weekend (Friday 18:30 to Sunday 23:59; counts as a Wavey slab) | until you did that trade | once a visit |
| Your own Trade offers | yes | only for an offer you have not opened yet |

Trade offers are made by your own game when you open the Market that day, so the sender can't announce one before that.
It also does not work out prices: an offer that fell through since is not noticed.
A **new place where cards can be had** goes in `js/market/track-match.js` `items()`, `js/app/track.js` and `tools/push/send.cjs`.

| Part | Where |
|---|---|
| What matches (game and sender) | `js/market/track-match.js` |
| Your list, the badge | `js/app/track.js`, `js/app/track-ui.js` |
| "Notify this device", service worker | `js/app/push.js`, `sw.js` (caches nothing) |
| Sender (no packages) | `tools/push/` |
| Online data | `benchTracks/{uid}`, `benchPush/{uid}` (owner only), `site/push` (public key), `pushState/main` and `pushState/hello` (sender only) |
| Schedule | `.github/workflows/track-push.yml`, **only on `main`**; it checks out `bench-live` and runs the sender |

The sender runs about every 15 minutes (GitHub is often later). One message per card per run, 12 a day per player.
The repo is public, so its logs only show counts. Whatever is on `bench-live` runs with the secrets: review `tools/push/`
changes with that in mind.

## One-time setup (Gandalf)

1. [Firebase → Service accounts](https://console.firebase.google.com/project/mosjes-bench/settings/serviceaccounts/adminsdk)
   → **Generate new private key**. It lands in Downloads. Never put it in the repo.
2. In PowerShell:
   ```powershell
   cd C:\Users\Gandoe\Documents\GitHub\Mosjescardgame-2026; git fetch origin; git show origin/bench-live:prototypes/bench-v2/tools/setup-push.cjs | node -
   ```
   It stores `FIREBASE_SERVICE_ACCOUNT` and `VAPID_PRIVATE_KEY` as GitHub secrets and deletes the downloaded file.
3. Put the workflow on `main` (the commit says `[skip ci]`, so the V4 deploy does not run):
   ```powershell
   cd C:\Users\Gandoe\Documents\GitHub\Mosjescardgame-2026; git fetch origin; git push origin origin/ops/track-push-workflow:main
   ```
4. GitHub → Actions → "Bench v2 card alerts" → **Run workflow**. After that "Notify this device" shows in the game.

## See that it works

On the phone or computer: reload the game, tap **Track** on any card, leave **Notify this device** on, allow
notifications. Run the workflow once more (step 4). "Card alerts are on" arrives: the whole path works. Every new
device gets that one message by itself. The run's log says `"alerts are on" 1` (or `failed 1`).

iPhone: needs iOS 26, with the game added to the home screen ("Open as Web App" on).
