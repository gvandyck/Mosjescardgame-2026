# Phase 71: Starter Card Effects - Context

**Gathered:** 2026-11-18 (no question round: Gandalf said on 15 Nov "do what you think is good, don't stop" and on 16 Nov "don't ask me anything, assume". Every call marked CC is Claude's call for him to review; they also go into `docs/obby-2.0/handover/rules.md` §15.)
**Status:** Ready for planning

<domain>
## Phase Boundary

Every **starter** card does what its text in `docs/obby-2.0/handover/card-list.md` says: 15 Mosje abilities, 59 Piecies / Snelle / Places, 12 Personal Quests (rows with Set = starter). Card effects and their tests only.

Not here: booster cards (not FINAL; leave their effects alone unless a shared handler must change, and then keep their behaviour), new screens (Phase 72; new pauses reuse the existing pending-choice and SelectionModal plumbing), bot strategy (Phase 73; here the bot only has to answer every new pause with a legal default and never crash), version bump, deploy.
</domain>

<decisions>
## Implementation Decisions

### How the work is done
- **D-01:** First an audit: for each of the 86 starter cards compare the card-list text with what the `.js` engine does today, and sort it into "already right", "numbers or wording moved", "new effect". The 17 ids in `src/data/pendingStarterEffects.js` are known new; the STATE.md carry-over lists three abilities whose text is ahead (Gandoe Wizard, Ming, Ronald). Expect more: ability names and effects in `src/data/mosjes.js` date from the 10 Oct design.
- **D-02:** Build on the Phase 70 mechanisms, don't add parallel ones: `activationCost` + `payCosts` (70-05), `targets: true` and the target record (70-05), `timedEffects` (70-07), keyword hooks Entrance / Discarded / Level Down / Combo and `needs` as data (70-07), attachments and `getReadyPiecies` (70-04), `discardFromHand` (70-06), `checkNeeds` (70-06).
- **D-03:** One effect per file, card data stays data. A shared template (MP gain, draw, +die, Power up, MP shield) is one generic handler driven by data; a card gets its own file only when it does something no template covers.
- **D-04:** `PENDING_STARTER_EFFECTS` shrinks as handlers land and the file is deleted at the end.

### Friends (rules §9)
- **D-05:** Each Mosje gets a `friend` field as data (Alyssa, Chris, Jeffrey, Michelle, Ronald, Coert, West, Gandoe, Youri, Binti, Ming, DJ …). "A Coert" = any Mosje card with friend Coert (so FPS Coert counts). DJ 80/20 also counts as a Gandoe. "An FPS Mosje" = FPS Coert or FPS West. "A West" = FPS West in the starter set. "A Ronald" = both Ronalds; "Ronald, The Master Chef" = that card only.
- **D-06:** Three forms, one helper each: "A <Friend> …" looks at the Mosje the card picked; "With a <Friend> on your field: …" is a check on the field; "On a <Friend>: …" looks at the Mosje the gear is attached to. CC: where the text says "A <Friend> also …" and the card picks no Mosje (Zwoele Ming Power, In De Groove, Chris's Handdoek), it means that friend on your field; if there are two, the player picks.

### Mosje abilities
- **D-07:** Alyssa, The Bulldozer: CC the 20 MP is counted over all attacks in one turn; fires once per turn; +10 Power is a timed effect until the end of her owner's next turn.
- **D-08:** Chris, The BigStepper: rolls on every Piecie activation, also on the free ones; at most 2 free activations per turn; the free Piecie must be ready and its Needs must hold; optional.
- **D-09:** Michelle, Iron Tuk: 10 less (15 from Level 2) is a card reduction, so it comes before Resilient. CC: if it takes the whole attack away, the attack does 0 (the 5 floor is for Resilient only, as in Phase 70 D-13).
- **D-10:** Ronald, The Master Chef: CC literal: the first food Piecie each turn. If that card gives no MP (Late Night Döner, Varkenspootjes on a non-Binti) nothing is added and the bonus is used up. Stacks with Ronnie's Kitchen.
- **D-11:** Coert, The Hawaiian Tech Savant: a pause at the start of the owner's turn, pay 1 Energy to draw 1, at most twice.
- **D-12:** FPS Coert: the Quest's rolled trait is Str or Tech; the 15 MP hit is a Target (opens the targeted window), a card effect (ignores Resilient).
- **D-13:** FPS West: CC a Personal Quest in the looked-at hand is shown but can't be picked for the bottom of the deck.
- **D-14:** Gandoe, The Cloude Wizard: take 1 of the top 3, the other two go to the bottom in the same order. Replaces the old Chaos Roll.
- **D-15:** Youri, The Speedrunner: pay 1 Energy, then activate a Piecie placed this turn; the Piecie's own cost is still paid. From Level 2: then draw 1.
- **D-16:** Binti, The Sharp Tongue: cost is 1 Energy and 1 Piecie from the hand. CC from Level 2: 20 MP; on the turn after a 20 MP hit the ability still works but hits for 10 (§13: only the 20 MP hit is limited). Tracked per slot.
- **D-17:** DJ 80/20: CC the reroll is offered on the owner's own Quest and Personal Quest rolls (the windows that exist today), not on effect dice and not on the opponent's rolls. From Level 2: up to 2 dice.
- **D-18:** Ming, The Natural: reveal the top card and draw it; if it is a Piecie the player may activate it at once for 0 Energy as if ready (Needs must hold, Attach attaches); otherwise it stays in the hand.
- **D-19:** Ronald, Dr. Phill-osoof: Target; the mark stays on that Mosje until its next Quest roll. CC: a Personal Quest roll counts as its next Quest; never below 1 die.
- **D-20:** Rebouleh and Youri's own ability: an extra use pays the normal cost (§13). "From Level 2" upgrades read the slot's current level.
- **D-21:** Jeffrey, The Strongman (3 attachments) and Jeffrey, The Silent Gambler: as written; a staked Energy that is lost is spent.

### Piecies
- **D-22:** MP costs before a semicolon use `activationCost` (Te Hard Gaan 10, Ronald's Fles Fireman 20, Blikje Monsteros 15); the Mosje that pays is the Mosje the card picks. "A Ronald loses nothing": the cost is waived for that Mosje. Te Hard Gaan's old inner MP loss is removed.
- **D-23:** Kleine Taks: stays in its slot, ticks at the end of this turn and at the end of the owner's next turn, then is discarded (§13); the loss is a card effect; if the target leaves the field the card is discarded.
- **D-24:** Ctrl+S (§13): a protected Mosje that reaches 0 MP stays at 0 and keeps its level; after the protection ends it drops only when it loses MP again.
- **D-25:** Spiegelen: Target; sets the own Mosje's Power to the target's current Power (with its boosts) for this turn. Replaces the old effect on that card id.
- **D-26:** TemPiecie: can't take a fallen Mosje; the taken card can't be placed or played this turn.
- **D-27:** Kladje: Discarded fires for any discard from the hand, also as a cost and by the owner's own cards. The plain own-hand discard sites listed in 70-07-SUMMARY go through `discardFromHand`.
- **D-28:** Zwoele Ming Power (§13): the next general Quest this turn needs 1 success less, never below 1.
- **D-29:** Attach gear: Dumbbells (+1 die on Str Quests; remove it from `GIVES_MP_PIECIES` and its old target), Koksmes, Rugbybal, Hawaiishirt (the owner's first Piecie each turn costs 1 less while it is attached).
- **D-30:** Headset: CC with two FPS Mosjes the player picks which gets +10 Power. Searches (MagicPrompt, Mouse) show the deck's gear Piecies and shuffle after.

### Snelle and Places
- **D-31:** Snelle: every starter Snelle checked against its text and its window; "Oh nee toch niet" never takes a roll below 1 die; Lucky Cóin lets its player pick which dice to reroll.
- **D-32:** Places: the nine starter Places as written. Punto Banco CC: Punto and Banco are one die each, the caller wins on the higher die, +2 dice on that Quest; on a tie the Energy comes back; on a loss it is spent. "Once per turn" Places count per player turn.
- **D-33:** Zo is Natuur and the other booster Places are not touched.

### Personal Quests
- **D-34:** Each of the 12 gets a test of its own Needs, Pay and Roll against the real attempt from Phase 70 (`need` forms: N× value or higher, exact 6, any 2 the same; High Roller's +1 die per 2 Energy under the 6-dice cap).

### Tests and guard
- **D-35:** Every starter card gets (a) a vitest test of its effect on the real `.js` engine, written first and seen failing, and (b) a row in the card-test-library registries under `tests/ui/cards/` that boots the real game. Rows for starter cards are rewritten to the 2.1 text. CC: rows for non-starter cards only get new expected numbers where a Phase 70 rule moved them; rows for the 17 archived cards are removed. The 66 red rows from Phase 70 are green at the end, or listed with a reason.
- **D-36:** Jensen! chain specs use a card flagged `targets: true`.
- **D-37:** A coverage guard (vitest) fails if a starter card has no effect handler, no unit test or no registry row.
- **D-38:** The Ronald Kip stacking test is rewritten to the new numbers (Ronald Chef +10, Ronnie's Kitchen +10, level-up to 10, Level 3 cap 100).
- **D-39:** The bot answers every new pause with a legal default; a seeded bot-vs-bot run on the three starter decks ends without a crash or a refused engine call.

### Claude's Discretion
How the audit is recorded, how plans are cut, file names, which cards share a template handler.
</decisions>

<canonical_refs>
## Canonical References

- `docs/obby-2.0/handover/card-list.md` — the card texts (rows with Set = starter)
- `docs/obby-2.0/handover/rules.md` — rules; §9 keywords and friend forms, §13 card rulings, §15 rulings and Claude's calls
- `docs/obby-2.0/starter-decks-draft.md` — which cards are in the three decks
- `.planning/phases/70-rules-engine-update/70-0N-SUMMARY.md` — the mechanisms to build on and the Phase 71 carry-over lists (70-04, 70-05, 70-07, 70-09)
- `.planning/STATE.md` — open list after Phase 70
</canonical_refs>

<code_context>
## Existing Code Insights

- Data: `src/data/mosjes.js`, `piecies.js`, `snellePiecies.js`, `places.js`, `personalQuests.js`, `starterDecks21.js`, `pendingStarterEffects.js`.
- Effects: `src/abilities/` (piecie/, snelle/, mosje abilities), `src/engine/` (attack/, mp/, quests/, attachments/, durations/, keywords/, needs/, costs, personal Quest attempt).
- Tests: vitest in `tests/` (216 files green at f0770ea); card-test-library in `tests/ui/cards/` (registries + specs, workers 1, headless, 1920x1080).
- Never read `/_archive/`.
</code_context>

<deferred>
## Deferred Ideas

- Booster cards and The Protector, Mosje Reborn ownership: when Gandalf marks boosters FINAL.
- On-screen attachments, attack breakdown, Personal Quest face: Phase 72.
- Bot playing towards a Personal Quest and using the new cards well: Phase 73.
- Enforcing the 40-card rule at game start: decide before release.
</deferred>

---

*Phase: 71-starter-card-effects*
*Context gathered: 2026-11-18*
