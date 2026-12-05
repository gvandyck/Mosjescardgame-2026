# Requirements — Milestone v2.1: Design update, starter decks online

Sources of truth, in this order (all on `origin/card/mosje-roster-7nov`): `docs/obby-2.0/handover/rules.md` → `handover/cards.json` + `card-list.md` → `wording-pass.md` → `starter-decks-draft.md` → `effect-library.md`. The 10 Oct Card List, the 10 Oct Claude Code Handoff and the v2.0 phase docs are superseded. The v2.0 requirements are archived at `.planning/milestones/v2.0-REQUIREMENTS.md`.

**Done means:** Gandalf opens https://eightytwenty.nl/obbycardgame2/, sees version `2.0-A.14`, picks each of the three starter decks, and plays a full game against the bot to a Personal Quest win.

## v2.1 Requirements

### Planning, branches and versioning (RECON)
- [x] **RECON-01**: The planning files tell the truth: Phases 63, 64 and 64.1 complete; Phase 65 (Mobile Play) parked at plan 10 of 11 on branch `ui/mobile-play-65`; Phases 66 and 67 moved behind v2.1.
- [x] **RECON-02**: One working branch holds PR #12 (type and trait renames) plus the design branch, starting from the live `2.0-A.3`. The live branch `obby-2.0` gets nothing until the release, and the local `obby-2.0` can no longer publish the parked phone work by accident.
- [x] **RECON-03**: The version format `2.0-<slice>.<n>` stays. The first design-update release is `2.0-A.14` (A.4–A.13 were phone builds that never went live). Every deploy on `obby-2.0` gets a git tag with its version.
- [x] **RECON-04**: `docs/obby-2.0/CHANGELOG.md` exists with one plain-words entry per version (what changed for the player, which rules and cards, which phase), backfilled for A.1–A.3.
- [x] **RECON-05**: Rulings Gandalf makes during v2.1 are written into `handover/rules.md` (a "Rulings" section), not only into code.

### Card data and starter decks (SDECK)
- [x] **SDECK-01**: The 15 starter Mosjes carry the 15 Nov design: type (Physical / Digital / Creative), cost, start MP (never 0), the Power curve, the standard trait rows (Str, Tech, Art, Men, Soc, Res), final ability text, rarity ★★★★.
- [x] **SDECK-02**: The 12 starter Personal Quests exist in `src/data` as their own card type (name, type, rarity, designed-for Mosje, Needs / Pay / Roll lines). The old `questType: "PERSONAL"` Quests are retired.
- [x] **SDECK-03**: The 59 starter Piecies, Snelle and Places have their final name, text, cost, rarity, subtype and kit; the 17 new ones are added and the renames applied (existing ids kept).
- [x] **SDECK-04**: The 17 archived cards are disabled (data kept). Booster cards are not changed and never reach the starter decks, the lobby or the bot.
- [x] **SDECK-05**: Three 40-card starter decks (Physical, Digital, Creative: 5 Mosjes, 4 Personal Quests, 3 Places, 28 Piecies and Snelle; copy limit 2, ★★★★★ 1) replace the 3 Example Decks.
- [x] **SDECK-06**: The 38 general Quests stay as they are, with only the type and trait renames.
- [x] **SDECK-07**: The tests that pin the old roster and texts (35 failing on the design branch) are rewritten to the new data; `npm test` is green.

### Rules engine (NRULE)
- [x] **NRULE-01**: A Level 3 Mosje of the right type can play a Personal Quest from its owner's hand as its action; Needs is checked, Pay is paid, the Roll decides. A success wins the game. "Hold Level 3" no longer wins.
- [x] **NRULE-02**: Personal Quest pacing and failure: only a Mosje that started the turn at Level 3 may attempt; on a fail the named Piecies and Pay cards are discarded and the Personal Quest goes back into the deck, which is reshuffled. An opponent's effect can't discard a Personal Quest.
- [x] **NRULE-03**: Levels: level-up resets MP to 10 (or the printed start MP); Level 3 MP stops at 100; getemt at Level 2–3 drops a level to 10 MP; Level 1 getemt as before (sideways, then the Welloe pile).
- [x] **NRULE-04**: Type triangle on attacks only: Physical beats Digital, Digital beats Creative, Creative beats Physical; +10 Power against the type you beat.
- [x] **NRULE-05**: Resilient is defence: an attack does 5 less per Res ★ of the target, never less than 5. Card effects ignore Resilient unless they say otherwise.
- [x] **NRULE-06**: Attachments: gear, pets and The Protector attach to a Mosje and free their slot; max 2 (Jeffrey, The Strongman 3); a further one replaces one (discarded); they go to the pile when the Mosje leaves; attached gear counts as a ready gear Piecie.
- [x] **NRULE-07**: "Target" is a defined step for Piecies, Snelle and Mosje abilities (not attacks), so Jensen! and the other anti-target cards act on it.
- [x] **NRULE-08**: Durations: instant, this turn, until the end of your next turn, during your opponent's next turn, Attach, Place, and Upkeep.
- [x] **NRULE-09**: Costs: a price before a semicolon is paid on play; an MP cost that would take a Mosje to 0 or less can't be paid.
- [x] **NRULE-10**: A Quest or Personal Quest roll never uses more than 6 dice.
- [x] **NRULE-11**: One pile per player (Welloe pile = discard pile).
- [x] **NRULE-12**: Keywords work: Needs, Attach, Entrance, Discarded, Level Down, Combo; "From Level 2" upgrades on Mosje abilities; Binti's every-other-turn limit.
- [x] **NRULE-13**: Decks are 40 cards with at least 1 Personal Quest; setup stays 1 free Mosje, 3 cards, 2 Energy.

### Starter card effects (SEFX)
- [x] **SEFX-01**: Each of the 15 starter Mosje abilities does what its text says.
- [x] **SEFX-02**: Each of the 59 starter Piecies, Snelle and Places does what its text says, built on the existing effect handlers where the template tag matches.
- [x] **SEFX-03**: Each of the 12 starter Personal Quests checks its own Needs, takes its own Pay and rolls its own Roll.
- [x] **SEFX-04**: The card-specific rulings in `rules.md` §13 that touch starter cards hold (Ctrl+S, Rebouleh and Youri, Binti, Zwoele Ming Power, Knocked Down Not Out, Kleine Taks).
- [x] **SEFX-05**: Every starter card has a card test against the real game; the Ronald Kip stacking test is updated to the new numbers.

### Screens (NUI)
- [x] **NUI-01**: Personal Quest cards have their own card face (Needs / Pay / Roll) in the hand and the detail view, and can be played by tap; when one can't be played, the reason is shown.
- [x] **NUI-02**: Attachments are visible on the Mosje tile they sit on and can be read.
- [x] **NUI-03**: The attack preview shows the triangle bonus (+10) and the Resilient reduction (−N) before Confirm.
- [x] **NUI-04**: Card faces are all text with the new type and trait names; no leftover glyphs or old names.
- [x] **NUI-05**: The lobby offers the three starter decks; the game-over screen names the Personal Quest that won.
- [x] **NUI-06**: Judged at 1920×1080 on desktop. The phone layout is parked with Phase 65.

### Bot and simulation (NBOT)
- [x] **NBOT-01**: The bot plays legal games with each starter deck: attaches gear, uses the new costs, and attempts Personal Quests at Level 3 when Needs and Pay allow. No hidden-information cheating.
- [x] **NBOT-02**: The simulation runs the 3×3 starter-deck matrix with 0 crashes and under 25% timeouts, and reports win rates and game length.

### Release (SHIP)
- [ ] **SHIP-01**: The work reaches `obby-2.0` through one PR with green tests, as `2.0-A.14`, with its tag and changelog entry. Gandalf gives the go for the push.
- [ ] **SHIP-02**: The live smoke check passes on the deployed site.
- [ ] **SHIP-03**: Gandalf plays each starter deck against the bot to a Personal Quest win.

## Future (after v2.1)
- Booster cards (not FINAL until Gandalf has played the starters).
- The Quest pass for the 38 general Quests (`docs/obby-2.0/names-round-todo.md`).
- Ultimate Mosjes (no card designed).
- Phase 65 plan 11 and re-fitting the phone layout to the new board; Phase 66 UI finishing touches; Phase 67 online play.

## Out of scope
- Any change to V4 on `main` or to eightytwenty.nl/cardgame2026.
- Balancing beyond what the 14 Nov balance round already ruled.

## Traceability

| Requirement | Phase |
|---|---|
| RECON-01..05 | 68 |
| SDECK-01..07 | 69 |
| NRULE-01..13 | 70 |
| SEFX-01..05 | 71 |
| NUI-01..06 | 72 |
| NBOT-01..02 | 73 |
| SHIP-01..03 | 74 |
