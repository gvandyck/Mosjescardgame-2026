# Our own Firebase usage check (Gandalf, 21 Dec 2026)

"I want it checked each 12 hours if we see any abnormalities so we can catch them in time. I don't trust Firebase's alerts,
I want our OWN."

## What it does
Every 5 minutes (started by cron-job.org, step 5 below; GitHub's own schedule only runs every 3 to 7 hours and is the backup) a GitHub job asks Google Cloud Monitoring for the real Firestore counts: the
numbers the bill is made from. **Google only gives them out when billing (Blaze) is on**; reading them costs nothing.

## The brake (Gandalf, 21 Dec: "max spending per day ... admin gets popup 'do you want to pay as you go?'")
When today's reads, writes or deletes pass the **free amount**, the check closes the game for players with the
"Take a break" switch (`site/status`: closed until the next free day, 09:00 Amsterdam, plus `brake: true`). You (admin) keep
playing and get a pop-up **"Pay as you go?"**:
- **Yes**: written to `site/brake`; the next run (within about 5 minutes) opens the game again. It allows one more step today
  (`EXTRA` in `limits.cjs`: 300.000 reads / 100.000 writes / 100.000 deletes: at most about 40 cents when all three are used up, at the Europe multi-region price); past that it closes and asks again.
- **Not now**: nothing changes; it stays closed until 09:00 and asks again on your next visit.
- The question comes to every account in `allowlist`, admin switch on or off (31 Dec 2026: the switch was off, so nobody was
  asked). It lies on top of every pop-up, and the red bar keeps an **Open the game** button for as long as the brake is on.

**Players can look around meanwhile** (31 Dec 2026): "Look at my cards" on the break page opens their own Profile, Collection and
Slab Vault, look only (`js/app/look-only.js`). It writes nothing: `Save.changeMe` drops every change and
`js/app/cloud/read-only.js` refuses writes. One look costs about 25 reads, also when reads are the limit that was passed:
100 looks are about 2.500 reads, a fraction of a cent. Only for the brake: a break you set by hand has no way in.

A new free day opens the game by itself. A break you set yourself (shut, or closed with a time that is running) is never touched.

| Wrong when (his pick: "only near the free limit") | Free per day |
|---|---|
| the last 12 hours used **60%** of a free day, or today so far used **80%** | reads 50.000 · writes 20.000 · deletes 20.000 |

The free day starts at midnight Pacific time (09:00 in Amsterdam in winter). Change the numbers in `tools/usage/limits.cjs`.

Each new event (near the limit, the brake, or the check failing: at most once per 6 hours) is told once:
1. **Email**: the run fails and GitHub emails you (GitHub → Settings → Notifications → Actions: "failed workflows only").
2. **In the game**: a warning only the admin sees (`js/app/usage-watch.js`, reads `site/usage`). It also says when the check
   itself has not run for 2 hours, so a broken watchdog is never silent.
3. **Phone**: a push message to the devices in the database document `pushState/usage { to: [your uid] }`, once the
   card-alert push is set up (TRACK.md) and you allowed notifications on that device.

| Part | Where |
|---|---|
| The check | `tools/usage/watch.cjs` (Monitoring: `monitoring.cjs`, rules: `limits.cjs`) |
| Schedule | `.github/workflows/bench-usage-watch.yml`, **only on `main`**; it runs the code on `bench-live` |
| Last verdict | `site/usage { at, day, alert, title, lines, today, free, ask }` (today + free: the counter at the bottom of the admin's menu, `js/app/me-admin.js`): admin reads, no browser writes |
| Your Yes | `site/brake { day, allow, level, at }`: only the admin reads and writes |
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
5. **The timer** (GitHub skips most runs of a free schedule): on [cron-job.org](https://console.cron-job.org/jobs) clone the
   spliff check's job, change `bench-spliffs.yml` to `bench-usage-watch.yml` in its URL, keep every 5 minutes, save.
6. **Blaze**, last: [Usage and billing](https://console.firebase.google.com/project/mosjes-bench/usage/details) → Upgrade.
   Steps 1 to 4 were done by 27 Dec 2026. Blaze has no hard limit of its own: this check is the limit, so check step 7 the same day.
7. GitHub → Actions → **Bench v2 usage check** → **Run workflow**. Green = it works; the log shows the counts.

## See that it works
The run's log: `Firebase use is normal.` and three lines with the counts. In the game the admin warning "has not run yet"
goes away after the first run. To see a warning on purpose, lower `WINDOW_SHARE` in `limits.cjs` for one run.
