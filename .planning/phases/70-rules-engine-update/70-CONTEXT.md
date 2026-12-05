# Phase 70: Rules Engine Update - Context

**Gathered:** 2026-11-15 (no question round: Gandalf said "do what you think is good, don't stop, keep working towards a first version". Every call below marked CC is Claude's call for him to review; they are also listed in `docs/obby-2.0/handover/rules.md` §15.)
**Status:** Ready for planning

<domain>
## Phase Boundary

The engine plays by `docs/obby-2.0/handover/rules.md`. Engine and its tests only: no card-specific effects (Phase 71), no new screens (Phase 72; only the minimum wiring so the existing board does not break), no bot strategy work beyond keeping bot games legal and able to end (Phase 73).
</domain>

<decisions>
## Implementation Decisions

### Winning and Personal Quests (rules §7)
- **D-01:** The only win is a Level 3 Mosje completing a Personal Quest. Remove the hold-Level-3 win (and its banner state). Losing stays as it is: no Mosje left outside the pile (CC: rules.md is silent, the existing rule stays).
- **D-02:** Attempting a Personal Quest is that Mosje's one action for the turn. Legal only if: the card is in its owner's hand; the Mosje is Level 3, upright, not fresh, has not acted; the Mosje's type equals the card's `mosjeType` (the designed-for Mosje is not a lock); the Mosje **started this turn at Level 3** (record per slot at start of turn); Needs is true; Pay can be paid.
- **D-03:** Order: check Needs → pay Pay → roll. Pay is never refunded. The roll is a Quest roll: every dice bonus, reroll and the 6-dice cap apply.
- **D-04:** Success: the game ends at once, that player wins; record which Personal Quest and Mosje won (for the game-over screen).
- **D-05:** Fail: Piecies named under Needs are discarded (CC: "named" = the ready Piecie(s) the Needs line counts; when several qualify the player chooses, the bot takes the first), Pay cards are already gone, Places and Mosjes stay; the Personal Quest goes back into the deck and the deck is reshuffled. MP or Energy paid under Pay stays paid.
- **D-06:** An opponent's effect can never discard, steal or reveal-and-discard a Personal Quest: skip it when choosing (if the hand holds nothing else, that part of the effect does nothing). The owner's own discards may hit it.
- **D-07:** Structured Needs / Pay for the 12 starter Personal Quests are added to `src/data/personalQuests.js` as data (kinds such as `placeInPlay`, `readyPiecie{tag,name,count}`, `mosjeMinMP`, `mosjeLostMPSinceLastTurnStart`, `mosjesOnField`, `handSizeOther`, `opponentHandMax`; pay kinds `mpLoss`, `energy`, `energyAny`, `discardReadyPiecie{tag}`, `discardFromHand{tag|type,count}`), checked by one generic checker; the text stays the display.

### Levels and getemt (rules §5)
- **D-08:** Level-up at 100 MP: level +1, MP resets to **10** (CC: flat 10 for every Mosje; "or its printed start MP" in rules.md is read as a note about start MP, not a second reset value). Level 3 MP stops at 100 (was 95).
- **D-09:** Getemt at Level 2–3: level −1, MP 10 (was 50). Level 1: unchanged (sideways, skips the owner's next turn, hit again → pile).
- **D-10:** A Mosje that just levelled up has no protection (remove the old R2 level-up shield). Fresh-Mosje protection stays.
- **D-11:** MP stays on the 5-grid. Power may now be any multiple of 5 (was 10).

### Attacks (rules §4)
- **D-12:** Type triangle: Physical beats Digital, Digital beats Creative, Creative beats Physical. +10 Power for that attack when the attacker's type beats the target's. Attacks only.
- **D-13:** Resilient: the attack does 5 less per Res ★ the target has at its current level. Order (CC): Power (printed + boosts + triangle) → card shields and reductions → Resilient → floor: if anything is left to resolve after card shields, the attack does at least 5; a card that prevents the whole attack still prevents it; Power 0 still means no attack. Card effects that take MP ignore Resilient.
- **D-14:** Expose one pure preview function (attacker, target → base, triangle bonus, Resilient reduction, final) for the UI and the bot.

### Quests (rules §6)
- **D-15:** 1 die per ★ of the rolled trait, minimum 1 (CC), **maximum 6** (was 4), for Quests and Personal Quests, after all bonuses.
- **D-16:** After one attempt, win or fail, the Quest goes back into its stack (shuffled) and a new one is turned up. Fail tokens are removed.

### Attachments (rules §8)
- **D-17:** A Piecie attaches when its data says so (`attach: true`, set for every starter card whose text has the keyword Attach; The Protector later). On activation the player picks one of their Mosjes; the card moves onto it and frees its slot.
- **D-18:** Max 2 per Mosje, 3 for Jeffrey, The Strongman. A further one replaces one the player chooses (bot: the oldest); the replaced card is discarded. When the Mosje leaves the field its attachments go to the pile. Attachments stay through level-ups and level-downs (CC).
- **D-19:** Attached gear counts as a ready gear Piecie everywhere a card or Personal Quest counts or pays ready gear; one helper answers "ready Piecies of tag X" for slots plus attachments.

### Card text machinery (rules §9)
- **D-20:** **Target:** a card or Mosje ability whose text uses Target is flagged in data (`targets: true`); resolving it opens the existing "targeted" reaction window for the targeted Mosje's owner. Attacks never do.
- **D-21:** **Durations** as one small shared mechanism: instant, this turn, until the end of your next turn, during your opponent's next turn, while attached, while the Place stays, and Upkeep (start of owner's turn: pay 1 Energy or discard). Existing timed boosts move onto it only where needed.
- **D-22:** **Costs:** a price before a semicolon is paid when the card is activated. An MP cost that would leave the paying Mosje at 0 or less cannot be paid: the card is not playable with that Mosje.
- **D-23:** **Keyword hooks** the Phase 71 effects can use: Needs (activation condition, shown as a reason when false), Entrance (on summon), Discarded (when discarded from your hand by any effect), Level Down, Combo (the 2nd Piecie you activate this turn; count activations per turn).

### Piles and deck (rules §10, §11)
- **D-24:** One pile per player: Welloe pile and discard pile become one list in the state. On deck-out (CC) the non-Mosje cards of the pile are shuffled into a new deck, Mosjes stay in the pile, and the cooldown turn stays as it is.
- **D-25:** Rules rules.md is silent on stay as they are (CC): empty field at turn start → cheapest Mosje from hand or deck placed free; the first player skips their first draw; the cooldown turn on deck-out.
- **D-26:** Decks are 40 cards with at least 1 Personal Quest; setup stays 1 free Mosje, 3 cards, 2 Energy.

### Keeping the game alive
- **D-27:** Bot, minimum only: attaches to its first legal Mosje, respects the new legality, and attempts a Personal Quest whenever one is legal, so bot games can end. Real bot play is Phase 73.
- **D-28:** UI, minimum only: the existing board must load and a turn must be playable; a Personal Quest in hand gets a working Play action (pick a legal Level 3 Mosje) through the existing action tray and SelectionModal so browser tests can win a game. The real face, attachment display and preview come in Phase 72.
- **D-29:** Tests for replaced rules (hold-Level-3 win, reset to 0, 50 MP on level-down, 95 cap, 4-dice cap, fail tokens, two piles, level-up shield) are rewritten to the new rule in the plan that changes it. `npm test` green at the end of every plan. Each rule gets an engine unit test; Playwright specs that break are fixed in the same plan or listed for Phase 72 / 73 with the reason.

### Claude's Discretion
State shape, file layout (one function per file, small files), plan split and order.
</decisions>

<canonical_refs>
## Canonical References

- `docs/obby-2.0/handover/rules.md` — the rules (§3–§10, §13, §15)
- `docs/obby-2.0/handover/README.md` §4 — engine work list
- `docs/obby-2.0/handover/cards.json` — Personal Quest texts; `src/data/personalQuests.js` — the data built in 69-02
- `.planning/REQUIREMENTS.md` NRULE-01..13
- `.planning/phases/69-starter-card-data-and-decks/69-0*-SUMMARY.md`
- `CLAUDE.md` — verification sequence, Ronald Kip stacking test (`tests/engine/ronald-kip-stacking.test.ts`)
</canonical_refs>

<code_context>
## Existing Code Insights

- Engine folders: `src/engine/{attack,dice,energy,fresh,hand,mosje,mp,piecies,quests,reactions,setup,snelle,table,targets,turn,winLose}`, plus `turnManager.js`, `victoryChecker.js`, `mpManager.js`, `gameState.js`, `deckEngine.js`. `src/engine/mp/` has `applyGetemt.js`, `applyGainToSlot.js`, `createMosjeSlot.js`.
- Snelle already declare `reactionMoments: ["targeted"]` (Jensen!); a reaction-window system exists (Phase 57).
- Piecies carry `tag` (food / gear / pet / substance), `piecieKind`, `stays`; Mosje slots carry `subtype` (PHYSICAL / DIGITAL / CREATIVE) and per-level traits (`resilient`).
- The bot lives in `src/bot/`; test hooks in `src/main.js` behind `testMode=true`.
</code_context>

<deferred>
## Deferred Ideas

- Card-specific effects, "From Level 2" upgrades, Binti's cooldown: Phase 71 (the hooks are built here).
- Mosje Reborn ownership (summon from the opponent's pile): booster card, later.
- Personal Quest face, attachments on tiles, attack preview on screen, starting-Mosje pick: Phase 72.
</deferred>

---
*Phase: 70-rules-engine-update*
*Context gathered: 2026-11-15*
