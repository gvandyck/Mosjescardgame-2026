# Claude Code prompt: playmats, exact board design and faster levels (22 Dec 2026)

You are the **lead**. Split this over **4 chats that work at the same time**, so it goes faster.
Start chats A to D as parallel agents (or background sessions), each in its **own git worktree and branch**.
If Gandalf opens the chats himself, each one reads this file and he adds "You are chat A" (or B, C, D).

| Chat | Job | Branch |
|---|---|---|
| A | Exact board design: tilted mats | `ui/tilted-playmats` |
| B | Mat artwork: files and crops | `ui/mat-artwork` |
| C | Mats in the game: items, owning, shop, rules | `feature/level-mats` |
| D | Faster levels and the reward track | `feature/faster-levels` |

**Safety, for every chat**
- Never commit to `main`. Don't push to `bench-live` or deploy anything: that goes live. Gandalf says when.
- Live Firebase is **read only**. No writes, no restore, no rules deploy without his OK.
- Player data never goes into the repo, a commit or a log.
- These docs are on branch `docs/mats-and-levels` (from `bench-live`). Your work branch may start from it.
- Code is in `prototypes/bench-v2`, tests in `tests/proto-bench-v2`.

---

## Step 0: lead, before the split (small, one commit)
1. Base: `bench-live`. If `ui/no-card-borders` is not merged in it yet, merge that branch into your work branch first
   and keep the rules of its `docs/proto-bench-v2/no-card-borders/HANDOFF.md`. Work branch: `feature/mats-and-levels`.
2. Add these stubs with their final names, so nobody waits for another chat:
   - `MosjesFlexShop.grant(p, id)`: gives an item for free. C fills it in, D calls it.
   - `MosjesPics.matReady(id)`: true when the mat has its art file. B fills it in, C and D call it.
   - `MosjesSinks.levelTrack`: the reward table below, in a new file `js/app/level-track-config.js`.
3. Then start A, B, C and D from that commit.

**One owner per file.** Need a change in someone else's file? Ask that chat, don't edit it.

| Chat | Owns |
|---|---|
| A | `css/battle-desk.css`, `js/ui/desk-stage.js`, `js/ui/desk-*.js`, tile css and markup for the board |
| B | `assets/mat-art/`, a new `tools/make-mat-art.cjs`, `js/app/pics.js`, `css/pics.css` |
| C | `js/app/sinks-config.js` (only the `flex` part), `flex-shop.js`, `flex-share.js`, `rent.js`, `looks.js`, `firestore.rules` |
| D | `js/app/level*.js`, `level-track-config.js`, `css/screens/level.css`, `js/app/ledger.js`, and the `ledger` and `level` parts of `sinks-config.js` |

C and D share `sinks-config.js`, each only their own part.

**Merge order at the end:** A, B, C, D into `feature/mats-and-levels`. Run the tests after each merge. Then show Gandalf.

---

## The 24 final mats and the reward track (levels 5 to 50)
**Odd levels give a mat, even levels give coins, round levels give Duure packs.** The free booster at every level-up stays.

| Level | Mat | id | Art |
|---|---|---|---|
| 5 | De Daken | `mat-daken` | ready (Place) |
| 7 | Circuit Zandvoort | `mat-zandvoort` | ready (Place) |
| 9 | Punto Banco | `mat-punto-banco` | ready (Place) |
| 11 | Zo is Natuur | `mat-natuur` | ready (Place) |
| 13 | Ronnie's Kitchen | `mat-keuken` (exists) | ready (Place) |
| 15 | Youri's Woonkamer | `mat-youri` | ready (Place) |
| 17 | Gym | `mat-gym` (exists) | ready (Place) |
| 19 | De Cockpit | `mat-cockpit` | ready (Place) |
| 21 | Silverstone | `mat-silverstone` | ready (Place) |
| 23 | Orange Roots | `mat-roots` | Gandalf makes it |
| 25 | Glowing Sea | `mat-glowing-sea` | Gandalf makes it |
| 27 | Burning Sky | `mat-burning-sky` | Gandalf makes it |
| 29 | Crystals | `mat-crystals` | Gandalf makes it |
| 31 | Snow Valley | `mat-snow-valley` | Gandalf makes it |
| 33 | Star Valley | `mat-star-valley` | Gandalf makes it |
| 35 | Fire Swirl | `mat-fire-swirl` | Gandalf makes it |
| 37 | Red Tree | `mat-red-tree` | Gandalf makes it |
| 39 | Manta Sea | `mat-manta-sea` | Gandalf makes it |
| 41 | Lightning | `mat-lightning` | Gandalf makes it |
| 43 | Red Skyline | `mat-red-skyline` | Gandalf makes it |
| 45 | Night Wave | `mat-night-wave` | Gandalf makes it |
| 47 | Dragon in Waves | `mat-dragon-waves` | Gandalf makes it |
| 49 | Red Leaf Dragon | `mat-leaf-dragon` | Gandalf makes it |
| 50 | Overgrown City | `mat-overgrown-city` | Gandalf makes it |

| Level | Coins or packs |
|---|---|
| 6, 8, 12, 14, 16, 18 | 500 coins each |
| 22, 24, 26, 28 | 1,000 coins each |
| 32, 34, 36, 38 | 1,500 coins each |
| 42, 44, 46, 48 | 2,000 coins each |
| 10 / 20 / 30 / 40 / 50 | 1 / 2 / 3 / 4 / 5 Duure packs (50 also gives its mat) |

That is 21,000 coins and 15 Duure packs over the whole track. Coins at a level-up are new: the old rule was "level-up pays
no coins". Gandalf changed that on 22 Dec, so update the comments and tests that say otherwise.

---

## Chat A: exact board design
Build the desktop board like the canvas "Tilted playmats on the battle screen", page **Board layout**
(https://claude.ai/artifact/BYc1uZc1fn1WvHxjYGUQaq), and the pictures next to this file:
`board-both-mats.jpg` and `board-only-your-mat.jpg`.
Smoked glass, not rubber. Desktop only (1100 px and wider). **Phone: the mat stays flat.**

The exact values are in the CSS at the bottom of this file. In words:
- Both mats lie on ONE tilted plane, both 408 px high. Cards, panels and hand stay flat on top and are never blurred.
- Each row is centred on its own mat. The opponent's row is 18 px lower than now, yours 107 px lower. "VS" sits in the gap, without lines beside it.
- The hand sits 24 px lower and covers the front edge of your mat a little.
- **The opponent's mat art is turned 180 degrees**, so it faces them. Only the art: cards, names and light stay upright.
- No mat worn = no mat on that side. The cards stay in the same spot, so nothing jumps. Check all four cases: both, only you, only them, none.
- **Blue is you, red is them.** No mint and no orange on the battle board.
- No line, outline, border or ring around a mat or a card. Thickness is only soft shadow.
- Soft white light behind Bank cards and the Place card. Actives keep their blue or red light.
- Tiles: no HP bar. The HP number has the colour: green when full, yellow in between, red at 30% or less. "90 / 90 HP" close together. No "No Energy" text.
- Bank tiles show one line for ability or synergy (ability first). Grey when its condition isn't met. Real game text and real conditions, not the mockup's words.
- While choosing a target: both mats go darker, tiles you can't pick go darker but not see-through.
- Put new colours in tokens in `mosjes-ui.css`.

Until B has files, use the old Place art. Check: 1920x1080 and 1280x800, a real target pick, dragging to an empty Bank slot,
2 attacks + ability + Retreat (the Attacks panel must not go behind the hand), reduced motion, `no-card-rings.spec.js`.

---

## Chat B: mat artwork
1. Write `tools/make-mat-art.cjs`: it cuts a mat from a source picture and writes `assets/mat-art/<id>.webp`, **1400 x 408** (plus 2800 x 816
   when the source is wide enough). Never enlarge a small source to fill the 2800 version.
2. Cut the 9 Place mats, full width, with the middle of the strip at this height of the picture (0 = top, 1 = bottom):

| id | Source in `assets/place-art/` | Middle |
|---|---|---|
| `mat-daken` | De Daken.jpeg | 0.40 |
| `mat-zandvoort` | Circuit Zandvoort.jpeg | 0.60 |
| `mat-punto-banco` | Punto Banco.jpeg | 0.62 |
| `mat-natuur` | place-Zo is Natuur.jpeg | 0.66 |
| `mat-keuken` | Ronnies Kitchen.jpeg | 0.50 |
| `mat-youri` | Youris Woonkamer.jpeg | 0.43 |
| `mat-gym` | Place The Gym.jpeg | 0.36 |
| `mat-cockpit` | De Cockpit.jpeg | 0.42 |
| `mat-silverstone` | Silverstone arcade.jpeg | 0.56 |

3. Also cut the mats that stay in the shop: Arcade 0.74, Woonkamer 0.33, Het Podium 0.67, Bank Chilling 0.55. Bank Chilling has a white
   edge: use only 13.5% to 86% of its width.
4. `pics.js`: a mat now draws its own file from `assets/mat-art/`, no longer the Place card's art. `matReady(id)` = the file is there
   (from a generated list, not by trying to load it).
5. The other 15 mats: **don't use pictures from the canvas**. They belong to other Midjourney users. Gandalf makes his own versions (his prompts: `MIDJOURNEY-PROMPTS.md`)
   and puts them in `assets/mat-art/source/<id>.png`. Your tool picks them up by itself. Until then they are not ready.
6. Tell Gandalf which sources are too small. Gym and Zo is Natuur are only 512 px wide.

---

## Chat C: mats in the game
- Add the new mats to `flex.items`, each with `reward: true` and no price. They are not for sale: the Looks page shows them as
  "Level 23" until you have them.
- `grant(p, id)`: puts it in `p.flex.own`, free, once. No ledger line, because no coins move.
- **Playmats open at level 5** (was 30): `minLevel` and `unlocks.playmats`, because the first reward mat comes at 5.
- Gym and Ronnie's Kitchen were for sale or for rent and are now rewards. Take them out of the shop. Who bought Gym keeps it, and gets its
  10,000 coins back when they reach level 17. Who rents the Kitchen keeps it until the paid week ends, then the rent stops.
- Arcade, Bank Chilling, Woonkamer and Het Podium stay in the shop as they are.
- `firestore.rules`: add the new ids to `flexLook`. Watch the 1000-expression limit, and keep `flex-rules-sync.test.ts` green.
  **The rules must go live before the game does**, or wearing a new mat is refused. Put that in the release steps.
- Tests: grant twice gives one mat, a reward mat can't be bought, a mat that isn't ready can't be worn, a friend sees your mat.

---

## Chat D: faster levels and the reward track
Problem (Gandalf): "around lvl 10 it gets very hard to level, let alone reaching lvl 20 or 30".

Now: XP to the next level = 100 x level^1.5. A bot win is 100 XP.

| To reach | XP now | Bot wins now | XP with power 1.0 | Bot wins then |
|---|---|---|---|---|
| Level 10 | 11,200 | 112 | 4,500 | 45 |
| Level 20 | 67,200 | 672 | 19,000 | 190 |
| Level 30 | 189,000 | 1,890 | 43,500 | 435 |
| Level 50 | 689,600 | 6,896 | 122,500 | 1,225 |

### 1. Look at the real players first (read only)
- `node tools/firestore-backup.cjs backup <folder outside the repo> --only=players`, then read the copy, never the live database.
  Delete the copy when you are done.
- Per player: level, total XP, XP per road, account age, last seen, and XP per **active** day. Active days and wins per day come from
  the ledger in the save (30 days, coins per reason; a bot win pays 200). Remember that `start()` gave old players XP for play from before levels existed.
- Leave out test accounts and people who never came back, and say who you left out.

### 2. Pick the curve
Aim for a normal active day of a normal player (the middle one, not the top one):

| Level | About |
|---|---|
| 5 | 1 to 2 days |
| 10 | 1 week |
| 20 | 1 month |
| 30 | 2 months |
| 50 | 5 months |

- Start from power 1.0 and change `base` and `power` until the real numbers fit. Change only the curve, not the XP per action.
- **Nobody may drop a level.** Test that against every real save.
- **Show Gandalf before you finish it:** each player's level now and after, days to 10 / 20 / 30 / 50 for the middle and the top player, and
  one recommendation. Build on with your recommendation while you wait, and only finish the curve after his OK.

### 3. Rewards
- One function pays a level: the free booster (as now), plus the line in `levelTrack`. Store what was given in `p.xp.given`, so a reward is
  never paid twice, also not on two devices or after a reload.
- Players who are already past a level get those rewards too. The new curve also moves people up, so they get several at once.
  **First do a dry run on the copy** and show per player how many boosters, coins, Duure packs and mats they would get. If it is a lot, say so.
- A mat that isn't ready yet: the level still counts, the mat is **kept for the player** and given by itself when the art is there. Show it as "Coming soon".
- Coins get their own ledger reason, `level`.

### 4. Screens (the game's own style, no hard borders, no black fills)
- **Rewards**, opened from the level card on the Profile and the XP line on Play: all levels 5 to 50 in one list, your level in the middle when it opens.
  Mats show as a wide picture, coins and packs as small lines. Three looks: got it, next one (with "1,200 XP to go"), later (darker).
- **Level-up screen**: show the mat large, with "Use this playmat" next to "Nice". Several levels at once = one screen with everything you got.
- Play screen: the XP line says what is next, for example "Level 7: Circuit Zandvoort".
- Tests: the curve, no level lost, every reward once, catching up over several levels, a mat that isn't ready, a save from before this change.

---

## When everything is merged
Show Gandalf in one message: pictures of the four mat cases, the Rewards screen and the level-up screen, the player table with the new curve, what the
dry run gives away, the tests, and the release steps in order (backup, rules, game). Then wait for his OK.

---

## Exact CSS from the canvas (chat A)
The canvas calls the plane `#mt .pl` and a mat `.m`. Use the game's own names. `--mat` is the art.

```css
/* the table and the two mats, px on the 1920 x 1080 stage */
.mats { position: absolute; inset: 70px 0 auto; height: 700px; perspective: 1700px; perspective-origin: 50% 30%; pointer-events: none; z-index: 0; }
.mats .plane { position: absolute; left: 50%; top: 0; width: 1400px; height: 100%; margin-left: -700px; transform: rotateX(24deg); transform-origin: 50% 504px; }
.mat { position: absolute; left: 0; right: 0; height: 408px; border-radius: 18px;
  background: linear-gradient(115deg, rgba(8,6,14,.3), rgba(8,6,14,.55) 60%, rgba(8,6,14,.4)), var(--mat) 50% 50% / cover no-repeat;
  box-shadow: 0 8px 5px -1px #1d2030, 0 20px 18px -4px rgba(0,0,0,.85), 0 54px 60px -14px #000; }
.mat.them { top: -65px; background: #08060e; }
.mat.you { top: 374px; }
/* the opponent's art faces them; the dark layer is turned back so the light comes from the same side */
.mat.them::before { content: ""; position: absolute; inset: 0; border-radius: inherit; transform: rotate(180deg);
  background: linear-gradient(295deg, rgba(8,6,14,.3), rgba(8,6,14,.55) 60%, rgba(8,6,14,.4)), var(--mat) 50% 50% / cover no-repeat; }
/* one soft shine */
.mat::after { content: ""; position: absolute; inset: 0; border-radius: inherit;
  background: linear-gradient(115deg, transparent 28%, rgba(255,255,255,.13) 38%, transparent 50%); }

/* where the rows stand */
.dboard { z-index: 1; }
.dbench.them, .dact.them, .dplace { position: relative; top: 18px; }
.dbench.you, .dact.you, .dside { position: relative; top: 107px; }
.dvs { position: relative; top: 46px; }
.dvs i { opacity: 0; }
#app.desk .dside { align-self: center; }
#app.desk .dhand { bottom: -24px; }

/* blue is you, red is them */
#app.desk { --side-you: #4682ff; --side-them: #ff465a; --ui-them: var(--side-them);
  --light-you: 0 0 1em color-mix(in srgb, var(--side-you) 95%, transparent), 0 0 3em .4em color-mix(in srgb, var(--side-you) 65%, transparent);
  --light-them: 0 0 1em color-mix(in srgb, var(--side-them) 92%, transparent), 0 0 3em .4em color-mix(in srgb, var(--side-them) 60%, transparent);
  --light-card: 0 0 calc(var(--bw) * .08) rgba(246,244,251,.5), 0 0 calc(var(--bw) * .22) rgba(246,244,251,.26); }
#app.desk, #app.desk .tile { --ui-accent: #78a5ff; --ui-glow: 0 0 30px rgba(70,130,255,.45); }
#app.desk .tile { --side: var(--side-you); --light-target: 0 0 1.1em var(--side), 0 0 3em .6em color-mix(in srgb, var(--side) 82%, transparent); }
#app.desk .tile.them { --side: var(--side-them); }
#app.desk .tile:not(.active, .empty, .target, .dim),
#app.desk .stage:not(:has(.tile.target)) .dplacecard .mc { box-shadow: var(--light-card), var(--card-lift); }

/* choosing a target */
@keyframes pulse-mat { 50% { box-shadow: 0 0 1em color-mix(in srgb, var(--side) 76%, transparent), 0 0 2.4em .3em color-mix(in srgb, var(--side) 52%, transparent); } }
#app.desk .stage:has(.tile.target) .mat { filter: brightness(.5) saturate(.55); }
#app.desk .tile.dim { opacity: 1; filter: brightness(.42) saturate(.7); }

/* HP number: green #3fc950 when full, yellow #ffd36e in between, var(--ui-danger) at 30% or less */
/* ability or synergy on a Bank tile */
#app.desk .tile .trait { font: 600 13px/1.2 var(--font-body); color: var(--ui-text); text-shadow: 0 1px 3px #000, 0 0 6px #000; }
#app.desk .tile .trait b { display: block; margin-bottom: 2px; font: 800 10px/1.2 var(--font-head); letter-spacing: .12em; text-transform: uppercase; }
#app.desk .tile .trait.off, #app.desk .tile .trait.off b { color: var(--ui-muted); }
#app.desk .tile:has(.trait) .tart::after { background: linear-gradient(180deg, rgba(0,0,0,.25) 0%, transparent 18%, transparent 30%, rgba(0,0,0,.72) 52%, rgba(0,0,0,.94) 100%); }
```
Ability label: `--ui-boost`. Synergy label: `--ui-accent`. Very bright mats (Snow Valley, Star Valley) and very red ones (Ronnie's Kitchen, Red Tree)
get an extra `filter: brightness(.72) saturate(.8)`.
