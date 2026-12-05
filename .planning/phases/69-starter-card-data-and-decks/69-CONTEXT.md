# Phase 69: Starter Card Data and Decks - Context

**Gathered:** 2026-11-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Data only: the starter set of the 15 Nov design goes into `src/data` (15 Mosjes, 12 Personal Quests, 59 Piecies / Snelle / Places), the three 40-card starter decks exist, archived cards are disabled, and the tests that pin the old roster are rewritten. No rule changes (Phase 70), no effect handlers (Phase 71), no screens (Phase 72). Between this phase and 71 a card's text may be ahead of what it does; that is expected and nothing is released.
</domain>

<decisions>
## Implementation Decisions

### Source and guard
- **D-01:** `docs/obby-2.0/handover/cards.json` is the source for every starter card (`"set": "starter"` / `"starter": true`). Never edit it by hand. A guard test compares `src/data` with it (name, text, cost, rarity, type / subtype, start MP, Power and trait rows) for all 86 starter cards.
- **D-02 (ruled by Gandalf):** gaps filled in the game data and recorded in `handover/rules.md` §15: Aloha Tech Support is Digital; Lucky Crescendo is Creative; "Coert, Tech Savant" on Aloha Tech Support means Coert, The Hawaiian Tech Savant; the Mosje card keeps its full name "DJ 80/20, The Lucky Mixer" ("DJ 80/20" in the deck list is shorthand). `templates` in cards.json is one string ("A · B · words"); parse it, don't rely on it being a list.

### Mosjes
- **D-03:** All 15 starter Mosjes already exist in `mosjes.js` (ids kept). Update: type Physical / Digital / Creative, Power per level from the curve, trait rows, ability text, start MP (Alyssa, The Bulldozer 0 → 10), rarity ★★★★ for all 15.
- **D-04:** Non-starter Mosjes (booster roster and old 10 Oct ones) are not changed; they stay in the data and out of the starter decks.

### Personal Quests
- **D-05:** A new card type for Personal Quests in `src/data` (its own file): id, name, type, rarity, designed-for Mosje id, and the Needs / Pay / Roll lines both as display text and as structured fields the engine can read in Phase 70 (roll trait, successes needed, face needed, special cases such as "any 2 the same" and "+1 die per 2 Energy paid"). The die glyphs stay only in the Roll line.
- **D-06:** The 6 old `questType: "PERSONAL"` Quests (already hidden) are retired: kept as disabled data, never dealt.

### Piecies, Snelle, Places
- **D-07:** 17 new cards added (Dancepad, Rugbybal, Koksmes, Ronald's Fles Fireman, Schetsboek, Hawaii Pizza, Chris's Handdoek, Headset, MagicPrompt, Hawaiishirt, Blikje Monsteros, Zwoele Ming Power, Ronnie's Kitchen, Woonkamer (Discord), Youri's Woonkamer, Nieuwe Gimma, Punto Banco). 42 existing starter cards get their new text, cost, rarity and subtype. Renames keep the old id (Broodje Döner → Late Night Döner, Perfect Rhythm → In De Groove, Loaded Dice → Gekke Dobbel, Momentum Rush → Aansteker, Momentum Boost → Ctrl+S, Shoettoe → Kladje, Nature's Gift → Spiegelen, Emergency Healings → Oh nee toch niet, The Gym → Gym).
- **D-08:** Subtypes follow the design: food, gear, pet, substance, attack, trick (Snelle have none). Rarity stays in the data's own format (★ strings).
- **D-09:** The 17 archived cards are disabled (data kept). Booster cards are not touched, renames of non-starter cards included.
- **D-10:** New cards and Personal Quests have no art: the existing placeholder picture is used.

### Decks
- **D-11:** Three starter decks from `docs/obby-2.0/starter-decks-draft.md` (the tables above "Change 9 Nov"; later change notes are already folded in): `STARTER_PHYSICAL` "Physical" (hit hard), `STARTER_DIGITAL` "Digital" (gear up), `STARTER_CREATIVE` "Creative" (outsmart). 40 cards: 5 Mosjes, 4 Personal Quests, 3 Places, 28 Piecies and Snelle. A test checks the counts and the copy limits.
- **D-12:** The starter decks become the player-facing decks (`playerFacingDecks.js`) for the lobby and the bot. The 3 Example Decks stay as hidden data so existing specs keep resolving their ids until the rules they test are replaced.
- **D-13 (ruled by Gandalf):** the starting Mosje is chosen by the player at the start of each game from the deck's 5 Mosjes; the bot picks one at random. The pick screen is built in Phase 72; until then the game deals a random one of the five. Starter decks therefore have no fixed `startingMosje`.

### Tests
- **D-14:** The 35 failing tests (16 files: tests/data card-list, example-deck and hidden-card guards; tests/bot; tests/abilities; tests/engine places-power and reaction-windows; tests/ui card-face helpers) are rewritten to the new data. Never restore old data to make a test pass; a test for a rule that Phase 70 replaces is rewritten there, not weakened here. `npm test` ends green.

### Claude's Discretion
File layout for the Personal Quest data, the structured field names, and whether the data is typed in by hand or produced by a small sync script from cards.json.
</decisions>

<canonical_refs>
## Canonical References

- `docs/obby-2.0/handover/cards.json` and `card-list.md` — every starter card
- `docs/obby-2.0/handover/rules.md` — §7 Personal Quests, §11 deck building, §12 Mosje stats, §15 Rulings
- `docs/obby-2.0/starter-decks-draft.md` — the three decks
- `docs/obby-2.0/handover/README.md` §3 — data work, renames, archive list
- `docs/obby-2.0/effect-library.md` — what the template tags mean (for Phase 71)
- `.planning/REQUIREMENTS.md` SDECK-01..07
</canonical_refs>

<code_context>
## Existing Code Insights

- `src/data/mosjes.js` (`MOSJES`): fields id, name, startMP, levels[{power, traits}], abilityDescription, cost, rarity, limitPerDeck. `piecies.js`, `snellePiecies.js`, `places.js`: id, name, description, cost, tag, subtype, rarity, effectId.
- `src/data/starterDecks.js` holds all decks (11, incl. the Example Decks); `exampleDecks.js`; `playerFacingDecks.js` lists the 3 player-facing ids; `src/engine/setup/pickStartingMosje.js` reads `startingMosje`; lobby tiles in `src/ui/lobby/`.
- `src/data/getCopyLimit.js` already gives 1 for ★★★★★ and 2 otherwise.
- Baseline on `feature/v2.1-design-update`: 35 failed / 2492.
</code_context>

<deferred>
## Deferred Ideas

- Starting-Mosje pick screen: Phase 72.
- Fix the three gaps at the source (wording-pass.md / tools/gen_cards.py) so a regenerated cards.json carries them: design-doc side, tell Gandalf.
- Rules the new rules.md is silent on (first player skips the first draw, empty field → free Mosje, cooldown turn on deck-out): Phase 70 discuss.
</deferred>

---
*Phase: 69-starter-card-data-and-decks*
*Context gathered: 2026-11-15*
