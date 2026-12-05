# Sim fix: seed 64809 (CV-vs-CV game 9/10) engine-refused

Reproduced in the browser (deterministic). Refused call: resolveReaction, cardId snelle_drain_reversal, error "This Mosje is sideways".
Cause: the bot legally played Drain Reversal against a held opponent Mosje ability; its fixed 10 MP loss sent the acting Mosje sideways, and the replay of the held mosjeAbility was refused by useMosjeAbility. Engine at fault (a held attack already fizzles in this case, Drain Reversal ruling 2026-10-18; the held ability did not).
Fix: src/engine/reactions/resolveReaction.js replay: a held mosjeAbility whose Mosje can no longer act fizzles (ok). Test: tests/bot/held-ability-fizzle.test.ts (failed first).
After: single game finishes (20 rounds), 0 refused. npm test 243 files / 3364 tests green; ronald-kip-stacking 13 green.
