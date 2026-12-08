# Coin sinks and player level (plan, 8 Dec 2026)

Status: DRAFT plan, not FINAL. Gandalf, 8 Dec: "I like literally ALL of your ideas … write a plan for phased introduction".
Designs come first: see `DESIGN-TODO.md`. A phase's screens are built only when its designs are signed off.
Logic without screens (rules, save fields, tests) may be built before that.
Claude Code prompt: `PROMPT.md`. Project copy: "Obby Card Game 2.0 - Coin Sinks Plan (8 Dec)".

## 1. Why
Players who win a lot pile up coins. With the market, Top Tier cards (about 1,000,000 coins) and the traders, the
rich need things to spend coins on. Otherwise coins lose meaning and prices only go up.

A good sink:
- **takes coins out of the game** (no player gets them), or **takes slabs out of the game** (supply goes down);
- gives **prestige, not power**: nothing you buy here makes a deck stronger;
- can be bought **again and again**, or is so expensive that it takes a long time to get;
- is **visible to friends** (shared profile, battle, slab), because a flex nobody sees is weak.

## 2. Rules for every phase
1. **Coins only.** No real money, ever.
2. **No pay-to-win.** No new effects or stronger cards. Exclusive prints have the same effect as the normal card.
3. **No coin printers.** Nothing bought here sells back for more than it cost. Each phase adds a test: buy, then
   sell or trade it straight back, never earns (like `market-loops.test.ts`).
4. **Every number in one config file:** `prototypes/bench-v2/js/app/sinks-config.js` (one section per phase).
5. **Firestore rules first.** New save fields and shared-profile fields go into `firestore.rules` with bounds. Deploy
   the rules before the code (see `docs/slab-market/LOOPHOLES.md`).
6. **Reuse:** the existing modal pattern, glass controls, `renderCard`, the Slab component, the shop, Profile,
   `MomentFx` for moments, Animations Off/Fast respected.
7. **Digital only.** Nothing here goes on a physical card (like Dubbel zien).
8. **Terms:** core UI words in English, names and flavour in Dutch.
9. **One branch per phase** from `bench-live`. A push to `bench-live` deploys the live site, so merge only after
   Gandalf says OK.

## 3. Phases

| # | Phase | Kind of sink | Needs designs first? |
|---|---|---|---|
| 0 | Coin ledger and event log | Measuring, not a sink | No: start today |
| 1 | Player level (XP) | Progress for every play style; unlocks for later phases | Small (XP bar, badge, level-up) |
| 2 | Slab Studio | Coins, repeatable | Yes |
| 3 | Trofeeënkast and Vitrine | Coins, big one-off steps | Yes |
| 4 | Weekend Trader | Slabs (and supply) | Yes, plus art |
| 5 | Gesigneerd | Coins, very big, limited | Yes (the Obby signature) |
| 6 | Sleeves and Playmats | Coins, one-off, weekly stock | Yes, plus art |
| 7 | Gouden Pack | Coins (but adds foils) | Yes; only if phase 0 says so |
| 8 | Profile pictures | Coins, very big, one-off + limited drops | Yes, plus art |

Order: measure first, then the level (it uses the same events, and later phases unlock by level), then cheap and
repeatable sinks, then the big ones that need art or real-world input. Phase 8 (profile pictures) stands on its own:
it can be built any time after phase 1, as soon as its art is ready.

### Buy or rent (for all phases)
Gandalf, 8 Dec (by voice): a one-time buy is a big sink but only once; someone who keeps earning just earns it back.
So the top items are **rented**: "top players can still use it but they have to come back to the game to earn more
money to keep using it." Losing a rented item is fine: "it's just like a car", some people rent, some don't.
**The mix:**
- **Normal items: buy once, keep forever** (most profile pictures, case colours, trophies, sleeves, the first
  Vitrine slots).
- **Top flex items: rent per week.** First list: the top tier profile pictures (animated or foil frame), Vitrine
  slots 10 to 12, the chase Confetti sleeve, the top playmats. Rent is about 10% of what the item would cost to buy,
  per week (first guess; tune with the phase 0 numbers).
- **How rent works:**
  - Paid up front for 7 days. **Auto-renew** is on by default: on the due day the rent comes off your coins by itself.
  - Not enough coins on the due day: the item is **gone** (back in the shop). Rent it again any time at the normal
    price. Nothing is refunded.
  - Works when you are offline: the game settles missed due days the next time you open it (like the Market catch-up).
  - Shown: "Rent due in 3 days", a warning a day before when your coins are too low, and a message when an item is gone.
  - The ledger (phase 0) logs every rent payment as `sink:rent`.
- Rentals are part of the phase that has the item (phases 3, 6 and 8); build the rent logic once and reuse it.

### Phase 0: Coin ledger (no designs)
Goal: know if the sinks work.
- Every coin change gets a **reason**: win, auto battle, daily spin, sell, buy, pack, grading, express, deal, trade,
  and later `sink:<phase>`.
- Daily totals in, out, and per reason, for the last 30 days, in the save (`p.ledger`).
- The dev panel (`?dev` / godmode) shows coins in and out per day for you.
- An admin view (Gandalf only) with the 7-day totals of every player. Claude Code proposes where this is stored so
  that friends can't read it (not in `benchProfiles`).
- Done when: every place that changes coins passes a reason (a test fails if one does not), and Gandalf can see the
  numbers.
- Build the reasons as **one event log** (`event: { kind, coins, at, … }`), so phase 1 can give XP from the same events
  without touching every screen again.

### Phase 1: Player level (XP)
Gandalf, 8 Dec: "battling (winning) gains xp, pulling packs gives mini xp, selling slabs gain xp etc. This way either a
'deck player' and a 'pure trader / collector' can both gain xp by their playstyle."

**One level, three roads.** Every player has one level. XP comes from three play styles, and each should level at
about the same speed for an hour of normal play (tune in the config after the ledger numbers):

| Road | Event | XP (first guess) | Guard against farming |
|---|---|---|---|
| Duelist | Win Vs bot | 30 | Loss 10. First 20 games a day |
| Duelist | Auto battle win / loss | 15 / 5 | Only the 10 paid fights a day, like coins |
| Duelist | Win streak (3 in a row) | +20 | Vs bot only |
| Trader | Sell a slab | 1 XP per 100 coins of its Sell price, max 60 | Only a slab you graded yourself, or held 24 h or more (so buy-sell loops give nothing) |
| Trader | Take a Daily Deal or Trade offer | 10 | Once each |
| Trader | Weekend Trader trade (phase 4) | 100 | Once per request |
| Collector | Open a booster / free pack | 5 / 2 | None needed: packs cost coins |
| Collector | Grade a slab | 10, +25 for a 10 | None needed: grading costs coins |
| Collector | First copy of a card (any version) | 20 | Once per card and version |
| Collector | Daily spin | 5 | Once a day |
| Everyone | Coin sinks (phases 2 to 7) | 1 XP per 200 coins spent | No refunds of XP |

- **No XP** for hot-seat games (you can play yourself), friend-to-friend sales, or anything taken back with the undo
  of an accidental buy.
- **Curve:** XP to the next level = `100 × level ^ 1.5` (100 XP from level 1 to 2, about 3,200 from 10 to 11,
  about 35,000 from 50 to 51). No max level. Numbers in `sinks-config.js`.
- **Play style split:** the Profile shows how your XP was earned (for example "Duelist 60% · Trader 25% · Collector
  15%") and gives a title by your biggest road: De Taksert, De Handelaar, De Verzamelaar (names to pick).
- **Level-up rewards: no coins** (that would undo the sinks) and nothing that makes a deck stronger. Instead:
  - every 5 levels a free Obby Crew Booster;
  - **unlocks** for later phases, for example: Slab Studio case colours at level 5, engraving at level 15, the
    Vitrine's 6th slot at 20, signing at 25, playmats at 30 (final numbers per phase);
  - a level badge with a new look every 10 levels.
- **Shown:** an XP bar under your name on Play, the level badge on Profile, the friends list and a friend's profile
  (shared profile gets `level` and `xpSplit`, bounded in `firestore.rules`), "+15 XP" next to the coin pop-ups, and a
  level-up moment.
- **Old players:** XP starts at 0 for everyone, or is counted once from stats the game already keeps (wins, packs
  opened, slabs). Default: counted once from those stats, at half value.
- Tests: every XP source; the daily caps; a buy-then-sell loop gives no XP; the curve; the 5-level pack.

### Phase 2: Slab Studio
Pay to customise a slab. Paid **per slab**, so it never runs out.
- **Case colour:** Current (default, free), Frost White, Midnight Black, Obby Red, as tinted plastic. 500 coins per slab.
  (Gandalf, 8 Dec. Later that day: a Wavey 10 can get a case too, and every case change has a 5% chance the card
  loses half a grade: see `handoff/design-slab-studio.md`.)
- **No label foil** (Gandalf, 8 Dec): the label is the official grade and is never altered.
- **No engraving** (Gandalf, 8 Dec): a name goes on a slab only as the paid autograph at the weekend trader.
- Changing back or to another colour costs the price again.
- Customisation does not change the slab's price.
- Shown everywhere the slab is drawn: Slab Vault, slab page, Market, Profile showcase, a friend's profile.

### Phase 3: Trofeeënkast and Vitrine
On the shared Profile (friends can already open it).
- **Trophies** come from things you did, from numbers the game already keeps. Example list (Claude Code checks
  which stats exist):
  - Packs opened: 100 / 1,000 / 10,000
  - Wins (Vs bot + Auto battle): 50 / 500 / 5,000
  - Slabs graded: 25 / 250 / 2,500
  - Collection: every card / every card as a Holo / every card as a Confetti
  - A grade 10 of every Mosje of one friend (one trophy per friend)
  - Owns a Top Tier card
  - Market tycoon: coins earned from sales: 100,000 / 1,000,000 / 10,000,000
- A trophy has three tiers: **Brons, Zilver, Goud.** Reaching a tier unlocks it. To **put it in your cabinet** you pay:
  Brons 1,000 · Zilver 10,000 · Goud 100,000. Unlocked but not paid shows as an empty outline on your own profile only.
- **De Gouden Mos:** a trophy that only costs coins, 1,000,000. Numbered in order of purchase ("No. 3"), like the
  toppers. Pure flex.
- **Vitrine:** the Profile showcase (now 3 slabs) becomes a display case. Extra slots cost coins:
  3 → 6 for 25,000, 6 → 9 for 100,000 (bought). 9 → 12 is **rented**: 40,000 a week.
- Shared profile summary gets `trophies` (ids + tier) and up to 12 showcase slabs. Firestore rules bound both.

### Phase 4: Weekend Trader
**Newer rules (Gandalf, 8 Dec):** see `handoff/code-slab-extras.md` on `feature/slab-extras`; they replace parts of this phase.

A special trader who takes **slabs**, not coins, and gives **Traded Slabs** you can't get anywhere else.
- **Visits** once a week: Friday 18:00 to Sunday 23:59 (Amsterdam). The Lobby and the Market announce it.
- Each visit has **3 requests** (the same for every player; each player can do each request once per visit). Examples:
  - "3 Coert slabs, grade 9 or better"
  - "2 Holo slabs of Physical cards"
  - "1 Confetti slab, grade 10" (the big one)

  A request also has a minimum total Sell value, so cheap slabs alone can't fill it.
- You hand in the slabs. **They are destroyed** (they leave the game, so supply and prices of those cards change).
  You get no coins.
- **Reward: a Traded Slab**. The card's effect is the same as the normal card. It has alternate art,
  or, until the art exists, the normal art with the **Weekend Trader stamp**. Its grade is the lowest grade you handed
  in. It has its own Traded Slab label.
- **Catalogue:** 3 to 5 Traded Slabs at a time. Each print is available for a few weeks, then retired, so old
  Traded Slabs become rare.
- **Not for sale:** a Traded Slab can't be sold to the shop or traders and can't be listed (default; see open choices).
  So it can never print coins.
- Counts as its own version in the Collection (like a finish).
- Anti-cheat: the rules check that handed-in slabs existed in your save and match the request.

### Phase 5: Gesigneerd
**Newer rule (Gandalf, 8 Dec):** your own name, at the Weekend Trader only: silver 100.000, gold 150.000
(`handoff/design-autograph.md`).
Have a slab signed.

**For now: one Obby signature** (Gandalf, 8 Dec: "We will make a Obby signature that gets placed on it for now").
Friends' own signatures come later.
- **The Obby signature:** one autograph-style mark, designed by Gandalf (see `DESIGN-TODO.md`). A transparent PNG in
  `prototypes/bench-v2/img/signatures/obby.png`.
- **Which cards:** any card can be signed with the Obby signature (it is not one friend's, so no friend check).
- **Price:** the higher of 5,000 coins or 25% of the slab's Sell price.
- **Limit:** Obby signs at most 5 slabs a week, for all players together (a shared counter in Firestore). The slab
  page shows "Obby signs 2 more this week".
- The signature is drawn on the card art, at a slightly different angle and place on every slab, so each autograph
  is one of a kind. The label gets a line "SIGNED · OBBY".
- A signature can't be removed. It does not raise the Sell price (pure prestige, so it stays a sink).
- Build it so a signature is **data** (`signedBy: 'obby'`), so friends' signatures can be added later without
  rework.

**Later: friends' signatures.** Each friend signs only their own Mosje cards, at most 3 a week each, with a line like
"SIGNED · COERT". Maybe: a friend with an account gets a message and can approve it.
**Obby-signed slabs stay as they are when this comes.** They become the first run, which makes them collectible.

### Phase 6: Sleeves and Playmats
Look good in battle, in front of your friends.
- **Sleeves:** the back of your deck and your hand in battle. 3,000 to 15,000 coins. One chase sleeve (Confetti
  look), **rented** at 25,000 a week.
- **Playmats:** the board background on your side, made from Places art (Gym, Arcade, Bank Chilling, Woonkamer,
  Het Podium, Ronnie's Kitchen …). 10,000 to 50,000 coins; the top playmats are **rented** (about 10% a week). The board must stay readable (dimmed art, glass on top),
  in the dark and the light look.
- Bought once, owned forever. To keep it a sink: the shop shows **one featured item a week** ("Uitgelicht") that you
  can only buy that week.
- Shown in Vs bot, hot-seat, watch, and Auto battle. Your Auto battle deck (`benchDecks`) carries your sleeve and
  playmat, so the friend you fight sees them.

### Phase 7: Gouden Pack (only if needed)
Build this only if the phase 0 ledger shows coins still pile up after phases 1 to 6. Gandalf decides.
- 3 cards, all shiny: Holo or better on every card, Confetti 10%, Wavey 1%. 5,000 coins. Max 1 per player per day.
- foilOnly cards and Top Tier odds stay the same as in a normal booster.
- Risk: more foils in the game, so foil prices drop. Watch the supply factor after launch.

### Phase 8: Profile pictures
Gandalf, 8 Dec (by voice): Coert talked about connecting Discord so he has his own profile picture. "Maybe we should add
a selection of profile pictures which can be purchased for like an insane amount of coins … so he stands out when
you're battling him or checking the leaderboard." An addition, not a swap for anything planned.
- **A shop of profile pictures** made for the game (Neon Vintage Anime style): Mosje portraits, the pets, Places,
  Obby marks. No real brand names.
- **Prices: very high.** First guess: 50,000 · 250,000 coins to buy. The **top tier is rented**: about 100,000 a
  week, with an animated or foil frame (Holo, Confetti, Wavey look).
- **Limited drops:** now and then one numbered picture, sold only that week ("No. 3 of 10"), like the toppers.
- **Free default:** everyone keeps a plain picture (initial or Obby mark), so the paid ones stand out.
- **Shown where people meet:** your name in battle (VS splash, the player bar), Auto battle opponents, the friends
  list, a friend's profile, Market sales history. A leaderboard does not exist in Bench v2 yet; if one comes, it
  shows there too.
- Shared profile and `benchDecks` carry the picture id (bounded in `firestore.rules`). Only ids from the game's own
  list are allowed: no uploads.
- Bought ones are yours forever; you can switch between the ones you own or rent for free.
- **Decided (Gandalf, 8 Dec): only a few pictures to pick and buy, to keep it fun.** No own photos, no Discord
  pictures, no uploads.

## 4. Dropped, and why
- **Exclusive cards with new effects from a trader:** pay-to-win, and the rich get richer since coins come from
  winning. Replaced by Traded Slabs (same effect, new look).
- **Crack and regrade:** a grade is now 10 minus the flaws on the card, so a regrade gives the same grade. A random
  re-roll would undo the condition system.

## 5. Open choices (defaults in brackets)
1. Can a Traded Slab be traded to friends? (No, not at all)
2. Who is the Weekend Trader: a friend, a pet, or a new mystery character? (A new mystery character)
3. Later, when friends sign: can a friend sign other cards than their Mosjes, like their personal Piecies and Places?
   (Mosjes only)
4. Prices: all are first guesses. Tune them after phase 0 numbers.
5. Gouden Pack name: Gandalf disliked gold as a finish. Keep the name with a black and silver pack? (Yes, decide in
   design)
6. Starting XP for old players: counted once from their stats at half value? (Yes)
7. Play style titles: De Taksert / De Handelaar / De Verzamelaar? (Placeholder names)
