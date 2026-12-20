# Hand-off: Bench v2 ("Mosjes Card Game"), 17–20 Dec 2026

For the next Claude. Read this first, then `STATUS.md` and `HANDOFF.md`. Everything below is **live** on
`bench-live` (auto FTP to eightytwenty.nl/MCG) unless it says otherwise. Last commit when written: `2fcb9225`.

## How Gandalf works (keep doing this)

- Gandalf (owner, they/them, in-game name "Gandalf") talks to **one main chat**. Every bug or feature goes to its
  **own subchat** (one per fix). Questions go to Gandalf from the main chat with buttons, in plain words, never jargon.
- **Standing go:** tested Bench fixes go live without asking (push to `bench-live` as a fast-forward). Exceptions that
  need Gandalf's yes first: Firestore rules deploys, billing/Blaze, anything that changes players' saves in bulk, and
  work Gandalf explicitly said to hold (e.g. card wear v4 waited for "go live").
- Subchat checklist: start from the latest `origin/bench-live` (a new worktree is cut from `main`, which is 700+
  commits behind), test failing-first, merge the latest `origin/bench-live` right before pushing (many subchats push
  the same day), never force-push, never touch `main` or `obby-2.0`, no Firebase hosting deploy, confirm the deploy run
  and the live file, report in 1–3 lines with screenshot paths.
- Balance rule: card changes get a 1,000-game bot-vs-bot deck matrix; no matchup above ~65% (aim ~60%).
  The Protector (#1) honours Gandalf's late brother: never nerf or change it.
- Design: `docs/design/FRONTEND-AESTHETICS.md`; tokens only; no borders/outlines; no truncated text; no blur on cards;
  44px taps; test at 1920x1080 and on a Pixel 8 Pro. Since 19 Dec there is **one button system** (see below).

## Firestore quota (the big one)

Project `mosjes-bench` is on the **free Spark plan**: 50k reads, 20k writes a day, reset at **09:00 Dutch time**.
It ran out twice (19 Dec ~02:00 and 20 Dec ~02:00). When it's out every request gets 429 "Quota exceeded": saves,
packs and sales fail until 09:00.

- 19 Dec: bulk sale stops cleanly with "server too busy" (`d8fd634e`); "read less": the live Market only runs on Market
  screens, 50 newest sales (`c8b90596`); spec `cloud/reads-per-load.spec.js` (729 → 27 reads per load off the Market).
- 20 Dec: reads were the limit (~47k), writes ~13k. Fixes:
  - **Hidden tabs stop listening** (`e310ea2e`): after a minute hidden, the Market, supply and spin-pot listeners stop;
    they resume with a resume token. Five small listeners stay (own save, break switch, friend matches...). Specs
    cover idle hidden tab ≈ 0 reads, no stacking on navigation.
  - **Market summary doc** (`d4dc9a33`, rules deployed 20 Dec, backup of the old rules in the notes folder
    `firestore-rules-live-backup-20-dec-before-loose-summary.rules`): the Market reads one summary (per card+finish:
    copies for sale, asking price) instead of ~300 loose records; every loose buy/sell updates it in the same
    transaction; rules refuse mismatching entries. ~480 → ~180 reads per Market load (emulator). The **first Market
    visit after 09:00 on 20 Dec builds the summary once (~300 reads)**. Tabs on the old version can't buy/sell loose
    cards until they reload. Guard spec for writes: `writes.spec.js`.
  - **Break page until 09:00 20 Dec** (`f658abce`): time-based in code, no Firebase loaded at all while it shows (the
    normal switch `site/status.shut` can't be read when reads are exhausted). Opens by itself at 08:00 UTC.
    The break page has a carousel of **all cards #1–#152**, one big card at a time, random shiny finish each visit.
- **Still to watch:** whether the quota holds on the evening of 20 Dec. Gandalf chose "read less" over Blaze; don't
  switch billing without asking. If it runs out again: check reads vs writes, look for new listeners/loops.

## What shipped 17–20 Dec (all live)

**Battle screen (desktop, PR #14 merged):** face-off layout + fanned hand (230px, lifted 280px), calm hover (fixed hit
zones), drag a Mosje from the hand onto an empty Bank slot, one Log opener (edge tab + LAST TURN chip), desktop
"happening" pop-ups sit right of the Actives, bigger VS moment with player plates, new Game over pop-up (winner art,
XP bar "Level 8 · 1.833 / 2.300 XP", stats row, wear chips). New "Roll again?" pop-up for rerolls (source named, dice
marked, best miss pre-picked); DJ's reroll works on any dice in your own turn (Kan het?!, Larry, Dobbeltje), not a bug.

**Buttons:** Gandalf picked **Option B**: the main button is white with dark text everywhere, battle included; colour
only carries meaning (mint you, orange them, red damage, gold coins). Role-named tokens/classes in
`css/mosjes-ui.css`; a test fails on hand-typed button colours. Notes: `button-styleguide-19-dec.md` (notes folder).

**Cards & balance:**
- Heals ×3 (`a48df2da`); small +10/−10/direct damage ×3, tuned (`030c0006`).
- DJ 80/20 "Drop de Beat": "Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10." (Barrel-Dragon style).
- Iron Tuk + Gandoe synergy; FPS West + FPS Coert synergy; Gandoe the Destroyer loses 1 Energy after Lichten Uit
  instead of the cooldown; Gandalf asked (in that subchat) to balance other Mosjes' weaker attacks to ~Gandoe's level.
- Substances rework: 3-turn effects with a purple hourglass badge (`substance-ticks.js`).
- Heals removed from Flightsim Coert, Michelle and others (Gandalf's request in the copies subchat).
- Firewall #151 (Digital tool: no Weakness) in Gamekamer to help Digital vs Physical. Open: Obby Crew is the weakest
  starter deck (loses ~64% to Sterke Jongens), not started.
- **Doorroken chain** (new): Dikke Jonko (cost 2, heal 40, find Affoe) → Affoe (cost 1, heal 20, find Straffoe) →
  Straffoe (cost 0, die: hurt own Active or heal 10). Affoe has no art yet (can't roll Fuzzy until it has).
- Dobbeltje (was A Mili) is no longer a Substance: "Piecie · Trick".
- Ff Haaltje Nemen moved Frosty → Eclipse; boosters 77/77, 15 Mosjes each.
- **Card numbers** now run #1–#152 with no gaps (52 cards renumbered; saves store names, not numbers).
- Renames: Dubbele Temmings, Dobbeltje, the game is now **"Mosjes Card Game"** (not "Bench"); battle row says "Bank".

**Card wear v4 (PR #15 merged, live):** new wear look (centering any angle, rounded corners + fold, edge chips,
scratches then creases with random characters, ink flaws, rub-off with foil glints at ≤4, hover light, no sepia).
Centering never worsens from play; 1 in 10 wear after a match stays. Speed measured headless only:
**still to check on Gandalf's Pixel** that foils move smoothly. Code: `js/mosjes-wear-look.js` + helpers.

**Collection / Vault / Market:**
- Card pop-up: copies in their own scroll box, grouped by deck / special finish / plain; then a **foil picker** so you
  pick the exact copy to grade (Gandalf: "the only step where it matters which exact card you send").
- Grading speeds as buttons in the pop-up ("Grade · 12 hours · 200", "Express · 30 minutes · 600"); "Back to
  Collection" on the Sent-to-grading page; a Sell button on the grade result.
- Vault **Sell multiple**: select slabs, sell to the shop or list on the Market (editable prices), queue with
  progress, each slab once; listed / Traded / resale-wait slabs can't be ticked. Tidy two-row select bar.
- Market listings stay until cancelled; minimum price 1; friend's slab pop-up shows value.
- Daily spin card prizes are always **Mint 10**.

**Profile & trophies:** profile redesign (slabs first, one stats panel), display case full width, settings in the top
profile menu, West set = Martin + West merged, **Platina** = 4th tier on each friend set trophy (all Wavey 10s,
250,000 coins; rules allow tier 4), De Gouden Mos hidden from the cabinet until owned (buy it from "All trophies").

**Card index:** "needs changes" checks + **a note per card** with "With notes" filter and **Copy notes** (one line per
card to paste to Claude). Owner only; stored on this device only (localStorage).

**Other:** Home on tall PC screens, loading screen centred, Silverstone art, Those Eyelashes Tho art, TemPiecie art,
cat profile pictures (Chagrijn, Bliksem). FTP space: server ~5.5 GB of 20 GB after cleanup (dashboard figure was stale);
backup of what was deleted is `D:\hosting-backup-19-dec` (keep it).

## Open / next

1. Watch the Firestore quota on 20 Dec evening; first Market visit after 09:00 builds the summary.
2. Pixel check of card wear v4 on foils.
3. Obby Crew balance (weakest starter); keep an eye on the effect of the ×3 buffs.
4. Affoe needs art. Profile pictures still not in all places (see `bench-pickup-9-dec` memory).
5. Known failing tests that also fail on plain bench-live: `track.test.ts` ×2 (market), `motion.test.ts`
   (hard-coded colour in `fx-vs.css`), `dashboard.spec.js` card-count text (expects 150), `packs.spec` :51 :271,
   `slabs.spec` :55, flaky resale-wait. Fix when convenient.
