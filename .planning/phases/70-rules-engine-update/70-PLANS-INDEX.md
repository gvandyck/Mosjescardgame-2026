# Phase 70: Rules Engine Update — plans index

Nine plans, run one after the other by one executor at a time. `npm test` is green at the end of every plan and the game stays playable after each one. The hold-Level-3 win is removed last (70-09), in the same plan that lets the bot and the board attempt a Personal Quest, so games can end throughout.

## Plans

| Plan | Goal | Decisions |
|---|---|---|
| 70-01 | Levels and getemt: level-up to 10 MP, Level 3 stops at 100, getemt at Level 2–3 to 10 MP, no level-up shield, Power on the 5-grid | D-08, D-09, D-10, D-11 |
| 70-02 | Attacks and Quest rolls: type triangle, Resilient as defence, attack preview function, 6-dice cap, a Quest leaves after one attempt | D-12, D-13, D-14, D-15, D-16 |
| 70-03 | One pile per player, deck-out keeps Mosjes in the pile, 40-card deck rule, tests for the rules that stay | D-24, D-25, D-26 |
| 70-04 | Attachments: Attach cards move onto a Mosje, max 2 (Jeffrey 3), replace, leave with the Mosje, count as ready gear | D-17, D-18, D-19 |
| 70-05 | Costs paid on activation with the MP-cost floor; Target as a flagged step for the targeted window | D-20, D-22 |
| 70-06 | Structured Needs / Pay for the 12 Personal Quests, generic checker, Personal Quests safe from the opponent | D-06, D-07 |
| 70-07 | Durations with Upkeep; keyword hooks Needs, Entrance, Discarded, Level Down, Combo | D-21, D-23 |
| 70-08 | Personal Quest attempt: legality, Needs → Pay → Roll, win ends the game, fail returns the card to the deck | D-02, D-03, D-04, D-05 |
| 70-09 | Personal Quest is the only win; bot minimum; Play action on the board; old-rule tests swept | D-01, D-27, D-28, D-29 |

## Coverage: decision → plan

| D | Plan | D | Plan | D | Plan |
|---|---|---|---|---|---|
| D-01 | 70-09 | D-11 | 70-01 | D-21 | 70-07 |
| D-02 | 70-08 | D-12 | 70-02 | D-22 | 70-05 |
| D-03 | 70-08 | D-13 | 70-02 | D-23 | 70-07 |
| D-04 | 70-08 | D-14 | 70-02 | D-24 | 70-03 |
| D-05 | 70-08 | D-15 | 70-02 | D-25 | 70-03 |
| D-06 | 70-06 | D-16 | 70-02 | D-26 | 70-03 |
| D-07 | 70-06 | D-17 | 70-04 | D-27 | 70-09 |
| D-08 | 70-01 | D-18 | 70-04 | D-28 | 70-09 |
| D-09 | 70-01 | D-19 | 70-04 | D-29 | 70-09 |
| D-10 | 70-01 | D-20 | 70-05 | | |

D-29 (old tests rewritten in the plan that changes the rule) is followed in every plan; 70-09 owns it because it does the final sweep and adds the guard test.

## Coverage: requirement → plan

| Requirement | Plans |
|---|---|
| NRULE-01 Personal Quest play and win, hold-Level-3 gone | 70-08, 70-09 |
| NRULE-02 pacing, fail, opponent can't discard it | 70-06, 70-08 |
| NRULE-03 levels | 70-01 |
| NRULE-04 type triangle | 70-02 |
| NRULE-05 Resilient | 70-02 |
| NRULE-06 attachments | 70-04 |
| NRULE-07 Target | 70-05 |
| NRULE-08 durations | 70-07 |
| NRULE-09 costs | 70-05 |
| NRULE-10 6 dice | 70-02 (Quests), 70-08 (Personal Quests) |
| NRULE-11 one pile | 70-03 |
| NRULE-12 keywords | 70-07 (hooks). "From Level 2" upgrades and Binti's limit are card effects: Phase 71, as the context's Deferred list says. |
| NRULE-13 decks and setup | 70-03 |

## Order and why

1. 70-01 and 70-02 change numbers only; they come first because nearly every later test seeds MP, levels and attacks.
2. 70-03 (pile) before 70-04 (attachments), because replaced and dropped attachments go to the pile.
3. 70-04 before 70-05 and 70-06: the costs module and the Needs checker count attached gear through the helper from 70-04.
4. 70-05 (costs) before 70-06 (Personal Quest Pay data uses the cost kinds) and 70-08 (the attempt pays with them).
5. 70-06 before 70-07: data-driven Needs on cards reuses the checker, and the Discarded hook hangs on the hand-discard function from 70-06.
6. 70-08 adds the attempt while the old win still exists; 70-09 removes the old win together with the bot and board wiring.

## Risks

Where the code makes a decision harder or costlier than it reads. Nothing below changes a decision; each is how the plan carries it out, or what it cannot do.

1. **D-24, one pile, is the widest change.** `graveyard` is read in 44 src files and 61 vitest files. The plan keeps that field name as the one pile and removes `welloePile` (12 src files, 19 vitest files). Renaming to `pile` would touch about 100 files for no rule change. Two side effects: every effect that takes "a card from the discard pile" has to be checked so it cannot return a fallen Mosje (70-03 lists the sites), and a Mosje card discarded from the hand now also stays in the pile at deck-out, where it used to be reshuffled. That makes "no Mosje left" come sooner.
2. **D-01 and D-26 together: a deck without a Personal Quest can no longer win.** The hidden Example Decks (30 cards) and decks from the registered-user deck builder have no Personal Quests, and the deck builder does not know the card type. After 70-09 they can only win by knockout. 70-03 builds the 40-card checker with tests but does not enforce it at game start, because that would refuse those decks outright. Decide before release: hide custom decks, or teach the deck builder (not in this phase).
3. **D-20, Target.** Only cards flagged `targets: true` open the targeted window. Non-starter cards that got the window today because "a Mosje changed" lose it until they are flagged (70-05 lists them). The engine has no record of who a card targets, so 70-05 adds one in the five shared target resolvers; a Phase 71 effect that picks a Mosje another way must call it, otherwise a fallback (flagged card + a Mosje changed) applies. Mosje abilities have no reaction window today; flagged ones get wrapped, which means the ability runs once as a trial and once for real when a window opens (the same as Piecies today), so an ability with a die rolls it twice.
4. **D-22, costs.** The mechanism and the MP floor are built and tested, but no real card is flagged in Phase 70: `piecie_te_hard_gaan` already takes its MP inside its old effect (a flag would charge twice), and `piecie_ronalds_fles_fireman` and `piecie_blikje_monsteros` have no effect yet. Phase 71 sets `activationCost` on the three. Until then their texts are ahead of what they do, as for all Phase 71 cards.
5. **D-21, Upkeep.** No starter card has Upkeep, so it is tested with a test-only card. It is a new pause at turn start. An existing gap sits next to it: when a start-of-turn Mosje trigger pauses, the rest of the turn start (opponent triggers, clearing fresh flags) is not resumed afterwards. The plan avoids it by running Upkeep last, but does not fix the old gap.
6. **D-13, Resilient, moves many test numbers.** About 17 vitest files assert attack amounts; every starter Digital and Creative Mosje has Res 1–2. The Place override that treats Resilient as 3 for Quests (`getMosjeTrait`) is not used for defence; the slot's own stars are.
7. **D-16.** "Shuffled back" means the same Quest can turn up again at once. The fail pips on the Quest face stay drawn (always empty) until Phase 72.
8. **D-23, hooks ship empty.** Entrance fires on a summon from the hand and from the pile, not for the setup Mosje or the free empty-field Mosje (they are placed, not summoned). Several hand-discard sites write the pile themselves; 70-07 routes the plain ones through the one discard function and lists the rest, so Discarded can miss a discard at a listed site until Phase 71 uses it.
9. **D-27, bot.** The bot attempts a Personal Quest whenever one is legal, but it does not play towards one (keep a Level 3 Mosje alive, hold the right gear). Bot-vs-bot games may run to the turn cap; 70-09 asserts no crash and no illegal call, not that games finish. That is Phase 73.
10. **Success criterion 4, "the sim runs clean", cannot be checked by the executors**: they may not run `npm run test:sim`. It has to be run by hand after 70-09.
11. **Personal Quest rolls share `state.pendingQuestRoll` with Quests** so rerolls and Snelle work on them (D-03). Seven files read that held roll and assume a Quest; 70-08 makes each one safe. A missed reader would crash on a Personal Quest roll only when a reaction window is open.
12. **File size.** `turnManager.js` (804 lines), `botDriver.js` (379), `main.js` and `victoryChecker.js` are far over the 80-line guideline already. The plans add calls there and put new logic in new small files; they do not split the big files.
13. **Playwright.** `npm test` is vitest only. Each plan fixes the specs it can with a one-line change and lists the rest; about 15 specs touch a replaced rule. 70-09 collects the list for Phase 72 / 73.

## Not done here

- ROADMAP.md is not updated and nothing is committed (planning only).
- Card effects, "From Level 2" upgrades, Binti's cooldown, The Protector, Mosje Reborn ownership: later phases, per the context.
