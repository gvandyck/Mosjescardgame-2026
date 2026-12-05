---
phase: 71-starter-card-effects
plan: 18
requirements: [SEFX-02]
---

# Phase 71 Plan 18: Places B Summary

Youri's Woonkamer and Punto Banco are built; `PENDING_STARTER_EFFECTS` is now empty.

## Changes
- Youri's Woonkamer: `yourisWoonkamerDraw.js` as an after-activation step; `placedThisTurn` added to the `after` snapshot in `resolvePiecieActivation` and passed on in `afterPiecieEffect`. Once per turn via `player.yourisWoonkamerTurn`.
- Punto Banco: `applyPuntoBanco.js`; roll option `puntoBanco` in both `rollCore` functions (Quest and Personal Quest), result on `pending.puntoBanco` (`call`, `punto`, `banco`, `result`).
- UI: `askPuntoBanco.js` (existing option modal: No / Call Punto / Call Banco), called right before the roll in `runQuestFlow` and `runPersonalQuestFlow`. Bot passes nothing.
- `placeEffects.js`: both ids resolved elsewhere. `pendingStarterEffects.js`: empty list.

## Tests
New `tests/engine/starter-places-b.test.ts` (26 tests; red first: the file could not load, then the Punto Banco once-per-turn case). `fresh-ignores-places.test.ts` now 25 Places, both in PLAYER_LEVEL. `npm test`: 236 files, 3270 tests green. `ronald-kip-stacking` 13 green. `node --check` clean on every changed src file.

## Judgement calls
- Punto Banco is skipped on a "trained" Quest (no roll happens).
- Personal Quest dice: base count plus 2, clamped to 6 afterwards (same result as clamping the sum); `getPersonalQuestDice` untouched.
- Turn stamp is `turnNumber` (per player turn); a forged call value is ignored.
- Youri's Woonkamer counts a Youri by `friendSlotsOnField` (a fresh Youri also counts); not fresh-gated, as the draw changes no Mosje.
- Activation through a paused Piecie effect carries the same `after` snapshot, so `placedThisTurn` survives a pause.

## Notes for 71-23
Registry rows for Youri's Woonkamer and Punto Banco in `tests/ui/cards/place-registry-2-0.js` need the 2.1 text; Punto Banco needs a modal answer in the browser spec. Not run here.

## Questions
None.

## Self-Check: PASSED
