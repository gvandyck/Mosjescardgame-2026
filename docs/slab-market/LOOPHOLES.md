# Market loopholes (7 Dec 2026)

**Later on 7 Dec the market got one Sell price and one Buy price** (`docs/proto-bench-v2/ROLLBACK-one-price.md`). Buying low
and selling high now earns on purpose, so the "at most 90% of what you paid" cap, the poor traders and the cheap fallback
below are gone. The guard now: buying and selling straight back never earns (`market-loops.test.ts`), and Trade offers
never turn a slab into one that sells for more. The database rows further down still hold.

Gandalf: "i dont want players to cheat the market anymore ... close loopholes pls".
Tests: `tests/proto-bench-v2/market-loops.test.ts` (the greediest possible player, with the game's own buttons) and
`tests/proto-bench-v2/cloud/market-tamper.spec.js` (writes straight to the database, past the buttons).

## Closed: with the game's own buttons
| Loophole | Fix |
|---|---|
| Buy from the computer, sell back for more (Heat, Trending, supply, a collector who pays 1.2x) | A bought slab remembers its price; the computer pays at most 90% of it, also after a friend took it over (`js/market/resale.js`) |
| Push a price up, then sell to the computer (up to 10x) | The computer never pays Heat above normal |
| Trade offers made while a price was high | No Trending counted; fewer coins if your slab lost value; 85 to 100% (already live) |
| Cheap Daily Deals | Never below the live price (already live) |
| Booster, grade, sell: about 6,000 to 9,000 coins a day at the live 90% | Cheap fallback 10% (was 30% with traders, 90% without) |
| A new account named "Coert" or "Gandoe..." got their presents (7,000 / 10,000) | Presents only for accounts from before 6 Dec |
| Handing coins to another account with an absurd listing | A listing asks at most 3x the live price (limits it, does not stop it) |

## Closed: writing straight to the database (`firestore.rules`)
| Loophole | Fix |
|---|---|
| Put a made-up trader slab on the shelf, as often and as cheap as you like | One booster slab per trader per day, ordinary markup (the cheater could still pick which card that one is) |
| Fake a trader buying your listing | Traders buy no listings any more |
| Sweep slabs off the shelf, or take one for 1 coin | The buyer pays exactly the price; a rival only when its time is up |
| Wavey on the shelf, in a listing or a deal | Refused |

## Open: only a server can close these (Cloud Functions, Firebase's paid Blaze plan)
- **Your own save is yours to write**: coins, cards, slabs (and so the price stamp). The big one.
- The shared price world: Heat, Trending, trader wallets, the list of today's deals.
- Your own Trade offers and the "5 quick sells a day" counter.
- Topper numbers (no limit since 7 Dec) can be pushed up with made-up slabs; supply counts can be faked.
- The sales history can get made-up rows.
- A second account's free coins and packs can be handed over. Rules could allow only invited accounts in the Market.

## Swap: slabs for slabs between players (8 Dec, `js/market/swap-fire.js`)
Closed in `firestore.rules`: a slab leaves your save exactly as it was stored, arrives unchanged, and nobody can take
another player's slab, say yes for them, or get an offer back twice (`cloud/swap-live.spec.js`).
Open:
- A second account can swap good slabs to a main account for junk. There is no cap like the listings' 3x price.
- Your own save is still yours to write: someone who edits it by hand can also copy a slab they have up or offered.
- A swapped slab gives no XP, but it counts for the "what you own" trophies, as a bought one does.
- At most 6 slabs up per player is checked by the game only.

## Loose cards on the Market (7 Dec, `js/market/loose.js`)
A card sold loose goes on the Market at its value plus a fifth. Guards: buying and selling back loses; the price is never
below what grading such a copy pays on average (also for someone who only grades the good ones); a buy moves no price and
has no undo; a copy is bought only once; only a copy you really had can be put up (`tests/proto-bench-v2/loose.test.ts`,
`cloud/loose-rules.cloud.mjs`).
Open, needs a server: the shop's copies are readable with their scores by anyone signed in who digs in the database, and
a hand-made write could then take the best one instead of a random one.

## Not a market loop, still unlimited
A game against the bot pays 200 coins for a win, and a 3-0 win also gives a free booster, as often as you play
(Gandalf, 7 Dec: his new rewards, no new limit). Auto battle stops at 10 fights a day. The Daily challenge (3 wins: 5
boosters) is once a day.

## Left alone
Existing slabs have no price stamp (nobody's collection is changed).
