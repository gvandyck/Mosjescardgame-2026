# Handover: build the sets plan into Bench v2 (9 Dec 2026)

**For Claude Code.** Gandalf approved every card in `docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md` (read it first, all of it:
the "Design rule" section explains why set cards are friend-only). Build them into the Bench v2 game. Do not go live:
Gandalf wants the art in first, and he says when.

## Branches
- Base: `card/numbers-per-set` (pushed). It already has: card numbers per set (`docs/proto-bench-v2/CARD-NUMBERS.md`),
  Boxing Gloves, De Box, Eendjes Voeren, friend tags (Tuk = Michelle, DJ 80/20 = Gandoe, Martin = West), the Market grouping by friend.
- Build on a new branch from it: `card/sets-9-dec`. Merge back into `card/numbers-per-set` only with all tests green.
- Never merge into `bench-live` (that deploys live) and never into `main`. Gandalf decides when it goes live.
- Merge `origin/bench-live` into your branch before you push (other chats push there).

## What to build
1. **7 new Mosjes** (section "Approved new Mosjes"). Each gets a `friend` tag. Art already exists:
   `assets/mosje-art/alyssa-fissa.jpg`, `azn-cless-the-wildcard.jpg`, `Cless Teacher.jpg`, `Coert Kasteluck.jpeg`,
   `Martin senor West.jpeg`, `FPS West.png`, `Jisca The Maestro.png`. Check how they look on the card (artPos).
2. **49 cards** in batches 1–5, plus Tezloezoe (art: `assets/place-art/Place Tesla.jpeg`) and Lucky Cóin
   (art: `assets/snelle-art/Lucky Coin.jpeg` or where it is). Use the effect texts exactly as approved.
   Cards without art: build them with no `art` field ("no art yet"); Gandalf is making the art now in Midjourney
   (prompts: `ART-PROMPTS-9-dec-2026.md`). Art files will land in `assets/piecie-art/` and `assets/place-art/`
   named after the card.
3. **Moves:** De Belt into the Destroyer set; Het Podium into the Jisca set; ViannaPoes into the AZN Cless set;
   Silverstone and Perron are loose Places; Bagga of Greed is archived (do not build).
4. **Numbers:** after building, renumber with `prototypes/bench-v2/tools/renumber-sets.py` (edit its `SETS` to the
   plan: #001 The Protector, then the Mosje sets in plan order, the new Mosje sets after Youri in this order:
   Alyssa Fissa Fissa!, AZN Cless, Cless The Teacher, Coert KasteLuck, Martin Señor West, FPS West, Jisca;
   then loose cards: Energy, Piecies, Substances, Snelle, Places). Keep `tests/proto-bench-v2/card-numbers-per-set.test.ts`
   the same as `SETS`. Then `node tools/make-deck-js.cjs`. Regenerate `CARD-NUMBERS.md` (old → new table).

## Where things live (Bench v2: `prototypes/bench-v2/`)
- Card data: `data/deck.json` → run `node tools/make-deck-js.cjs` (never edit `js/deck.js` by hand).
- Pack rarity (price group): `data/packs.json` → `node tools/make-packs-js.cjs`. Rule of thumb: cost 0 Common, cost 1 Uncommon.
- Card values: `node tools/make-card-values.cjs` after adding cards.
- Friends: `E.friend` / `E.isFriend` in `js/engine/core.js` (uses the `friend` tag, else the name).
- Damage: `js/engine/damage.js` (tool boosts, `PETS`, `FRIEND_PLACE` for Places like De Box, `TYPE_PLACE`).
- Tools and attach rules: `js/engine/legal.js` (`onlyType`), `js/engine/piecies-2.js` (tool list).
- Special Energy: `js/engine/costs.js`. Snelle: `js/engine/react.js`, `js/abilities`-style files under `js/engine/`.
- Info sheet facts: `js/ui/sheets.js`. Bot: `js/bot.js` (Places), `js/bot-piecies.js` (`TOOLS`), `js/bot-answers.js` (`JENSEN` list).
- Follow the nearest existing card of the same kind (e.g. Boxing Gloves / Yoke & Pedals for friend tools,
  De Box for friend Places, Fles Fireman / Coert's Bong for friend Special Energy, Jensen! for counters).

## Tests (CLAUDE.md rules)
- Every new card: a data test and an effect test in `tests/proto-bench-v2/engine-cards.test.ts` (or a new file per batch).
- Friend-only: test that a card does nothing (or can't be played/attached) without that friend, and works for every
  Mosje of that friend (e.g. Tuk for a Michelle card, DJ 80/20 for a Gandoe card, Martin and FPS West for a West card).
- Frenssen! / Blensen! / Jensen! chain, Dubbele Temmings (max 1 per deck), Those Eyelashes Tho... (cancels a Snelle).
- Run: `node --check` (CLAUDE.md list + changed bench js files), `npm test`, and the bench Playwright specs
  (`npx playwright test -c tests/proto-bench-v2/playwright.config.cjs`). Cloud specs need the emulator; skip if not available.
- Fix tests that pin card numbers (`engine-cards.test.ts`, `card-index.spec.js`, `slab-picker.spec.js`, dashboard counts).

## When unsure
Ask Gandalf (AskUserQuestion). Don't invent effects: the plan's texts are approved. Open questions already known:
Turblow is a substance card (`substance: true`, like Coert's Bong; it is Aad's homemade bong); whether the older set cards (Keyboard, Mouse, Hawaiishirt, Koksmes …)
become friend-only (not now).

## Built (9 Dec 2026, branch `card/sets-9-dec`, not live)
7 Mosjes + 51 cards (150 cards in all). Data: `deck.json` (`onlyFriend` = "Attach (only) to a ...", `playWith` = "Play only with ...
in play"). Engine: `js/engine/sets.js`, `sets-snelle.js`, `sets-piecies.js`, `sets-abilities.js`, `sets-attacks.js`. Tests:
`tests/proto-bench-v2/sets-*.test.ts`. Numbers: `CARD-NUMBERS.md`. New trophy `set-jisca` (also in `firestore.rules`: deploy the
rules with this). Readings picked where the text left room (simplest one that fits the approved text; Gandalf can change any):
- Tools count per copy (like Koksmes); a Special Energy counts once (Shadowboxen like Coert's Bong).
- Thuiszorg, Bijna Welloe: the Active that took the attack damage, and only if that attack did not Knock it Out.
- Draaitafels, Lucky Cóin: only dice of an attack by your Active; you pick the die (the DJ 80/20 screen). Lucky Cóin is played on
  your own turn, like Dubbele Temmings.
- Turblow: the tool must fit (max 2, 1 Pet). Pre-order Market counts tools played, Turblow and Sleuteltje Bijmaken (not De Belt).
- Terras Aad: the cost goes by who gets the tool. Rugbybal: you pick the Benched Mosje when you attack.
- Buttons (once per turn): Dancepad, Tezloezoe, Punto Banco, Homeschool, Cless's and Coert's abilities. Pressing one uses it,
  even if you then pick nothing. Tezloezoe's Energy is not your Energy of the turn.
- Jeffrey's Plates: no attack the turn it goes on. Autoclicker: "did not attack" = declared no attack that turn.
- Youri's Beta: any move up (after a Knock Out, retreat, Bodyguard, Muurtje Over). Youri's Woonkamer: the same "moved up" as
  World Record Run. Perron: before the turn's draw.
- Toploader: blocks damage that an opponent's Piecie puts on him (Kleine Taks, Straffoe, Dikke Taks ...); Harde Didde ("is done")
  does not put damage and still works.
- Kanji Flashcards answers the same moment as Jensen!: one Snelle per moment, so not both on one Piecie.
- Those Eyelashes Tho..., Frenssen!, Blensen!: the only chain. The answer resolves first and cancels the Snelle right below it.
  Blensen! is in practice always free (it can only answer a Frenssen!, which answers a Jensen!).
- Dubbele Temmings: asked after the opponent had their chance to Jensen!; the second time checks again (still legal, same
  target), else nothing. Gevalletje Klakkeloos: the cards they really drew during that Piecie.
- Dubbeltje: 3–6 counts as a hit for rerolls. Straffoe: not playable under Afblijven!. Minimap: needs 2+ cards in the deck.
- FPS West: "a Coert in play" = one of your own. Jisca: a plain die (no rerolls); also after a cancelled Piecie (you played it);
  Crescendo counts every Piecie you played this turn. ¡Olé!: ends when that Mosje leaves the Active spot (like Lichten Uit).
- God Pack shows cards, it is not a dice roll (no rerolls, no Dubbele Dosis).
- Names: "Silverstone" (the plan's "(DDR arcade)" read as a note); Coert, KasteLuck's ability text starts "Lucky Pull.".
- Price groups: Mosjes Rare, Places and Special Energy Uncommon, Piecies/Snelle by cost (0 Common, 1 Uncommon, 2 Rare).
