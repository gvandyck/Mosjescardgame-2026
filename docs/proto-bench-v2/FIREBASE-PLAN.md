# Bench v2 → Firebase: the plan (1 Dec 2026)

> **Status: plan only.** Nothing is built, no Firebase project is made, nothing is deployed. Gandalf's rule from 29 Nov still holds: **the save stays local until all screens work the way he wants**; this plan is for when he says go.
> Written in a side chat while the main chat builds step 4 (slabs) of the card design. Read with `STATUS.md` and `screens/PLAN.md`.

## In one paragraph
Today every player lives in one localStorage key (`mosjes.benchv2.save`, save v2) on one device, with a name and no password. Firebase would give each friend **a real account** (sign in on the Pixel and on the PC, same cards), **one player document in Firestore** with the same fields the save has now, and **one free website** to test on. The big choice is how much to trust the browser: today packs, grades and coins are all rolled in the browser, so anyone who opens DevTools can give themselves 9999 coins or a Confetti 10. For friends that may be fine (step 1, free plan). If it isn't, the rolls move to **Cloud Functions** on the server (step 2), which needs the pay-as-you-go plan with a card on file, still €0 at friend-group size.

---

## 1. Accounts (a question for Gandalf, not a decision)
**Today** (`js/app/login.js`, `save.js`): profiles per device, a name only, tap a tile to continue as that player. Anyone on the device can be anyone.

**With Firebase Auth** each player has a Firebase user id (`uid`) that is the same on every device. The choices:

| Option | What the player does | Good | Bad |
| --- | --- | --- | --- |
| **Google sign-in** | Taps "Sign in with Google", picks their account | One tap on the Pixel (Android Chrome already knows the account); no passwords to forget; free | Everyone needs a Google account |
| Email link (no password) | Types email, taps the link in their mail | Works for anyone with email | Leaves the app to open the mail; slower to test |
| Email + password | Classic form | Works for anyone | Passwords to forget and reset; more screens to build |
| Guest (anonymous) first, link later | Plays at once; "save my account" later | Zero friction | Lost when the browser data is cleared; linking adds edge cases |

**Recommendation:** Google sign-in only, plus the name the friends know you by (kept from today's Login, typed once after the first sign-in; not the Google name). The 2.0/V4 code in `src/multiplayer/authManager.js` already does Google, email and guest with the same SDK, so there is a pattern to follow.

**What changes on the Login screen:** the profile tiles go away (one account per signed-in browser). "Switch player" becomes "Sign out". The name field stays, for new players only.

**Who may join:** see question Q3 (only invited friends, or anyone with the link?).

## 2. The data model (Firestore)
Keep the shape of today's save, so `save.js` stays the only file that knows where data lives.

```
players/{uid}                         one document per player (≈ today's profile)
  name, createdAt, lastSeen
  coins                               number (start 500, data/packs.json startCoins)
  collection   { cardId: count }      kept as the count of copies (MosjesCopies keeps them in step)
  copies       { cardId: [ { finish, scores: { centering, corners, surface, print } } ] }
  seen         { cardId: true }
  packs        { packId: count }      unopened packs
  stats        { games, wins, losses }
  daily        { packClaimed: timestamp }   server time, not the phone's clock (see §3)
  starterDeck  { name, at }
  slabVault    { featured, open, cert }
  saveVersion  2

players/{uid}/slabs/{slabId}          one document per slab
  cardId, grade, scores, cert, finish, holo, at

players/{uid}/log/{autoId}            (only with Cloud Functions) what the server rolled: pack opened, grade, reward
```

Why this shape:
- **One player document** = one read when the app starts, and every screen's `Save.me()` keeps working from a copy in memory. A document may hold 1 MB; one copy is about 80 bytes, so ~10,000 copies fit. Far beyond a friend group.
- **Slabs in their own documents**, because they are the "trophies": later a friend's vault or a "best slabs" wall can read them without loading the whole player.
- **No packs collection needed:** what's inside a pack and the odds stay in `data/packs.json` (shipped with the site). If the rolls move server-side, the Cloud Function gets its own copy of the same file at deploy.
- **The secret grade:** the four `scores` sit in `copies`, readable by the player. That's already the case today (and since 30 Nov the card face *shows* its condition as visible flaws), so hiding them would only matter if the grade had to be a real surprise. Noted as a risk, not a change.

## 3. Cheating: what is rolled where
Everything that matters is decided in the browser today:

| What | Where it happens today | Can a friend fake it? |
| --- | --- | --- |
| Coins for a win (50) or loss (10) | `boot.js` `UI.onGameOver`, after a game vs the bot that runs in the browser | Yes |
| Buying packs (100 / 400 for 5) | `store.js` `buy` | Yes (skip paying) |
| Free weekly pack | `store.js` `claimFree`, uses the phone's date | Yes (change the date; `?godmode` does it on purpose) |
| What's in a pack + finish | `store.js` `roll` with `Math.random` | Yes (pick any card, any finish) |
| A copy's condition / grade | `copies.js` `rollScores` when the copy becomes yours | Yes |
| Slabbing (400 coins) | `slabs.js` `seal` | Yes |
| Starter deck | `collection.js` `giveStarter` | Yes |

Two honest levels:

**Level A, "friends' honour" (free Spark plan).** The browser keeps rolling; it writes the player document itself. Security rules (§4) make sure **you can only touch your own document** and that the data has the right shape (coins a whole number ≥ 0, no unknown fields, the free-pack date is the server's time). Anyone who knows DevTools can still cheat their own collection. Nobody can touch someone else's.

**Level B, "the server rolls" (Blaze plan + Cloud Functions).** The player document becomes **read-only for the browser**. Every change goes through a small server function: `buyPack`, `claimFreePack`, `openPack` (rolls cards, finishes and scores), `sealSlab`, `claimStarter`, `reportGame`. Cosmetic things (`seen`, the featured slab, which slab is open) stay client-written, in a second document `players/{uid}/prefs/ui`.
- What Level B fixes: packs, finishes, grades, prices, the weekly pack.
- What it **can't** fix: the reward for a won game, because the game vs the bot runs in the browser. The server can only limit it (for example: a game must last at least 2 minutes, at most 20 rewarded games a day). Making wins cheat-proof means running the whole game on the server; not worth it for a prototype.
- `?godmode` would become a server switch only Gandalf's account has (a flag in his player document that only the console can set).

**Recommendation:** start with **Level A**, but build the code so Level B is a swap, not a rewrite (step F1 below turns every write into a named action like `openPack`). Move to Level B only if the friends start comparing collections or trading.

## 4. Security rules (`firestore.rules`)
Sketch for Level A (written and tested in step F3, not deployed before Gandalf's go):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function signedIn() { return request.auth != null; }
    function isMe(uid) { return signedIn() && request.auth.uid == uid; }
    function allowed() { return exists(/databases/$(db)/documents/allowlist/$(request.auth.token.email)); } // only if Q3 = invited friends

    match /players/{uid} {
      allow read: if isMe(uid);
      allow create: if isMe(uid) && allowed() && validPlayer(request.resource.data)
                    && request.resource.data.coins == 500;              // everyone starts the same
      allow update: if isMe(uid) && validPlayer(request.resource.data);
      allow delete: if false;

      match /slabs/{slabId} {
        allow read: if isMe(uid);
        allow create: if isMe(uid) && request.resource.data.grade is int
                      && request.resource.data.grade >= 1 && request.resource.data.grade <= 10;
        allow update, delete: if false;                                  // grades are final
      }
    }
    match /{document=**} { allow read, write: if false; }               // everything else closed
  }
}
// validPlayer(d): only the known keys (d.keys().hasOnly([...])), coins is int >= 0, name is a string of 1-20,
// saveVersion == 2, daily.packClaimed (if changed) == request.time.
```

Level B: `players/{uid}` and `slabs` become `allow write: if false` (only Cloud Functions write, they bypass rules), `prefs/ui` stays `isMe(uid)`.

If friends should see each other's slabs or stats later, add `allow read: if signedIn()` on `slabs` only. Not now.

Rules get their own tests (`@firebase/rules-unit-testing` against the emulator): "I can read mine", "I can't read yours", "I can't set coins to -5", "I can't change a slab's grade", "unknown fields are refused".

## 5. Offline and the local fallback
- **The app has to start fast and work on a bad connection.** The Firestore web SDK can keep a copy on the device (`persistentLocalCache`): the player document opens from the device copy, and Level A writes are queued and sent when the phone is back online.
- **`save.js` stays synchronous for the screens.** At sign-in it loads the player document once into memory; `Save.me()` reads memory; `Save.changeMe(fn)` changes memory at once (the screen updates right away) and sends the write in the background. A small "saving…/offline" chip shows when writes are waiting. A live listener (`onSnapshot`) updates memory if the same account changes on the other device.
- **Level B and offline:** a server roll needs a connection. Buy / open / slab buttons show "You're offline" instead of failing quietly. Playing vs the bot works offline; the reward is sent when you're back.
- **The localStorage save stays as a backend for tests and for working without internet:** `?local` in the URL (or no Firebase config found) = today's behaviour, profiles and all. All existing Playwright specs keep running on it unchanged. It is **not** offered to players as an option, so nobody ends up with two different collections.

## 6. The current local save: bring it over, or start fresh?
Save v2 started on 30 Nov ("Gandalf chose to start fresh"), so the local saves are a day or two old and mostly test data (and godmode coins).
- **Start fresh (recommended):** first sign-in = a new player, 500 coins, the starter deck. Nothing to build, nothing to cheat with.
- **Bring it over once:** on first sign-in, if this device has a local profile, offer "Bring <name>'s cards to your account". Easy at Level A (the browser uploads its own save, so it is as trusted as the rest). At Level B the server would have to accept whatever the browser claims, which undoes the point of Level B.

## 7. Which Firebase project
Today there are: `card-game-2026` (the V4 game, `.firebaserc`, Realtime Database with live accounts and wallets) and the planned **second project for the 2.0 game** (`FIREBASE_CONFIG_2`, not needed until 2.0 slice B, not in any workflow yet).

**Recommendation: a new, third project just for Bench v2** (for example `mosjes-bench`). Reasons: the V4 project has real players and wallets that must never be touched; the 2.0 project belongs to the real 2.0 game, whose data model (Realtime Database, `users/{uid}/wallet`) doesn't match Bench v2's copies and slabs; and a separate project can be deleted in one click if Bench v2 is dropped. If Bench v2 later *becomes* the 2.0 game, its data moves then. Gandalf creates the project in the console himself (Claude walks him through it); it uses **Firestore**, not the Realtime Database the old games use (better rules and queries for copies and slabs, and the free amounts are plenty).

## 8. Hosting and deploy
Today Bench v2 runs only on `localhost:5510` (and the Pixel via `adb reverse` or Wi-Fi).
- **Local first, always:** the Firebase **Emulator Suite** runs Auth + Firestore (+ Functions) on the PC with fake accounts. Steps F2–F5 are built and tested entirely on it. No cloud, no cost, nothing public.
- **Then one place online.** Two options:
  - **Firebase Hosting (recommended):** free, HTTPS, and **preview channels**: a temporary link like `mosjes-bench--pixel-test-abc123.web.app` that expires after 7 days. That's the safest way to try it on the Pixel away from home. Google sign-in works best when the site and Firebase share a domain.
  - FTP to eightytwenty.nl (like V4 and 2.0): keeps one host, but Google sign-in on another domain needs that domain added in the console, and the redirect sign-in flow has known trouble in Chrome on other domains (popup works).
- **Rule kept:** every public deploy (and every push to a branch that deploys) needs Gandalf's explicit go. A GitHub workflow is only added after he says so; until then deploys are run by hand (`firebase hosting:channel:deploy`) after his go. Firebase config (the web `apiKey` etc.) isn't secret, but it still goes in a GitHub secret like the other games, and `noindex` stays on.

## 9. Cost (free tier)
| Service | Free amount (Spark and Blaze) | Friend group estimate (10 players) |
| --- | --- | --- |
| Auth (Google / email) | free, tens of thousands of users a month | 10 users |
| Firestore | 50,000 reads, 20,000 writes, 20,000 deletes a day; 1 GB stored | ~10 reads + ~50 writes per player per day ≈ 600 a day. Under 5% |
| Hosting | 10 GB stored, **360 MB a day downloaded** | **watch this:** the card art the prototype loads is ~39 MB. Ten first visits a day = the whole allowance. Browser caching helps on repeat visits; shrinking the art (WebP, ~300 KB each) fixes it |
| Cloud Functions (Level B only) | needs **Blaze** (card on file); 2 million calls a month free | a few hundred calls a day: €0 |

- **Level A runs on the free Spark plan: €0, no card needed.**
- **Level B needs Blaze.** Still €0 at this size, but a card is on file: set a **budget alert at €1** on day one. Deploying functions also stores a small build image (Artifact Registry), which can cost a few cents a month; set the image cleanup policy the deploy offers.
- No Cloud Storage needed (art is served from Hosting).

## 10. Build order (phases), each with its tests
Nothing starts before Gandalf's go. Every step keeps the full prototype test batch green (`npx playwright test -c tests/proto-bench-v2/playwright.config.cjs` + `npx vitest run tests/proto-bench-v2`), on the local backend.

| Step | What | Tests | Cloud? |
| --- | --- | --- | --- |
| **F1. Named actions** (local only) | Every save write becomes one named action in one file (`js/app/actions.js`): `buyPack`, `claimFreePack`, `openPack`, `sealSlab`, `claimStarter`, `reportGame`, `markSeen`, `setFeatured`, `openSlab`. Screens call these instead of `Save.changeMe` with their own function. Same behaviour, same localStorage | All existing specs, unchanged; a vitest per action (coins, counts, copies stay in step) | No |
| **F2. Backend switch** (local only) | `save.js` gets two backends behind the same API: `local` (today) and `firebase` (memory copy + Firestore). `?local` or no config → local | Existing specs on local; a unit test that both backends pass the same action tests | No |
| **F3. Emulator + rules** | `firebase.json` for the bench (separate from the V4 one), `firestore.rules`, Emulator Suite on the PC | Rules tests (§4) with `@firebase/rules-unit-testing` in vitest; needs Java for the Firestore emulator | No (emulator) |
| **F4. Sign-in** | Login screen: Google sign-in + name for new players; Sign out; `onAuthStateChanged` routes to Login / Dashboard | Playwright against the Auth emulator (fake Google user): sign in, name, dashboard, reload stays signed in, sign out | No (emulator) |
| **F5. Player in Firestore** | Firestore backend live: create player with starter deck, all screens read/write through it; offline cache; "saving/offline" chip | Playwright on the emulator: buy → open → slab → reload → same data; second browser context = "other device" sees it; offline → online queue | No (emulator) |
| **F6. Real project + preview link** | Gandalf creates the project; Firestore rules deployed; Hosting preview channel; he tests on the Pixel | Read-only smoke script on the preview URL (load, sign-in page shows) | **Yes, only after his go** |
| **F7 (optional). Level B** | Blaze + budget alert; Cloud Functions for the rolling actions (same `packs.json`, same odds code); rules close the player doc | Functions tests on the emulator (odds in a 10,000-pack run match `packs.json`; can't buy without coins; free pack once a week by server time); Playwright again | **Yes, only after his go** |
| F8 (later) | Friends: see each other's slabs, a vault wall, trading | – | – |

F1 and F2 are worth doing even before Firebase is chosen: they make the save cleaner and the switch small. They do touch `save.js` and every screen, so they wait until the card-design work (step 4, slabs) is merged.

---

## Answers (Gandalf, 2 Dec 2026)
All 7 recommended answers taken:
1. Google sign-in, then the name friends know you by.
2. Friends' honour (rolls stay in the browser; nobody can touch another player's data). No card on file.
3. Only invited friends (an email allow-list; Gandalf supplies the emails at build time).
4. Start fresh: 500 coins + the starter deck.
5. A new Firebase project just for Bench v2 (e.g. "mosjes-bench").
6. Firebase Hosting temporary preview link, made only on Gandalf's go.
7. `?godmode` online only for Gandalf's account.

`ui/card-face-final` is merged into `proto/bench-v2` (2 Dec, a010db9), so the build can start from there.

## Build progress (branch `feature/bench-firebase`, from `proto/bench-v2`)
**2 Dec 2026: F2–F5 built and tested on the emulator. Nothing online yet (F6 waits for Gandalf).**
- **Cloud mode** = a Firebase config in `prototypes/bench-v2/js/app/cloud/config.js` (still `null`) or `?emulator`; `?local` always forces the device save. With no config the game is exactly as before. All Bench specs now open `index.html?local`.
- `js/app/cloud/cloud.js`: the only file that talks to Firebase (SDK 11.10.0 from gstatic, loaded only in cloud mode). `cloud-save.js` swaps the `MosjesSave` methods for the cloud ones (same API, so no screen changed): the player is loaded once into memory and every change writes the whole document in the background; a chip shows "Saving…" / "Offline". Device copy on (`persistentLocalCache`).
- Login: `cloud/signin-panel.js`: Sign in with Google → not invited = "ask Gandalf" → the name once → dashboard. The dashboard's "Switch player" becomes "Sign out".
- Godmode online only when `allowlist/{email}` has `admin: true`.
- `prototypes/bench-v2/firestore.rules` + `firebase.json` + `.firebaserc` (`demo-mosjes-bench`, an emulator-only id; the V4 `card-game-2026` files at the repo root are untouched).
- **Tests:** `npm run test:bench-cloud` (needs Java 21, installed 2 Dec): 14 rules tests (invite only, only your own data, 500 to start, no negative coins, no unknown fields) + 3 Playwright specs on the emulator (sign-in flow, the save follows you to a reload and a second device, godmode only for the admin).
- **Changed from the plan:** F1 (named actions) skipped: it only matters for Level B, and Gandalf chose Level A. Slabs stay inside the player document (no subcollection) to keep one read per start; split them out when friends get to see each other's slabs (F8).
- **2 Dec, F6 part 1 done (Claude in Gandalf's Chrome, on his request):** project `mosjes-bench` created (no Analytics, no Gemini), Firestore Standard in **eur3 (Europe)**, production mode; Google sign-in on (public name "MOSJES Bench"); `allowlist/gandalf.van.dyck@gmail.com` with `admin: true`; web app "bench" registered; `firestore.rules` published from the console. The config is in `config.js`, so the game now uses the cloud save by default (`?local` for the device save). `.firebaserc` has `live: mosjes-bench` next to the emulator id.
- **Still open:** Gandalf's first real sign-in on localhost; friends' emails into `allowlist`; Hosting preview link (art size + `../../` art paths first).
- **Hosting ready (2 Dec):** `npm run bench:build` makes `prototypes/bench-v2/dist/` (repo layout kept, only the 25 card arts + 2 fonts the game names: 3.2 MB, so no shrinking needed); `npm run bench:deploy` builds and deploys Hosting + rules to `mosjes-bench`. Gandalf's later message ("publish the entire prototype so I and my friends can playtest later") → the permanent site **https://mosjes-bench.web.app** instead of a 7-day preview link (preview domains would also need adding to Google sign-in's authorized domains). Safe because only allowlisted emails can play; `robots.txt` + `X-Robots-Tag` keep it out of search. The only step left is a one-time `npx firebase login` on this PC (Gandalf's own Google consent).
- **Open sign-up (Gandalf, 2 Dec, overrides Q3):** "they'll make one themselves when they're ready": anyone with a Google account can sign in and gets a player. `allowlist` now only marks the admin (`admin: true` = godmode). Rules: `players/{uid}` = only your own, any signed-in Google account.
- **Economy check (2 Dec):** `tests/proto-bench-v2/cloud/economy.spec.js` proves on the emulator that the starter deck (all of deck.json), buying (1 + bundle), the free weekly pack, opening packs (copies with finish + condition), grading a slab and bot-game coins/stats all land in the cloud account and survive a reload; plus a 20,000-pack run of the booster odds (Holo ~20 %, Confetti ~1 %).
- **Was next (F6, needs Gandalf):** he creates the Firebase project `mosjes-bench` (Firestore + Google sign-in), we paste its web config into `config.js`, add the friends' emails to `allowlist` in the console, deploy the rules, and make a 7-day Hosting preview link. Before that: shrink the card art (~39 MB) and decide how Hosting serves the art that lives outside `prototypes/bench-v2/` (`../../` paths).

## Questions for Gandalf
Each with a recommended answer. None of them block the plan; they block the build.

1. **How do friends sign in?** Today you type a name, no password. With accounts the cards follow you from the Pixel to the PC.
   - **Recommended: Google sign-in** (one tap on the Pixel; no passwords), then type the name your friends know you by.
   - Other options: email link, email + password, or play as a guest first.
2. **How much do we care about cheating?** Right now packs, grades and coins are rolled in the browser, so a friend who knows DevTools can give themselves anything.
   - **Recommended: "friends' honour" first** (free, no card, faster to build); each player can only change their own cards, never someone else's. Move the rolls to the server later only if it starts to matter (trading, bragging rights).
   - Other option: server rolls from day one (needs Firebase's pay-as-you-go plan with a card on file, still €0 at this size, and more work).
3. **Who can make an account?** If the site is online, anyone with the link could sign up.
   - **Recommended: only invited friends** (Gandalf keeps a list of their email addresses in Firebase; others see "ask Gandalf for an invite").
   - Other option: anyone with the link.
4. **The cards you have now on this device: bring them, or start fresh?**
   - **Recommended: start fresh.** Save v2 is only a day old and full of test and godmode data. Everyone starts with 500 coins and the starter deck.
   - Other option: a one-time "bring my local cards" button on first sign-in.
5. **Which Firebase project?**
   - **Recommended: a new project just for Bench v2** (for example "mosjes-bench"), so the V4 game's real accounts and the 2.0 game's project are never touched, and it can be deleted cleanly.
   - Other options: reuse the 2.0 project, or the V4 one (not advised: live player data).
6. **Where does the online test version live?**
   - **Recommended: Firebase Hosting with a temporary preview link** (free, expires after 7 days, made only when you say go), so you can test on the Pixel anywhere.
   - Other option: a folder on eightytwenty.nl, like the other two games.
7. **Should `?godmode` survive online?** It gives 9999 coins and endless free packs.
   - **Recommended: yes, but only for your account** (a switch only you have), so friends' collections stay fair.
   - Other options: off online, or on for everyone during playtests.

## Risks
| Risk | What could go wrong | How the plan handles it |
| --- | --- | --- |
| Cheating at Level A | A friend edits their coins or pulls a Confetti 10 in DevTools | Accepted for a friends' prototype; rules stop anyone touching *others'* data; F1 makes Level B a swap |
| Game rewards can never be fully safe | The bot game runs in the browser, so "I won" can be faked even at Level B | Server limits (minimum game length, a daily cap); a real fix is a server-run game, out of scope |
| Breaking the screens during the switch | `save.js` is synchronous today and every screen relies on that | Keep the sync API with an in-memory copy (§5); local backend + all existing specs stay as the safety net |
| Clash with the card-design work | F1/F2 touch `save.js` and every screen while the main chat changes slabs and copies | Start only after `ui/card-face-final` is merged; one chat at a time on `save.js` |
| Hosting allowance | ~39 MB of card art vs 360 MB/day free download | Shrink the art (WebP) before going online; check usage in the console the first week |
| A card on file (Level B) | Pay-as-you-go could bill if something loops | Budget alert at €1; Level A needs no card at all |
| Touching live data by mistake | The repo's `.firebaserc` points at the V4 project `card-game-2026` | Bench gets its own `firebase.json`/`.firebaserc` in its own folder and an explicit `--project`; no command runs against V4; the Emulator Suite until Gandalf's go |
| Two saves drifting | Local and cloud collections for the same person | Local backend only for tests (`?local`), not a player option; Q4 decides the one-time move |
| Sign-in on another domain | Google sign-in redirect is unreliable on a domain that isn't the Firebase one | Firebase Hosting (Q6), or the popup flow |
| Save format changes later | New fields (design steps, trading) on old cloud documents | Keep `saveVersion`; `save.js` fills defaults (it already does with `DEFAULTS`); a version bump comes with a small upgrade step, not a wipe, once friends have real collections |
| Emulator needs Java | Firestore emulator won't start without it | Install a JDK once (F3); note it in the handoff |

**16 Dec 2026, an old copy can't overwrite a newer save** (Coert's save was lost that way and put back from a one-hour-old
version): the game always loads the save from the database itself, never from a copy on the device. Every save carries
`rev { id, was }`; `followsOn()` in `firestore.rules` refuses one that was not made from the save that is there now
(`js/app/cloud/save-sync.js`). Changes that have not arrived yet are kept in localStorage and go on at the next start, if nothing
newer was saved. Tests: `tests/proto-bench-v2/cloud/stale-copy.spec.js`. Old versions stay readable for one hour only
(`readTime`): on a "my cards are gone" report, read those first.
