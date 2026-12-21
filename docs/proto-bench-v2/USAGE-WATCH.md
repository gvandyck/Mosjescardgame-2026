# Our own Firebase usage check (Gandalf, 21 Dec 2026)

"I want it checked each 12 hours if we see any abnormalities so we can catch them in time. I don't trust Firebase's alerts,
I want our OWN."

## What it does
Every 12 hours (06:13 and 18:13 Amsterdam, GitHub is often a bit later) a GitHub job asks Google Cloud Monitoring for the
real Firestore counts: the numbers the bill is made from.

| Wrong when (his pick: "only near the free limit") | Free per day |
|---|---|
| the last 12 hours used **60%** of a free day, or today so far used **80%** | reads 50.000 · writes 20.000 · deletes 20.000 |

The free day starts at midnight Pacific time (09:00 in Amsterdam in winter). Change the numbers in `tools/usage/limits.cjs`.

When it is wrong, or the check could not run at all:
1. **Email**: the run fails and GitHub emails you (GitHub → Settings → Notifications → Actions: "failed workflows only").
2. **In the game**: a warning only the admin sees (`js/app/usage-watch.js`, reads `site/usage`). It also says when the check
   itself has not run for 26 hours, so a broken watchdog is never silent.
3. **Phone**: a push message to the devices in the database document `pushState/usage { to: [your uid] }`, once the
   card-alert push is set up (TRACK.md) and you allowed notifications on that device.

| Part | Where |
|---|---|
| The check | `tools/usage/watch.cjs` (Monitoring: `monitoring.cjs`, rules: `limits.cjs`) |
| Schedule | `.github/workflows/bench-usage-watch.yml`, **only on `main`**; it runs the code on `bench-live` |
| Last verdict | `site/usage { at, alert, title, lines }`: admin reads, no browser writes |
| Tests | `tests/proto-bench-v2/usage-watch.test.ts`, `usage-watch.spec.js` |

## One-time setup (Gandalf)
1. **The key** (the same one the card alerts need; skip if you did TRACK.md already):
   [Firebase → Service accounts](https://console.firebase.google.com/project/mosjes-bench/settings/serviceaccounts/adminsdk)
   → **Generate new private key**, then in PowerShell:
   ```powershell
   cd C:\Users\Gandoe\Documents\GitHub\Mosjescardgame-2026; git fetch origin; git show origin/bench-live:prototypes/bench-v2/tools/setup-push.cjs | node -
   ```
2. **Let that key read the usage numbers**: [Google Cloud → IAM](https://console.cloud.google.com/iam-admin/iam?project=mosjes-bench)
   → the row `firebase-adminsdk-…@mosjes-bench.iam.gserviceaccount.com` → pencil → **Add another role** →
   **Monitoring Viewer** → Save. (Read-only: it can see numbers, change nothing.)
3. **Turn on the Monitoring API** (free): [Cloud Monitoring API](https://console.cloud.google.com/apis/library/monitoring.googleapis.com?project=mosjes-bench) → **Enable** (it may already be on).
4. **Put the schedules on `main`** (both the card alerts and this check; `[skip ci]`, so the V4 deploy does not run):
   ```powershell
   cd C:\Users\Gandoe\Documents\GitHub\Mosjescardgame-2026; git fetch origin; git push origin origin/ops/usage-watch-workflow:main
   ```
5. GitHub → Actions → **Bench v2 usage check** → **Run workflow**. Green = it works; the log shows the counts.

## See that it works
The run's log: `Firebase use is normal.` and three lines with the counts. In the game the admin warning "has not run yet"
goes away after the first run. To see a warning on purpose, lower `WINDOW_SHARE` in `limits.cjs` for one run.
