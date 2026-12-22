# The move to mosjes.nl

**Live since 22 Dec 2026 00:00** (release A and B done; the game is at mosjes.nl, /MCG/ hands players over).

**Freeing the space (Gandalf, 22 Dec):** the old folder `/Mosjescardgame/` keeps only its forward files (`dist-short/old/`:
.htaccess, index.html, robots.txt, sw.js); its 74 MB game copy is removed by the deploy. **/MCG/:** first kept the game until 5 Jan
2027 (players whose last change never reached the save could still send it from there). Later on 22 Dec Gandalf chose to stop
now: with `move` on, /MCG/ gets only `dist-short/mcg/` (index.html with move.js `data-wait="no"`, version.json, sw.js, an
.htaccess that sends other files on to mosjes.nl). It keeps forwarding for good. The /mcg-test/ rehearsal is no longer uploaded.

Plan, 21 Dec 2026. Gandalf bought mosjes.nl (Vedaweb, same hosting package as eightytwenty.nl)
and asked to move the game there, keeping the cert numbers, the No. 1s and the Market alive.

Gandalf's choices (21 Dec): the game opens at **mosjes.nl** itself; www.mosjes.nl and every old address forward there;
a **careful hand-over** (see below); **eightytwenty.nl/MCG keeps forwarding for good**.

## In short

- **Everything that matters is safe by design.** Cards, slabs, cert numbers, the No. 1s, coins, the Market, Swap, Daggoe,
  the pot, trophies and battle records are all in Firebase, stored per Google account. None of it knows the web address.
  Nothing in Firebase gets moved or copied.
- **What players notice:** they sign in with Google once more on mosjes.nl (a browser treats a new domain as a new site).
  Their settings and Gandalf's Card index notes come along by themselves.
- The build and deploy are ready behind two switches in `prototypes/bench-v2/tools/hosting/domain.json`: `release` and
  `move`, both `false`. With both off a deploy uploads exactly what it did before.

## What only Gandalf can do (before release A)

| # | Where | What |
| --- | --- | --- |
| 1 | Vedaweb / DirectAdmin | Check that mosjes.nl shows up under the same account as eightytwenty.nl. If the domain uses Vedaweb's name servers, it points to the server by itself (it doesn't yet on 21 Dec: the name is not found at all; that can take up to a day after buying) |
| 2 | DirectAdmin → SSL Certificates | Turn on the free Let's Encrypt certificate for **mosjes.nl and www.mosjes.nl**. Google sign-in only works over https |
| 3 | Firebase console → project mosjes-bench → Authentication → Settings → Authorized domains | Add **mosjes.nl** and **www.mosjes.nl**. Without this the sign-in pop-up refuses |
| 4 | Google Cloud console → APIs & Services → Credentials → the "Browser key" | Only if it has website restrictions: add `https://mosjes.nl/*`. If it says "None", nothing to do |

Then `node prototypes/bench-v2/tools/check-domain.cjs before` should say "All good."

## The hand-over (what the "careful bridge" does)

A browser keeps its storage per site, so mosjes.nl starts empty on every device. The old address hands each device over:

| On the device | What happens |
| --- | --- |
| Changes not sent to Firebase yet | The game at the old address sends them first (it does that anyway at every start). Done within 15 s: on to mosjes.nl. Later: a bar with a button, so nobody is pulled out of a pack opening |
| Sound, theme, animations, pop-ups, alerts off | Taken along |
| Card index notes and "Needs changes" ticks | Taken along. Notes made on both sites are both kept |
| Market "last visit" marks, live-match marks | Taken along |
| The picture upload key, godmode | Not taken along on purpose: type the key once more |
| Being signed in | Can't be taken along (Google keeps it per site): sign in once |

The settings travel in the part of the address after `#`, which never reaches a server, and mosjes.nl wipes it from the
address right away. The address itself is kept: an invite link `…/MCG/?play=abc` lands on `mosjes.nl/?play=abc`, and the
oldest address `/Mosjescardgame/…` still gets there (to /MCG/, then mosjes.nl).

## Releases

| Release | Change in `domain.json` | What happens | Who notices |
| --- | --- | --- | --- |
| A | `release: true` | mosjes.nl gets the game (and the picture upload page). eightytwenty.nl/MCG is unchanged. Both addresses work | Nobody, unless told. Gandalf tries mosjes.nl on his Pixel: sign in, open the Market, look at a slab's cert |
| B | `move: true` | eightytwenty.nl/MCG hands everybody over to mosjes.nl | Every player: one new sign-in |
| Back | `move: false` | /MCG/ plays again by itself, within one deploy (about two minutes) | – |

After each release: `node prototypes/bench-v2/tools/check-domain.cjs release` (or `moved`). For release B change nothing else
in the same push. Before any release: no other Bench release is running, and the newest `bench-live` is merged in.

## What is built (not deployed)

| Part | What it does |
| --- | --- |
| `tools/hosting/domain.json` + `domain.cjs` | The two switches; `move` without `release` is refused |
| `tools/hosting/make-domain.cjs` | Makes `dist-domain/site/` (the copy for mosjes.nl) from the /MCG/ copy, and with `move` puts the hand-over in /MCG/ |
| `tools/hosting/domain/move-data.js` | What a device takes along (one list, also read by the tests) |
| `tools/hosting/domain/move.js` | The old address's side, first in the page. Only acts on eightytwenty.nl and www.eightytwenty.nl |
| `tools/hosting/domain/arrive.js` | mosjes.nl's side, first in the page, before the game reads a setting |
| `tools/hosting/htaccess.cjs` → `site` | mosjes.nl: www and http:// go to https://mosjes.nl, always 302 (never 301, so going back stays possible) |
| `.github/workflows/deploy-bench.yml` | "mosjes.nl" steps, only with `release: true`, **before** /MCG/: /MCG/ never hands over to an older mosjes.nl |
| `js/app/cloud/cloud-save.js` | mosjes.nl counts as a real site (`?local` / `?emulator` do nothing there, as on eightytwenty.nl) |
| `tools/push/send.cjs` | Phone alerts name mosjes.nl once `move` is on |
| `tools/check-domain.cjs` | Looks at the real addresses (only opens pages) |
| Tests | `tests/proto-bench-v2/mosjes-nl.test.ts` (in `npm test`) and `mosjes-nl-move.spec.js`: the real build on two local sites, so the browser really keeps two storages |

## Left as it is, on purpose

- **eightytwenty.nl stays.** The old folders keep forwarding, and the Card index reference pictures already uploaded stay at
  `eightytwenty.nl/mcg-refs/img/` (notes keep their full address). New pictures go to `mosjes.nl/mcg-refs/`.
- **mosjes-bench.web.app** forwards to eightytwenty.nl, which forwards to mosjes.nl: it works, one hop longer. It can point
  straight at mosjes.nl later (a hosting-only deploy, Gandalf's call).
- **Home screen icons** made for eightytwenty.nl keep working through the forward. Add a new one from mosjes.nl.
- **Phone alerts** are not on. Turn them on after release B, so no phone signs up on both sites (SHORT-URL-PLAN.md, "If alerts go on first").
- The Firestore reads: every player loads their save once more at the new sign-in. That is one ordinary start each.
