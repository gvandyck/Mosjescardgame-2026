# Dashboard

**Desktop (1100px and up): FINAL, 22 Dec 2026.** Build spec: `HANDOFF-08-home-and-spin.md`. The phone keeps the 29 Nov layout below until its own design is done.

- **Grid:** max 1376px wide, 32px page padding, 20px gaps. Left column fluid, right column 400px. Top row: hero + showcase. Bottom row, 232px high: Daily challenge + Daily spin under the hero, Account worth under the showcase.
- **Hero:** your level ring, name and record top left; `THE / OBBY / HOUSE` (`home-hero`, RGB glitch); Play, Vs bot and Auto battle bottom left; the deck name with a rename pencil bottom right. Art: Gandoe The Destroyer, stretched to the left with his own blurred colours.
- **Your showcase:** the featured slab at 330px on a background made from its own art; under it a glass bar "1 back from grading" + See grade, only when something is back.
- **Daily challenge:** 5 packs in gold, three steps, five Eclipse packs running off the card.
- **Daily spin:** the jackpot in gold, the big wheel cut off on the right, the timer, or a gold Spin button when a spin is ready.
- **Account worth:** the number, the change, and the chart edge to edge. Hover or tap a day: the big number changes to that day. No tooltip.

## 29 Nov version (still the phone)

Screen 2 of the Bench v2 screens (29 Nov 2026): the home screen after Login. Code: `prototypes/bench-v2/css/screens/dashboard.css` and `js/app/dashboard.js`. Design: canvas board `Lobby`, theme E · Midnight Glass (desktop 1280×800); the phone layout is made from it.

- **Numbers only from the save** (`MosjesSave.me()`): coins, cards collected out of the 25 in `deck.json`, slabs, packs to open, wins and games. Nothing invented: a new player sees zeros and "No … yet" lines.
- **Top bar** (`.dash-top`, the Login `.topbar`): logo (desktop only), the **nav** (`.dnav`: Play, Decks, Collection, Shop, Vault), the **coin pill** (`.coins`: `r-chip`, `ui-line` border, coin icon in `ui-coin`, Dutch thousands dot "1.250"), your avatar with name, ghost "Switch player".
- **Nav** (`.dnav-i`): the current page (`.here`) gets `ui-panel-strong` fill and, on the phone, a short mint bar under the word. Something that isn't built yet is greyed (`ui-faint`) with a tiny uppercase "soon" and is not a link (Decks). On the phone the nav is a **row of buttons along the bottom** (Gandalf, 29 Nov): fixed, `ui-header` glass, 56px tall. The phone top bar has no blur, so the fixed nav isn't trapped inside it.
- **Battle hero** (`.hero-battle`): a `card-black` panel with the art on the right (Gandoe The Destroyer for now, Gandalf's pick), fading to black on the left (no blur over the art). Eyebrow "Battle", "Hi, <name>", big Sora 800 line "Klaar voor de strijd?", your deck and your record. Buttons: **Play** (`.btn.primary.big`, opens the game's start screen to pick a mode), **Vs bot** (starts Player vs Bot at once) and **Change deck** (disabled, "soon") as outline buttons (`.hero-ghost`, white 40% border).
- **Tiles** (`.dtile`): glass rows with a small card picture: Decks (not a link yet), Collection "3 / 25 cards", Slab Vault "2 slabs". One column on the phone, three in a row on desktop.
- **Shop panel** (`.dshop`): "Boosters, and a free pack every week, are in the shop." and "Go to the shop" in `ui-accent-2` (Obby red = shop since 30 Nov, white text; no prices here); **packs to open** (`.dpacks`): a dashed mint box with an Open button, or a dashed `ui-line` box "No packs to open yet".
- **Daily goals** (`.dgoals`): "Coming soon" chip, one line on what they will be, and three grey placeholder bars (`.dgoal-ghost`). No jobs or coin amounts until Gandalf decides them.
- **Latest slab** (`.dslab`): the newest slab's card art with a light ring, "Latest slab: Kannetje Melk · Grade 10", links to the Vault.
- **Layout:** phone = one column (max 430px), bottom nav. Desktop (1100px and up) = the Lobby: full-width top bar with the nav in it, then a grid 1.45fr / 1fr: hero + tiles left, Shop + Daily goals right; fits 1920×1080 without scrolling.
