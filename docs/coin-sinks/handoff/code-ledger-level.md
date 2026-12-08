# Code handoff: coin ledger (phase 0) and player level (phase 1), 8 Dec 2026

Branches, local only: `feature/coin-ledger` (from `origin/bench-live`) → `feature/player-level` (contains both).
Nothing pushed, deployed or touched in live data.

## Deploy order (read first)
1. **Deploy `firestore.rules` BEFORE the code.** The code writes new fields; with the old rules **every save is refused**.
   The new rules accept the old game too, so deploying them early is safe.
2. Rules added: `players` may hold `ledger` and `xp`; once a save has `xp`, a write without it is refused (a tab still on
   the old game shows "Not saved · reload"); new collection `ledgerTotals/{uid}`; `benchProfiles` may hold `level` and
   `xpSplit`.
3. `ledgerTotals` is readable by every account on the `allowlist`. Today that should be only Gandalf: keep it so.

## What changed
- `js/app/sinks-config.js`: every number (`ledger`, `level` sections).
- `js/app/ledger.js`: `MosjesLedger`. All 24 places that changed coins now call it.
- `js/app/ledger-share.js`, `js/app/coin-dev.js`, `css/screens/coin-dev.css`: the "Coins dev" panel (`?dev` or godmode;
  online only for allowlist accounts, admin switch on or off). Your days, your reasons, everyone's 7 days, your level.
- `js/app/level-rules.js` (curve), `level-xp.js` (what each event is worth), `level.js` (state, rewards, head start).
- `router.js` (starting XP once, bought cards after their undo), `profile-share.js` (`level`, `xpSplit`),
  `cloud-save.js` (KEYS), `firestore.rules`.
- A slab you grade now carries `own: true`; every `bare()` in the market removes it when the slab changes owner.

## Interface for the other branches
- `MosjesLedger.change(p, delta, reason, extra)`: as agreed. `false` and nothing changes below 0; throws on a missing or
  unknown reason. Reasons: `win auto spin gift godmode pack grading express sell buy friend-sell friend-buy deal trade
  undo` and `sink:<name>`. `sell` covers slabs and loose cards sold to the shop.
- `MosjesLedger.event(p, kind, extra)` (no coins), `.on(fn(p, ev))`, `.sum(p.ledger, days)`. A listener that throws is
  logged and ignored, so it can never block a coin move.
- Event kinds: `game, sell-slab, take-deal, take-trade, undo-buy, ruil-trade, open-pack, grade, daily-spin, got-cards,
  starter`. A kind is never also a reason.
- `MosjesLevel.of(p)` = the level, a number (what `slab-extras` and `profile-flex` already assume).
  `MosjesLevel.info(p)` = details. `.unlocked(p, key)`, `.news(p)`, `.markSeen(p)`.

## For the design chat (phase 1 screens)
| Screen needs | Where |
|---|---|
| Level, XP in this level, XP to the next, total | `info(p)` → `level`, `into`, `need`, `total` |
| Play style split and title | `info(p).split` (`duelist`, `trader`, `collector`, whole %, adds to 100; all 0 with no road XP) and `.title` (or `null`) |
| Badge look | `info(p).badge`: 0 below level 10, 1 from 10, 2 from 20, … |
| Level-up moment | `news(p)` → `{ from, to, packs }` or `null`; after showing it, `markSeen(p)` in a `changeMe` |
| What a level-up hands out | A free Obby Crew Booster at 5, 10, 15, … (already in `p.packs`). Unlocks per phase. Never coins |
| "+15 XP" pop | `p.xp.total` after minus before the action |
| Friends list / friend's profile | shared profile `level`, `xpSplit`; **missing** for friends who have not opened the new version |
| States | New player: level 1, 0 XP, no title. Old player: starts higher, `news` is set from level 1. An undone Daily Deal takes its 10 XP back, so XP can go down |

**Gains that can arrive together** (stack the pops): a win + the streak bonus (30 + 20); a pack (5) + one 20 per new card
(up to 5, so 105); a grading reveal 10 (+25 for a 10); a deal or trade 10 + new card 20; a spin 5 + new card 20.
A card bought on the Market pays its 20 about 2 minutes later (after the undo), on the next screen change.

## Choices (Gandalf, 8 Dec)
- A card you **buy** also counts as a first copy (once per card and version). The starter deck does not.
- Old players **get** the free boosters for the levels they start on.
- Win streak bonus on **every 3rd** win in a row (3, 6, 9).

## Choices I made myself (change in `sinks-config.js` or say so)
- A draw gives the same XP as a loss. The streak is counted past the 20-games cap, without XP.
- Only the daily free pack gives 2 XP; every other booster 5, also won ones.
- Coin sink XP counts for the level but for no road.
- Old players: half of wins, losses, auto fights, packs opened, and slabs without a price stamp. Trader starts at 0
  (sales were never written down).
- A Traded Slab (`s.ruil`) is its own version of a card for first-copy XP.
- Godmode top-ups are not in the totals. Friend sales are their own reasons, so they can be told apart from real
  income.
- The online `coinLedger` rows of the market are unchanged.

## At merge
- `sinks-config.js`: keep every section, one `<script>` tag (before `ledger.js`).
- `KEYS` and `validPlayer`: keep `ledger`, `xp` and the others' fields.
- Keep `delete c.own` in the three `bare()` / `plain()` helpers (`local-service.js`, `undo-local.js`, `fire-act.js`).
- `benchProfiles` is close to Firestore's 1000-checks limit: re-test the fullest profile after adding the Vitrine and
  slab extras.

## Tested, and not
Passed:
- New: `ledger.test.ts` (9), `level.test.ts` (19), `ledger-level.spec.js` (1, local app in a headless browser).
- On the ledger branch: `market, market-loops, loose, booster-loop, resale-wait, game-rewards, autobattle, dubbel-zien,
  protector, daily-wheel` (their only change: the two new files in their load list). After the level work again:
  `daily-wheel, game-rewards, packs-opened`.
- Rules: 22 allow/refuse checks against a local emulator, including the fullest shared profile.

**Not run:**
- The full unit suite and all other Playwright specs. A spec that compares a whole save, its `stats`, `packs` or the
  shared profile exactly may need an update.
- The `.cloud.mjs` and cloud Playwright tests, including the new `ledger-rules.cloud.mjs` and the new profile case
  (`@firebase/rules-unit-testing` is not installed in the main checkout).
- No live or phone check; the dev panel was not looked at by eye.
