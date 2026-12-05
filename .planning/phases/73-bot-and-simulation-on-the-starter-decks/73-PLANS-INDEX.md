# Phase 73: Bot and Simulation on the Starter Decks - plans index

Six plans, one sonnet executor at a time, in number order (02 and 03 do not share files and may run in parallel; do not, to keep the ordering simple). Every plan writes its unit tests first and sees them fail, keeps `npm test` and `tests/engine/ronald-kip-stacking.test.ts` green, runs the `node --check` list of CLAUDE.md, makes ONE commit `feat(73-0N): ...` and never pushes. Executors never run a browser, Playwright or `npm run test:sim`; the orchestrator runs the sim after plan 06. Context and verified findings: `73-CONTEXT.md`.

## Plans

| Plan | Wave | Goal | Files (src / tests) | Decisions |
|---|---|---|---|---|
| 73-01 | 1 | Personal Quest plan (keeper, phase, holds) as pure functions; best legal PQ by win chance; tuning numbers file | src/bot/strategy/{pqValues,getPersonalQuestPlan,personalQuestWinChance,choosePersonalQuest}.js; tests/bot/{pq-plan,no-hidden-info}.test.ts | CC-1, CC-4, CC-10 |
| 73-02 | 2 | Grow the keeper by Quests and gains, keep a Level 3 out of trades; starter deck profiles | src/bot/strategy/{keeperActionValue,scoreMosjeAction,pickOwnSlotByRole,botProfiles}.js; tests/bot/pq-grow.test.ts | CC-2, CC-3, CC-9 |
| 73-03 | 2 | Punto Banco played and called; Te Hard Gaan payer; FPS West pressed and bottomed sensibly | src/bot/strategy/{placeFit,choosePuntoBanco,pickCostMosje,chooseTriggerChoice,pickFpsWestBottom,shouldUseAbility,isUsefulActivation}.js, src/bot/{runBotPersonalQuest,botDriver}.js; tests/bot/{starter-new-cards,no-hidden-info}.test.ts | CC-6, CC-7, CC-8 |
| 73-04 | 3 | Hold what the Personal Quest names (Piecies, hand cards, Energy), play the needed Place first | src/bot/strategy/{piecieHoldSlots,pieciesHeldInHand,planPiecieActivations,choosePieciesToPlace,defaultAbilityInputs,choosePlaceToPlay}.js, src/bot/botDriver.js; tests/bot/{pq-ready,no-hidden-info}.test.ts | CC-5 |
| 73-05 | 4 | Measure seeded starter games (Level 3 reached, PQ rolled and won), one bounded tuning round, guard test, README | tests/bot/{starter-decks-bot-games,starter-pq-progress}.test.ts; src/bot/strategy/{pqValues.js,README.md} | CC-10, CC-11, CC-13 |
| 73-06 | 5 | Sim and U11 on the three starter decks; report with PQ counters and game length in turns and pairs; orchestrator run sheet | tests/ui/simulation/{sim-deck-matrix.spec,game-collector,aggregate-deck-stats,build-deck-matrix-markdown}.js, DECK-MATRIX-TESTPLAN.md; tests/sim/deck-matrix-report.test.ts; tests/ui/full-game-2.0.spec.js | CC-12 |

File overlap check: no file appears twice in one wave. `botDriver.js` is edited by 03 (wave 2) and 04 (wave 3); `tests/bot/no-hidden-info.test.ts` (one TRAP_TABLE line per new chooser) by 01, 03, 04 in three different waves; `pqValues.js` created in 01, tuned only in 05.

## Coverage
| Item | Plan |
|---|---|
| NBOT-01 bot plays towards a Personal Quest, no hidden-info cheating | 01, 02, 04, 05 (guard tests stay green in every plan) |
| NBOT-01 gear / new costs / new cards used well | 03, 04 |
| NBOT-02 starter 3x3 sim, 0 crashes, under 25% timeouts, win rates and length reported | 06 (run by the orchestrator), 05 (early numbers) |
| Roadmap criterion 1: wins some by Personal Quest | 02, 04 (behaviour), 05 (seeded evidence), orchestrator sim (final evidence) |
| Browser red `full-game-2.0` U11 | 06 (moves to starter decks) + the PQ push; the orchestrator runs it |
| Already fixed, not planned | Ctrl+S / Kladje tags (71-26), `questNeeds`/Zwoele Ming ease (71-26) |
| Left out on purpose | `turn-flow-2-0` E11, booster cards, engine changes |

## Risks
1. **Bot still does not reach Level 3** (probe baseline: none in 6 games). Mitigation: plan 02 has a measured fallback (weights), plan 05 has 3 bounded tuning rounds and records the diagnosis; if still short, the orchestrator decides a follow-up (CC-11 levers) before spending 50 minutes on the sim.
2. **Games get longer, not shorter** (a Level 3 keeper that "does nothing"). Mitigation: it still finishes Mosjes and takes safe Quests; the seeded games must finish within 200 turns; revert rule in 05.
3. **Holds starve the economy** (CC-5). Only active at Level 3 / Level 2 with 60+ MP; scenario test shows no hold below.
4. **Hidden-information guard**: every new chooser starts with `asBotView`; the TRAP_TABLE scan fails loudly if one is forgotten. `botDriver.js` is scanned by `no-hidden-info-driver.test.ts`: edits only read `players[botPlayerId]`.
5. **Unit of "rounds"**: the sim's 80 "rounds" are 80 single turns (40 per player); the "30 vs 15" comparison with the desk sim mixes units. Plan 06 reports both; the cap is unchanged on purpose (D-26 gate semantics).
6. **Sim contention**: the sim and any other Playwright run share port 5500; the orchestrator runs the sim alone, after 72.1 browser work is idle.
7. **Seeded-test fragility**: the guard in 05 uses fixed seeds and measured thresholds; any later bot change can move them (README tells the next editor to re-measure).
8. **Win chance of the Personal Quest itself is low** for some cards (for example 1 six needed with 2 dice); a miss costs the Needs/Pay cards and reshuffles the PQ. Accepted (CC-4); win rate by deck will show it.

## Calls for Gandalf (all "CC", for his review; add the important ones to `rules.md` s15 at the end)
- CC-1 The keeper is the own Mosje that matches the type of a Personal Quest in the bot's hand.
- CC-2 A growing keeper prefers Quests (x1.5) and ordinary attacks count half; finishing blows (a Mosje loses a Level or leaves the field) count in full.
- CC-3 A Level 3 keeper that cannot attempt yet only finishes Mosjes or takes safe Quests; MP gains go to it first.
- CC-4 The bot attempts a legal Personal Quest every time (best win chance first); a miss costs the named cards, accepted.
- CC-5 Near or at Level 3 the bot keeps Piecies, hand cards, Energy and the Place that the held Personal Quest names, and plays that Place before the attempt.
- CC-6 Punto Banco is a Place the bot plays when nothing better fits; it calls 'punto' on a Personal Quest roll (1 spare Energy) and on a Quest under 85% chance (2 spare Energy).
- CC-7 Te Hard Gaan and Ronalds Fles Fireman are paid by a Mosje that can attack, never the Level 3 keeper.
- CC-8 FPS West is pressed only with 45+ MP, 2 spare Energy and 2+ cards in the opponent's hand, and bottoms a Snelle if it sees one.
- CC-9 Bot profiles for the three starter decks (Physical aggressive, Digital and Creative balanced).
- CC-10 All tuning numbers live in `src/bot/strategy/pqValues.js`.
- CC-11 Game length is measured first; no extra "end faster" rule; caps (80 turns, 120 s) unchanged.
- CC-12 Sim and U11 use the three starter decks; the Example Decks stay as data.
- CC-13 Executors never touch the browser or the sim.
- Open card-text question (not a bot call): Charge! says "31+ MP" but MP is a multiple of 5 (acts as 35).
