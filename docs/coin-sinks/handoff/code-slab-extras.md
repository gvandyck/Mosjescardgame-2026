# Handoff: Slab Studio, Weekend Trader, autographs (logic, 8 Dec 2026)

Branch `feature/slab-extras` (from `origin/bench-live`), local only. Coin sinks plan phases 2, 4 and 5. **No screens.**
Nothing calls the new actions yet, so players see no change until screens exist.

**Needs `feature/coin-ledger`** (`MosjesLedger.change` / `.event`) to run: studio, signing and the XP of a trade call it.
Level locks (Slab Studio only) use `MosjesLevel.of(p)`; without it everything is open.

## Gandalf's rules (8 Dec): these replace PLAN.md phases 4 and 5
- The trader is the **Weekend Trader**, in town Friday 18:00 to Sunday 23:59. Code names stay `ruil`.
- **One request a weekend.** "Holo slabs" means only Holo.
- **Nothing is destroyed.** He takes your slabs and puts them on the Market **a week later**.
- You get a **random card as a Wavey 10 with the ObbyHouse autograph** (The Protector can come up). Never for sale.
- **Signing only at the Weekend Trader:** 100.000 coins writes **your own name** on any slab you own. That slab can still
  be sold and the name stays. 5 a weekend for all players together. No level needed.
- A "No." means you were the first to grade that card a 10; it has nothing to do with autographs, and a slab can have both.
- **No engraving** (removed): your name goes on a slab as a paid autograph.
- From the design chat: **no label foil**; case colours Clear, Frost White, Midnight Black, Obby Red; a Wavey 10 can be recased
  too (Gandalf, 8 Dec, with a 5% damage risk that comes with the screen); the trader's slab is called a **Traded Slab**.

## Defaults I picked (change in `js/app/sinks-config.js` unless said)
- Slab Studio level lock from the plan's example: case colour 5.
- Going back to Clear costs the price again.
- One autograph per slab: a trader slab can't also get your name.
- The trader's prize has no "No." (nobody graded it), is worth 0 on the profile, is not counted in supply and can't be
  handed back to him.
- The prize can be any card, Basic Energy too.
- Slabs he holds still count in supply. Back on the Market they have no seller name and no rival trader watching them.
- The three request kinds and their minimum Sell values (1.000 / 1.000 / 5.000) are first guesses.
- Customising or signing a just-bought slab makes that buy final. A trade makes all open buys final.

## Data
| Field | Meaning |
|---|---|
| `slab.studio` | `{ case: 'frost'\|'midnight'\|'red' }`; absent = Clear |
| `slab.signedBy` | `'obby'` (ObbyHouse, from a trade) or `'player'` (paid) |
| `slab.sign` | `{ x: 0..1, y: 0..1, r: -1..1, at, name? }`: the screen picks the box and angle range; `name` only when paid |
| `slab.ruil` | `{ week, at }`: a Traded Slab (the trader's prize) |
| `slabVault.ruil` | `{ week, done: [slot] }` |
| local `world.held`, online `weekendHold/{trade}` | `{ from, slabs }`: what he took, until it goes to the Market |

## What the screens call
- Read any slab's extras through `MosjesSlabExtras.read(slab)`: `{ case, signedBy, sign, ruil }`, cleaned.
  Market and friend slabs are data from outside, so **escape a signed name**. `profile.js` passes a friend's
  slab straight to `MosjesSlabs.slab()`.
- `MosjesSlabs.slab()` draws none of this yet. `MosjesMarketUI.asSlab` and the shared profile already carry it.
- Studio: `MosjesStudio.plan(me, slabId, { case })` → `{ case, price }` or `{ error }` (live
  preview), `MosjesStudio.buy(slabId, order)`. Names, prices and options: `MosjesSinks.studio`.
- Signing (part of the trader's screen): `MarketService.signInfo(slabId)` → `{ open, left, perWeek, price, blocked }`;
  `MarketService.signSlab(slabId)` → `{ price, slab, left }` or `{ error }`.
- Trading: `MarketService.ruilVisit()` → `{ week, open, opensAt, closesAt, requests, done }` (`requests` is empty while he
  is away, so the weekend's ask is a surprise); a request is `{ label, count, minGrade, finishes, cards, minValue,
  prize }`. `MosjesRuil.fits(slab, request)` for the picker; `MarketService.ruilTrade(slot, slabIds)` →
  `{ slab, given }` or `{ error }`. The screen must warn that you lose these slabs (he sells them a week later), also
  signed or showcase ones.
- Collection ("its own version"): `MosjesRuil.owned(me)`.
- Traded Slab slab page: hide Sell and Put up for sale (they answer "A Traded Slab is not for sale.").

## Rules: deploy before the code
`prototypes/bench-v2/firestore.rules`, block `COIN SINKS: slab extras`, plus three small edits outside it:
`validStock` refuses a Traded Slab and the stock `create` allows slabs coming out of the trader's hold; the listings
`create` refuses a Traded Slab; `validShowSlab` allows the four slab fields (`validExtras`).
New collections: `signWeeks/{week}`, `ruilVisits/{week}`, `ruilTrades/{uid_week_slot}`, `weekendHold/{uid_week_slot}`.
The rules repeat these config numbers: signature 100000, 5 a weekend, Friday 18:00, hold 7 days, at most 5 slabs.

## Merge notes
- **`fix/slab-numbers`, must do:** its `MosjesToppers.numbered` numbers every grade 10, so a Traded Slab would take a "No.".
  Add `&& !s.ruil`.
- Same branch: `validShowSlab` conflicts. Keep both: `hasOnly([..., 'cert', 'no', 'scores', 'studio', 'signedBy',
  'sign', 'ruil'])`, `validCert(...)` and `validExtras(x)`. `ruil-local.js` and `ruil-fire.js` already use its
  `W.cert` / `F.mint` when present.
- **The shared profile is at Firestore's 1000-expression limit** with 3 slabs: `validExtras` had to be trimmed to pass.
  A Vitrine of 12 slabs will not fit in one checked write like this.
- `sinks-config.js`: each chat adds its own section; keep all.
- `time.js` has a new `weekNo(ms)` (Amsterdam week number).

## Only a server could close these (add to `docs/slab-market/LOOPHOLES.md`)
- Your own save is yours to write, so an autograph or Traded Slab can be faked by hand, past the weekly counter.
- The first game to look on Friday writes `ruilVisits`; a hand-made write could ask something easier.
- The minimum Sell value is only checked by the game.
- A faked Traded Slab without its `ruil` field is an ordinary slab to the rules.
- A hand-made trade can leave out the hold: those slabs then never come back to the Market.

## Tested
- `tests/proto-bench-v2/slab-sinks.test.ts` (22) with the market, loops and online unit tests: 84 pass.
- Emulator rules: `cloud/slab-sinks-rules.cloud.mjs` (12) with market, profile and undo rules: 72 pass.
- `node --check` on the changed scripts.

## Not tested
- The online client code (`sign-fire.js`, `ruil-fire.js`, the hold's live copy) has never run against Firestore: only the
  rules it writes to.
- Nothing in a real browser (no Playwright).
- The other unit tests, the other cloud tests and all Playwright specs.
- With the real ledger and level code (fakes only).
