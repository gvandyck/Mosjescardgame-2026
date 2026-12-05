---
phase: 71-starter-card-effects
verified: 2026-11-19T20:30:00Z
status: human_needed
score: 3/3 roadmap truths verified in code (1 of them rests on a browser run I was told not to repeat)
overrides_applied: 0
re_verification: false
gaps: []
human_verification:
  - test: "Re-run the card-test-library (tests/ui/cards, headless 1920x1080, workers 1) once on the final commit 01d9b25"
    expected: "Only the known reds: hand-animation-perf (Phase 62). Everything else green."
    why_human: "Success criterion 1 says the card tests against the real game pass. The last full run (71-24: 508/517) was before 71-24b, 71-25 and 71-26, and I was told not to run Playwright. 71-24b claims the 8 targeted reds are green, but that is SUMMARY text, not my evidence."
  - test: "Gandalf reviews the 16 Claude calls (71-PLANS-INDEX 'Calls for Gandalf'; rules.md section 15 already lists them)"
    expected: "He accepts them or names the ones to change (Youri/FPS West/Binti synergy lines switched off, DJ only on own rolls, Punto Banco reading, FPS Coert 'best trait', and so on)."
    why_human: "They are rulings on card text, not things code can prove."
---

# Phase 71: Starter Card Effects - Verification Report

**Phase goal:** Every starter card does what its text says.
**Verified:** 2026-11-19, branch `feature/v2.1-design-update`, 01d9b25
**Status:** human_needed (no code gaps found; two human items above)
**Re-verification:** No

## Commands I ran

| Check | Result |
|---|---|
| `npm test` | 242 files / 3363 tests, all green (matches expectation) |
| `npx vitest run tests/meta/starter-coverage-2-1.test.ts` | 8/8 green |
| `node --check` on the 6 UI files from CLAUDE.md | clean |
| Debt markers (TBD/FIXME/XXX/TODO/HACK/PLACEHOLDER) added by fd52840..01d9b25 in src or tests | none |
| `src/data/pendingStarterEffects.js` and every reference to it | gone |
| Card text vs data: all 59 Piecie/Snelle/Place rows of card-list.md (cost and description) against `src/data` | identical, 0 differences |
| `npm run test:sim`, Playwright | not run, as instructed |

## Roadmap success criteria

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | Each starter Mosje ability, Piecie, Snelle, Place and Personal Quest has a card test against the real game that passes | VERIFIED in code; browser pass UNCERTAIN (human item 1) | Registries exist for all five kinds (`mosje-registry-*`, `piecie-registry-2-0`, `snelle-registry-2-0`, `place-registry-2-0`, `personal-quest-registry-2-1`) and the guard proves every one of the 86 ids has a row with at least one case. Vitest unit tests for the same ids pass. I did not execute the rows. |
| 2 | The section 13 rulings that touch starter cards hold | VERIFIED | See table below. |
| 3 | A coverage guard fails if a starter card has no effect or no test | VERIFIED (with a weakness) | `tests/meta/starter-coverage-2-1.test.ts` checks handler, unit test and registry row for all 86 ids and has fake-gap cases proving each check can fail. Weakness: "has an effect" means "export or table entry exists", and "has a unit test" means the id appears as a quoted string in some `starter-*.test.ts`. A no-op handler or a test that only lists the id would pass. Not a blocker. |

## Section 13 rulings

| Ruling | Code | Status |
|---|---|---|
| Ctrl+S | `abilities/piecie/starter/ctrlS.js` adds a timed `noLevelDrop`; `engine/mp/applyMpLossToSlot.js:31` keeps a Level 2-3 Mosje at 0 MP with its level and skips the Level Down hook; the drop comes on the next real loss after the effect ends. Level 1 is untouched (recorded call). | VERIFIED |
| Rebouleh and Youri | `grantExtraAbilityUse` raises `extraAbilityUses`; `useMosjeAbility` (turnManager.js:704-716) charges `getEffectiveCost` on every use. | VERIFIED |
| Binti, 20 MP not two turns in a row | `bintiCuttingWords.js`: big hit only at level >= 2 and `bintiBigHitLastTurn !== true`; flags rolled forward per slot in `turnManager.js:174`; the turn after a 20 hit still works but hits for 10. | VERIFIED |
| Zwoele Ming Power | `starter/zwoeleMingPower.js` sets `questEaseThisTurn`; `rollQuestAttempt.js` consumes it; `isBandWin.js:16` uses `Math.max(1, need.count - ease)`; the Personal Quest roll path never reads it. | VERIFIED |
| Knocked Down, Not Out | `payMpCost.js:7`, `applyMpLossToSlot.js:27` and the failed-Quest `loseMP` all set `mpLostWindowNow`; need kind `mosjeLostMPSinceLastTurnStart` reads Now or Prev; windows roll at turn start. Attack, failed Quest and Pay all count. | VERIFIED |
| Kleine Taks | `attackPiecies.js`: two end-of-turn losses (this round, round+1) as card effects, card bound to the target and discarded after the second tick or when the target leaves; `turnNumber` is a round counter so "your next turn" is right. | VERIFIED |
| Tikker (not a starter card) | `substancePiecies.js:69` unchanged: stays next to the Mosje (`blockedMosjeSlot`), face-up. | unchanged, fine |

## Mosje abilities: text against code

| Card | Verdict | Note |
|---|---|---|
| Alyssa, The Bulldozer | matches | 20 MP counted from attacks in a turn after reductions, +25 MP, +10 Power timed to end of her owner's next turn (`unstoppableTrigger.js`). Fires once per turn (recorded call). |
| Chris, The BigStepper | matches | Roll on every activation including free ones, 5-6 offers another ready Piecie free, cap 2 free per turn, "No free Piecie" option. |
| Jeffrey, The Strongman | matches | `MAX_ATTACHMENTS_BY_MOSJE = { mosje_jeffrey: 3 }`; old Brute Force gate gone; manual ability is a no-op stub. |
| Michelle, Iron Tuk | matches | `ironTukReducer.js`: 10 less, 15 from Level 2, floor 0, runs before Resilient. |
| Ronald, The Master Chef | matches | First food Piecie each turn +10 via `foodActivatedThisTurn`; used up even when the food gives no MP; stacks with Ronnie's Kitchen. |
| Coert, The Hawaiian Tech Savant | matches | Draw-step option, 1 Energy per card actually drawn, max 2. |
| FPS Coert | matches | Str or Tech roll trait, 5-6, +30 MP, targeted 15 MP loss recorded as Target, honours fresh and Blensen!. |
| FPS West | matches | 1 Energy, reveal whole hand, optional 20 MP price (must stay above 0), card to bottom of their deck, they draw 1, Personal Quest never pickable. |
| Gandoe, The Cloude Wizard | matches | Top 3, take 1, other two to the bottom in order; empty deck refused without cost. |
| Youri, The Speedrunner | matches | 1 Energy, placed-this-turn Piecie becomes activatable, own cost still paid, draw from Level 2. (The draw happens when the Piecie is made ready, not after it is activated; fine.) |
| Binti, The Sharp Tongue | matches | 1 Energy + discard 1 Piecie through `discardFromHand` (fires Discarded), 10 or 20 MP, opponent discards 1 of their choice. |
| DJ 80/20 | matches | Own Quest and Personal Quest rolls only, 1 reroll, 2 from Level 2 (recorded call). |
| Jeffrey, The Silent Gambler | matches | Stake 1 or 2, 1-2 lost, 3-4 back, 5-6 back + draw 1 + 10 MP per Energy. Old +15 extra gone. |
| Ming, The Natural | matches | 1 Energy, reveal and draw, Piecie may be activated for 0 Energy (Needs checked); no +15 MP any more. |
| Ronald, Dr. Phill-osoof | matches | Target (fresh and shielded excluded), -1 die grant bound to that slot until it rolls, floor 1 die. |

Ability text in `src/data/mosjes.js` `abilityDescription` equals the card-list text for all 15.

## Piecies, Snelle, Places: sample read (all 59 data rows compared; behaviour read for the ones below)

Piecies read (34 of 42): Kannetje Melk, Late Night Doner, Protein Shake, Ronald Kip, Hawaii Pizza, Varkenspootjes, Controller, Dancepad, Keyboard, Mouse, MagicPrompt, Schetsboek, Headset, Dumbbells, Koksmes, Rugbybal, Hawaiishirt, Snoeiertje, Super Saiyan Mos, Te Hard Gaan, Ronald's Fles Fireman (cost waived for a Ronald), Blikje Monsteros, Kleine Taks, Spiegelen, Jantje Jantje..., Larry / Zegeltje, Bowie & Stormey, Afblijven!, Bagga of Greed, Boosterpackkie, Zie je die Dingetjes, Kladje (Discarded: draw 2, wired through `discardFromHand`), Stookerino, TemPiecie, Those Eyelashes Tho..., Zwoele Ming Power, Ctrl+S, In De Groove, Dikke Plaat, Dubbele Dosis, Gekke Dobbel, Rebouleh. All match their text; numbers, Needs (Digital/Physical/Creative/FPS/Martin-or-West as data or `PIECIE_CONDITIONS`), friend forms, and the three Target cards (`targets: true` on Kleine Taks, Varkenspootjes, Spiegelen) agree.

Snelle read (8 of 8): Aansteker (15 MP to the attacker, attacked window), Chris's Handdoek (reroll 1 die of the held roll, then a Chris +10), Ff Haaltje Nemen (draw 1), Je Weet Niet, Jensen! (Piecie or Snelle that targets only), Lucky Coin (Creative Need, any dice, always rolled), Oh nee toch niet (-1 die, floor 1), Sleutelpuntje (+1 die). All match.

Places read (9 of 9): Coert's Caravan, De Box (friend check, DJ counts as a Gandoe), Gym (Physical +10 Power, Str +1 die, old drain removed), Nieuwe Gimma (first roll each turn, Personal Quest roll counts), Punto Banco (per player per turn, tie refunds, win +2 dice, wired in both roll paths), Ronnie's Kitchen (+10 food MP, draw on first food with a Ronald), Skiffa, Woonkamer (Discord), Youri's Woonkamer. All match.

Personal Quests (12 of 12): Needs / Pay / Roll data lines equal the card text; generic attempt handles N x value+, exact 6, any 2 the same, High Roller's +1 die per 2 Energy under the 6 cap. Charge! "31+" cannot be distinguished from 35 on the 5-grid; the tests use 30 / 35.

Ronald Kip stacking test: rewritten, 13 tests, covers 40 / +10 Chef / +10 Kitchen = 60, level-up to 10 MP, Level 3 cap 100, Chef bonus used up on the second Kip.

## Old abilities named as deleted

| Old ability | Status |
|---|---|
| Strategic Insight, Chaos Roll, Tough Gamble, FPS West guess game, Master Plan (discard-pile activation), Jeffrey Brute Force gate, Michelle/Jeffrey/Gambler extras | Behaviour and implementing files are gone; no code path runs them. |
| Left behind (all inert, all disclosed in 71-04/71-13/71-14 summaries) | See "Leftovers" below. |

## Anti-patterns and leftovers (no blockers)

| Severity | Item |
|---|---|
| Warning | `bintiCuttingWords.js` does not call `isShielded`, so a Blensen! (booster Snelle, in none of the three starter decks) played earlier in the same turn does not stop Binti's targeted hit. Disclosed in 71-14. Text of Binti is met in every starter-deck game. |
| Info | Dead code kept on purpose: `engine/mosje/armSetAside.js`, `returnSetAside.js` (called from turnManager.js:158, 346), `engine/mp/lossSteps/emergencyHealingsStep.js`, `fpsWestRevealHand`/`questLogic` branches, a stale comment at `main.js:1164`. |
| Info | Old ability ids and `abilityName` strings remain in data (`mosje_gandoe_wizard` still says "Chaos Roll", Jeffrey "Brute Force", Michelle "Tough Gamble", Ronald Chef "Strategic Insight"; `ability_michelle_tough_gamble` still has a `trig()` rule and a stub). Not shown to players: the activation banner (main.js:107) takes the text before the first colon of `abilityDescription`, so for the new texts it will show clauses like "Once per turn". Face wording is Phase 72. |
| Info | Guard strength: see success criterion 3. |
| Info | Known and accepted, not re-reported: two copies of one Mosje press the first one; free activations (Chris, Ming) open no reaction window; `previewAttack` does not show Michelle's reduction; `hand-animation-perf` red. |

## Gaps

None. No must-have truth failed, no starter card was found whose code disagrees with its card text in a way not already recorded as a Claude call.

## Requirements coverage

| Requirement | Status | Evidence |
|---|---|---|
| SEFX-01 15 Mosje abilities | SATISFIED | Table above. |
| SEFX-02 59 Piecies, Snelle, Places | SATISFIED | Data text identical to card list; behaviour read for the Piecies listed above and all 17 Snelle/Places. The Piecies not listed were not read line by line; their cost and text match the card list and their unit tests pass. |
| SEFX-03 12 Personal Quests | SATISFIED | Data and attempt path read; `starter-personal-quests` unit tests green. |
| SEFX-04 section 13 rulings | SATISFIED | Table above. |
| SEFX-05 a card test per card, stacking test updated | SATISFIED in code; browser pass pending human item 1 | Guard 8/8, stacking 13/13. |

REQUIREMENTS.md still shows SEFX-01..05 and ROADMAP Phase 71 unchecked; the orchestrator ticks them.

---
_Verified: 2026-11-19_
_Verifier: Claude (gsd-verifier)_
