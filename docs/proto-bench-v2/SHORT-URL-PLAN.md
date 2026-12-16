# The short address: eightytwenty.nl/MCG

Plan, 16 Dec 2026. **Nothing live has changed.** Gandalf asked for `eightytwenty.nl/MCG` "that's it", without losing any
account, data, sync or player. Phase 1 (this page) is the investigation; Phase 2 starts only on Gandalf's go.

## In short

- **Recommended: serve the game from `/MCG/` and let the old address forward to it for good (option b), after a short
  test period in which both addresses work (option c).**
- Accounts and saves do not depend on the path. The domain stays `eightytwenty.nl`, and that is what the browser's storage,
  the Google sign-in and Firebase look at. No Firebase setting, rule or GitHub secret has to change.
- The whole move was tried on this PC with a fake player and the planned forwarding: no save, sign-in, setting or link was
  lost (see "Already tested"). That can't show how the real web server behaves; steps 2 and 3 check it.

## What was found

| Thing | Depends on the path? | Evidence |
| --- | --- | --- |
| Accounts (Google sign-in) | No | Sign-in is a pop-up (`signInWithPopup`, `js/app/cloud/cloud.js`); there is no redirect sign-in that returns to a URL. Firebase's allowed list is per domain and has both `eightytwenty.nl` and `www.eightytwenty.nl` (read live) |
| Staying signed in | No | Kept by the browser per domain. Tested: the new path opens signed in |
| Saves in the database | No | `players/{uid}`: the key is the account, no address in it |
| Copies on the device | No | `localStorage`, fixed names (`mosjes.benchv2.*`, `mosjes.bench.*`, `mosjes.market.*`, `mosjes.push.off`), no path in any. Includes `mosjes.benchv2.unsent.<uid>`: changes not sent yet |
| Invite links | Follow the page | `origin + pathname + '?play=' + id` (`js/app/live/live-screen.js`): becomes `eightytwenty.nl/MCG/?play=…` by itself. Old ones must be forwarded with their `?` part |
| Profile links | None exist | Friends' profiles have no URL |
| "New version" bar | Follows the page | Asks for `version.json` next to the page. After the switch an old tab is forwarded to the new file, sees another version and offers Reload |
| Server time for the break page | Follows the page | `js/app/launch.js` asks its own address; follows the forward too |
| Home screen icon | Yes, harmless | `manifest.webmanifest`: `start_url` and `scope` are `./`, no `id`, `display: browser`. An existing icon keeps the old address and is forwarded |
| Service worker | Yes, not in use | `sw.js` caches nothing and is only registered for phone alerts |
| Phone alerts | Yes, not switched on | GitHub has no `FIREBASE_SERVICE_ACCOUNT` or `VAPID_PRIVATE_KEY`, and `track-push.yml` is not on `main`, so there should be no subscriptions to move (confirm in the backup: `benchPush` empty). **Do the move first, alerts after.** See "If alerts go on first" |
| Scheduled jobs | None running | Only the alerts job, not installed |
| Picture and font paths | **Yes** | The game asks for `../../assets/…`, so it can't simply be served one folder deep. 8 JS files, `cards.html` and 2 lines of CSS. The build rewrites them; the source stays as it is |
| Deploy target | Yes | `BENCH_FOLDER` in `.github/workflows/deploy-bench.yml` |
| Tests | No | They use the repo layout on localhost, which stays |
| mosjes-bench.web.app | Already a "moved" page | Sends people to the old address, which then forwards. Works without a new deploy. (It keeps `#` but drops `?`, as it does today) |
| Text that names the address | Yes | `tools/push/send.cjs` (contact address), comments in `deploy-bench.yml`, `docs/slab-market/SERVER.md` |

**The server today** (read only):

- `/MCG`, `/MCG/`, `/mcg` and `/mcg/` all give WordPress's "not found" page: the name is free.
- Capitals matter (`/mosjescardgame/` is not found), so `/mcg` needs its own forward.
- A folder without a slash gets one added and keeps the `?` part.
- `http://` already goes to `https://`.
- `www.eightytwenty.nl` serves the game too, **without** forwarding. To a browser that is another site: own sign-in, own
  settings. The forwards below keep people on the host they came from, so nobody is signed out. Leave `www` alone in this move.
- WordPress's "not found" for `/MCG/` sits in the server's cache for up to an hour (seen: `X-LiteSpeed-Cache: hit`). After
  the first upload it may show a little longer.

## The options

| | (a) `/MCG` forwards to the current folder | (b) Game at `/MCG/`, old address forwards | (c) Both addresses serve the game |
| --- | --- | --- | --- |
| What players see | Type `/MCG`, then the address bar shows `/Mosjescardgame/prototypes/bench-v2/`. Invites stay long | `eightytwenty.nl/MCG/` everywhere, also in invites | Depends on which link they use |
| Saves | Nothing changes | Same domain, same save. Old tabs: see below | Same. Like two tabs today |
| Home screen icons | Unchanged | Old icons forwarded. New ones get the short address | Two different icons possible |
| What can go wrong | Hardly anything, but it isn't what Gandalf asked for | A wrong forward rule; the path rewrite missing a file. Both show up in the test steps | One address falls behind when an upload fails; two addresses stay in use; double alerts later |
| Going back | Remove one small folder | Turn the old address's forward off: one line, about a minute | Nothing to undo |

**Choice: c for a short test, then b.** (a) is the fallback if `/MCG/` gives trouble we can't explain.

### Old tabs and old copies (the 16 Dec problem)

The move adds no new way for this to happen, and takes one away: the old address stops handing out a game of its own.

- A save that was not made from the newest one is refused by the database (`followsOn()` in `firestore.rules`), whatever
  address it comes from.
- An open old tab keeps working, its saves count, and it shows the Reload bar. Reload lands on `/MCG/`.
- A change that had not been sent is kept on the device and sent from the new address.
- One gap, not made by this move: a save that has not been opened since the 16 Dec fix has no `rev` stamp yet, and can still be
  replaced by a tab from before the fix. It closes the first time that player opens the game. The backup shows how many are
  left (look at the count only).

## What gets built (Phase 2, on this branch, not deployed)

1. **`tools/build-hosting.cjs`** also writes a flat copy for `/MCG/`: the game at the top, `assets/` beside it, and the `../../`
   in front of `assets/` (also in `ART_BASE` and its fallbacks) taken off. It stops with an error if such a path is left over or
   a named file is missing. The old layout is still built, so going back stays one line.
2. **`.htaccess` in `/MCG/`**: the headers of today, plus `index.html` → `/MCG/`.
3. **`.htaccess` in the old folder**: the headers of today, plus the forward, only when `FORWARD_OLD = true` in the build:

   ```
   RewriteEngine On
   RewriteBase /Mosjescardgame/
   RewriteRule ^prototypes/bench-v2/sw\.js$ - [L]
   RewriteRule ^prototypes/bench-v2/?$ /MCG/ [R=302,L]
   RewriteRule ^prototypes/bench-v2/index\.html$ /MCG/ [R=302,L]
   RewriteRule ^prototypes/bench-v2/(.+)$ /MCG/$1 [R=302,L]
   RewriteRule ^(?:index\.html)?$ /MCG/ [R=302,L]
   RewriteRule ^(assets/.+)$ /MCG/$1 [R=302,L]
   ```

   - The `?…` part goes along by itself and the browser keeps `#…`.
   - **302 (temporary), never 301**: browsers remember a 301 for a long time, and then going back would not reach everyone.
     Send the forward with `Cache-Control: no-store`.
   - `sw.js` is left out because browsers refuse a service worker that is forwarded.
4. **A folder `/mcg/`** (and `/Mcg/`) with only an `.htaccess` that sends everything to `/MCG/…`. The WordPress `.htaccess` in
   the site's root is not touched.
5. **`deploy-bench.yml`**: uploads `/MCG/`, then the lower-case folders, then the old folder, each with its own state file. If one
   fails, the next does not run. Deploys then take roughly twice as long (about 30 s today). The first `/MCG/` upload is
   about 73 MB.
6. **Tests**: the trial of this investigation becomes a spec on the emulator (old address → new address, with the forward
   rules), plus a check that the flat build has no missing file.
7. The texts that name the address (table above).

### If alerts go on first

Then a device that said yes has a service worker on the old path, and signing up on the new path would give it every message
twice. In that case `js/app/push.js` must first drop the old one: find the registration whose scope ends in
`/Mosjescardgame/prototypes/bench-v2/`, take its address out of `benchPush/{uid}`, unsubscribe and unregister, then subscribe
anew.

## Steps, in order

| # | Step | Who notices | Needs |
| --- | --- | --- | --- |
| 0 | Wait until pack-autoplay is released and no other Bench release is running. Take the newest `bench-live` into this branch | Nobody | Main chat |
| 1 | Build the parts above; run the trial, the core specs and the cloud specs for saves | Nobody | – |
| 2 | **Release A (adds only):** `/MCG/`, `/mcg/`, `/Mcg/` go live, plus `/mcg-test/`: the old folder's forward rules, tried on a spare name. The old address does not change. Run the checks | Nobody, unless told | **Gandalf's go** |
| 3 | Sign in on `/MCG/` on a desktop and on the Pixel (Android Chrome). Throwaway player first, then Gandalf's own | Nobody | Gandalf |
| 4 | **Backup** of all player data, checked | Nobody | Gandalf's go (read-only) |
| 5 | **Release B (the switch):** only `FORWARD_OLD = true`. One small file changes, so nobody can get half a game | An open old tab shows the Reload bar | **Gandalf's go** |
| 6 | Run the checks; watch for a day. Gandalf tells the players the new address | Everyone | – |
| 7 | After two quiet weeks: stop uploading the game to the old folder, keep only the forward. Remove `/mcg-test/` | Nobody | Gandalf's go |

Step 5 goes at a quiet hour with time left in the day, not just before the weekend and not while matches are being played.

### The backup (step 4)

`tools/firestore-backup.cjs` exists and was used on 7 Dec. `backup` and `check` only read. It refuses a folder inside the repo.
From `prototypes/bench-v2`, right before the switch:

```
node tools/firestore-backup.cjs backup C:\Users\Gandoe\Documents\Mosjes-backups\2026-12-pre-short-url
node tools/firestore-backup.cjs check  C:\Users\Gandoe\Documents\Mosjes-backups\2026-12-pre-short-url
```

- It holds personal data: never commit, upload or send it.
- `check` compares with the live count, so a player doing something in between can show as a small difference.
- It is a safety net. **The rollback never needs it:** a restore would throw away everything played since the backup. For one
  player's problem, look at the database's one-hour-old version first (end of `FIREBASE-PLAN.md`).

### Checks before and after (steps 2 and 5)

By script, without signing in:

- `/MCG`, `/MCG/`, `/mcg`, `/mcg/`, `/Mcg`, with `http://`, and on `www.`: all end on `/MCG/` of the same host.
- `?play=test` survives on each of them; in a browser `#store` does too.
- Every file of the flat build answers 200; `version.json` is the new build; HTML, JS and CSS say `no-cache`.
- Before the switch: the old address is exactly as it was. After: the old page, folder, `index.html` and a picture each arrive
  at their `/MCG/` version with a 302.
- The eightytwenty.nl home page (WordPress) still works.

By hand, desktop and Pixel:

- Open `/MCG/` in a browser that is signed in at the old address: still signed in, same coins, cards, slabs and settings.
- In a fresh browser: Google sign-in works, then the same save.
- Open one free pack, reload: it is still there. The other device sees it without a reload.
- Make a friend invite: the link is `eightytwenty.nl/MCG/?play=…`. Open it on the other device. Open an **old** invite link too.
- An old bookmark and an old home screen icon arrive at the game.

From the database, read only, before and after the switch: the number of players has not dropped and no account has two.

## Testing first with a throwaway player

**Already tested (16 Dec, this PC, Firebase emulator, nothing online).** A trial flat build was served at `/MCG/` beside the old
layout, by a small stand-in server with the planned forwards, with a throwaway player, on a desktop and an emulated Pixel
(Chromium). All passed:

- both addresses open the same save, signed in; an open old tab takes over a save made at the new address;
- after the switch an open old tab still saves and shows the Reload bar; a delayed save from it could not overwrite a newer one;
- a change not sent yet at the old address arrived from the new one;
- settings kept; still one player in the database;
- old bookmarks with `#`, old `?play=` invites, old `?card=` links, `/MCG`, `/mcg` and `index.html` all land right;
- 13 screens from `/MCG/`, a battle among them: no missing file, no error;
- the real Google sign-in window opens from `/MCG/` (desktop; nobody signed in).

**Not tested yet:** the real server's forward rules (step 2, `/mcg-test/`), a completed Google sign-in at the new path and a real
Android phone (step 3), and iPhone.

**On the live site (step 3)** the database is the real one, so a throwaway player is a real new account that friends can see in
lists. Use a spare Google account with an obvious name, only sign in and open the free pack, and stay off the Market and the
daily spin, which are shared. Players can't be deleted from the game; removing it afterwards is Gandalf's click in the Firebase
console.

## Going back

| When | What to do | Effect |
| --- | --- | --- |
| After release A | Nothing has to happen; the old address never changed | `/MCG/` can stay or go |
| After release B | `FORWARD_OLD = false`, push to `bench-live` | In about a minute the old address serves the current game again. `/MCG/` keeps working, so nobody who already uses it is stranded |
| `/MCG/` itself is broken | Same, plus forward `/MCG/` to the old address until it is fixed | Everyone is back on the old address |

No data goes back in any of these: both addresses use the same saves. Until step 7 both folders get every release, so the old one
never holds an old game. After step 7, going back needs a full upload first.

## Risks

| Risk | How it is covered |
| --- | --- |
| A save is overwritten by an old copy | The database refuses it (16 Dec rules, except the gap named above); tested across both addresses; backup right before the switch |
| A player seems to have lost everything | Most likely signed out, or on `www.` / another browser. Signing in with the same Google account brings the save back |
| The server treats the forward rules differently | Tried on `/mcg-test/` first. If they fail there, the old address is untouched |
| WordPress's cached "not found" on `/MCG/` | Release A goes out at least an hour before anyone tests; otherwise clear the LiteSpeed cache in WordPress |
| A WordPress page named "mcg" later | Don't make one: the folder has the name |
| Another chat releases at the same time, with the old deploy file | Step 0; main chat holds releases during steps 2 and 5. Git refuses a push from an old base |
| Old icon on an iPhone | Recent iPhones can open a home screen site as its own app with its own storage. The forward should keep working, but this is **not tested**; worst case: sign in again, or delete the icon and add it again from `/MCG/` |
| Pictures load again once | The new address starts with an empty picture cache: a slower first visit |
| Server space | About 73 MB extra until step 7; check the free space before release A |

## Decisions for Gandalf

1. **Which option?** Recommended: game at `/MCG/`, old address forwards.
2. **How long does the old address keep working?** Recommended: always. It costs nothing and old links stay alive.
3. **Who tests the sign-in?** Recommended: a spare Google account first, then his own.
4. **When?** Recommended: after pack-autoplay is out; first release on a quiet evening, the switch the next day.
