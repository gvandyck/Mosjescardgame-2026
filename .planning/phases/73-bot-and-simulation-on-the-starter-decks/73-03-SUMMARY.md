# Phase 73 Plan 03 Summary

Punto Banco played (placeFit 8) and called (choosePuntoBanco, wired into botDriver Quest and Personal Quest rolls); Power cards with an MP price (Te Hard Gaan, Ronalds Fles Fireman) paid by an attacking non-keeper (attackingPayers); FPS West gated and its pause bottoms a Snelle.

Tests: npm test 276 files / 3732 tests green; ronald-kip-stacking 13/13 green; starter-decks-bot-games 9/9, 0 refused.
Seeded evidence: Punto Banco was played as a Place in DIGITAL v CREATIVE seed 0x71B1 (no call that game); not dealt in the other 8 probe games.

## Judgement calls
- New helper file attackingPayers.js (one function) shared by pickCostMosje and isUsefulActivation; added to TRAP_TABLE with choosePuntoBanco and pickFpsWestBottom.
- choosePuntoBanco gives no call for coin_flip Quests (extra dice do nothing there) or any band missing from QUEST_NEEDS, besides trained.
- Non-Power cost cards (Blikje Monsteros): richest Mosje, but the Level 3 keeper (phase ready) is spared when another option exists.
- "Keeper" for CC-7/CC-8 means plan.phase === 'ready' (Level 3 keeper), as in the plan.
- Payer order: Power desc, then MP desc. The existing 71-26 cost_mosje assertion passed unchanged; no assertion was changed.
- pickFpsWestBottom falls back to the "Leave it" option, then options[0].
- Tests started red because the new modules did not exist (suite failed to load), then went green.
- Edits touched only the files in the plan plus the new attackingPayers.js.
