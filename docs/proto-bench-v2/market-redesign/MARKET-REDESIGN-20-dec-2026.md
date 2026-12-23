# Claude Code: Market board redesign (20–21 Dec 2026)

Gandalf picked direction **B · Kind tabs + chips**, with a bigger **Today** card for the highlights of the day and a **From players** row (option A · Rij). Goal: a shorter, calmer Market board, and much better filtering in **All cards**.

**Reference prototype** (click-through, real cards, sample prices): `docs/proto-bench-v2/market-redesign/prototype/index.html` (open it in a browser from that folder; it carries its own copies of the card renderer, CSS, fonts and art). Gandalf's live link: https://claude.ai/artifact/J8sBd6E82f3jKV2pJZrELq. Copy the layout and the behaviour. Do **not** copy its code, sample numbers or its own slab markup: build it with the game's own modules (`MarketService`, `MosjesSlabs.slab`, `MosjesCards.renderCard`, `MosjesMarketLook`, `MosjesConfirm`) and the game's CSS. The prototype folder is reference only: never load it from the game and never deploy it.

## The new board, top to bottom (`#market`)

1. **Header and tabs:** keep them as they are (‹ back · Market · coins; Board / Swap / Trade offers / Sales).
2. **Today card** (one glass panel with a soft Obby red glow, no border):
   - Header: "Today" + a pill "New deals in 6 h 11 min" (time to the next cycle). **No help text under or beside section titles anywhere on the board** (Gandalf, 21 Dec).
   - **Prime slab** on the left: the real slab (clear case + label), big; next to it: PRIME SLAB, card name, "The only one today", a countdown pill and the price (large, with coin). Logic stays as in `market-prime.js` (the most expensive slab for sale, not your own). No spot when nothing is for sale.
   - **Daily Deals** on the right: heading "DAILY DEALS" only. Three equal columns, each one: slab (centred), card name (one line, ellipsis), one line with price + today's change (▲/▼ %). Everything lines up across the three. On a phone the three swipe sideways (scroll-snap, the third peeks in).
   - **No Buy buttons on the Today card.** Tapping the Prime slab or a deal (the whole tile) opens the existing Look dialog (`MosjesMarketLook.open`) with the Buy action. The dialog shows "Daily Deal" or "Prime slab", the grade, and for a deal "market price · first come, first served".
   - Under them, two slim rows: **"<friend> is trending"** (×1.5, time left, button **Show** = filter All cards to that friend) and **"Riser of the day"** (biggest rise today, button **Look** = open that card's Market page). This replaces the separate trend banner and the hot banner on the board.
3. **From players** (21 Dec, option **A · Rij**): every slab a player puts up gets its own place on the board, right under Today.
   - Header "From players" only. One glass panel with a soft blue glow (Today is red), no border.
   - One row of slabs, like the deals: per item the seller's round face (their Mosje art) + name on top, the real slab, the card name (one line), then the price with coin, or a **Trade** tag for a slab offered for a swap. Equal columns on desktop; on a phone the row swipes sideways (scroll-snap).
   - **Your own listing comes first** and is highlighted: a soft mint fill behind it and "Your slab" instead of the seller name.
   - Order after yours: newest first. Leave out sold slabs. Nothing for sale: hide the section.
   - Tap = the Look dialog for that listing: Buy (someone else's sale), Offer a trade (a trade listing; use the Swap flow that exists), or **Take down** (your own). It shows who sells it, the grade/finish, when it was listed and, for a trade, what they want.
   - Data: the player listings `MarketService` already has (`getBoard` / `getCard` listings, `market-players.js`). If the game has no "for trade" listing yet, show sales only and tell Gandalf.
4. **All cards** (see below).
5. **While you were away**: keep it as it is, below All cards (Gandalf has not reviewed this placement; ask him if unsure). **Your listings** now live in From players (yours first), so drop the separate block if it only repeats them. Keep the Track strip.

## Remove from the board

- The **Loose cards** row (`MosjesMarketLoose.block` on the board). Every card is in All cards; loose copies show on its tile and are bought on the card's own Market page (keep the loose block there).
- The **On the shelf** row (the Market's own stock). Those slabs are found per card (card page) and through the "For sale as: Slab" filter.
- The old players' slabs row (`MosjesMarketPlayers.block`) in its current form: replaced by **From players** above.
- The separate trend banner and hot banner (now inside Today).

## Daily Deals: rules (decided 20 Dec)

- **No discount.** A deal is a cool slab at the normal Market price (what `buyFor` gives today, frozen for the day, can only go up: `dealFor`). No "−%" or crossed-out price.
- Point: a card you were looking for, and a buy you can hold and sell later when its price is higher.
- First come, first served; one player may buy all three. 3 per day, 00:00 Amsterdam. Rolling stays as in `offers.js` / `config.deals` (two from the normal/Holo table, one Confetti 9 or 9.5).
- Open, not in this change: the 7 Dec rule "the computer never sells top-version 10s" stays. Gandalf mentioned "a 10 Wavey Mosje" as the kind of card he'd like to see; ask him before changing the toppers rule.

## All cards: filters

Every card is listed (no "loose" list anywhere else). Prices on tiles are for one grade (default 10).

- **Kind tabs**, the style guide's segmented control (`.seg`), each with a count: All · Mosjes · Piecies · Snelle · Places · Energy. Counts ignore the subtype chips, so switching kind never shows 0 by accident.
- **Subtype chips** under the tabs, they change per kind, each with a count; first chip "All":
  - Mosjes: Physical / Digital / Creative.
  - Piecies: Substance / Tool / Food / Trick / Attack / Gear (not a tool). Picking **Tool** shows a second row: All tools / Gear / Pet / Food. A card with more subtypes (Malibu Cola: Tool · Food · Substance; Te Hard Gaan: Attack · Substance) counts under each.
  - Places: Boost attacks / Less damage / Other rules ("do +" = boost, "less damage" = guard). If the engine already knows the place kind (`E.FRIEND_PLACE`, `E.GUARD_PLACE`), use that instead of text matching.
  - Energy: Energy / Special Energy.
  - Snelle: Protect / Cancel / Draw & dice (best-effort; if this is shaky, leave Snelle without subtypes and tell Gandalf).
- **Friend faces**: a sideways row of round Mosje art faces with a count; tap to filter on that friend (tap again to clear). Only friends with cards in the current kind show. A set card belongs to its friend (`onlyFriend` / `playWith`; Tuk = Michelle, DJ 80/20 = Gandoe, Martin = West).
- **Search** field (name, epithet, effect text, subtype, card number) + **Sort** (Card number, Price high/low, Biggest rise/drop today, Name) + **Filters** button with a count of active filters.
- **Filters sheet** (bottom sheet on a phone, centred dialog on desktop; button "Show N cards" with the live count; Reset):
  - For sale as: Anything / Slab for sale / Loose for sale / Not for sale.
  - Works for: Any card / Any Mosje can use it / Set card (one friend).
  - Finish for sale: Any / Common / Holo / Confetti / Wavey / Fuzzy.
  - Slab grade for sale: Any / 9 and up / 9.5 and up / Only 10.
  - Price shown on tiles: Grade 10 / 9 / 8 / 6.
- **Active filters** as chips with ✕ + "Clear all".
- **Tile**: the card (full art, as today), name · epithet, "Kind · subtype · #003 · Gandoe only", "Slab 10 · price · ▲/▼ %", tags: ×1.5 (trending), "N slabs", "N loose · price", or "none for sale". Tap = the card's Market page (as today). Show 12 on a phone / 24 on desktop, then "Show more".

## Style (style guide + 7 Dec "no borders")

- Read `docs/design/FRONTEND-AESTHETICS.md` first. Only the game's tokens and components: `.btn` / `.btn.small` / `.btn.primary`, `.chip` / `.chip.on`, `.seg`, `.glass`, `--ui-*`, `--btn-*`, `--seg-*`, `--brand-red`. **No outlines/borders** on chips, fields, panels or tiles (`css/borderless.css`). Chosen chip = `--seg-on-bg` fill + a small mint ✓.
- Today: no boxes inside boxes. Slabs stand on the panel with a soft glow behind them (gold for Prime, faint white for deals). Use the real slab markup.
- Card width on tiles: pass a real length (e.g. `100cqw` in a `container-type:inline-size` wrapper). A percentage width makes the card text tiny (the card's font size is its width / 27.5).
- `prefers-reduced-motion`: no lift / slide animations.

## Steps

1. New branch `ui/market-redesign` from `bench-live` (merge `origin/bench-live` first; other chats push to it). No commits to `main` or `bench-live`.
2. Build it in `js/app/market.js` (+ a new `js/app/market-filters.js` for the tabs / chips / sheet if `market.js` gets too long; small files) and a new `css/market-board.css`. Remove the board's use of the loose / players / shelf blocks; keep those modules where other screens still use them.
3. Both market services (local and Firestore) must work; the board must still redraw by itself when a friend buys / sells (`live()`), but **not** while the filter sheet or a dialog is open, or while typing in search.
4. Update / add Playwright specs: kind tab counts, subtype chips per kind, Tool → second row, friend face filter, filter sheet count, Today tap → Look dialog → Buy, From players: your listing first + Take down, a friend's listing → Buy. Keep all tests green.
5. Check on a phone (390 px) and desktop (1280 px): Today fits without clutter, deals line up, nothing has an outline.
6. Commit on the branch and tell Gandalf it's ready. Don't deploy until he says so.

## Not in this change

- Gold slab case (Geborsteld Goud picked; what makes a slab gold is still open).
- Metamorphopsia finish and the other new finish ideas.
- Any change to prices, toppers or deal rolling.
