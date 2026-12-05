---
phase: 70-rules-engine-update
plan: 04
requirements: [NRULE-06]
---

# Phase 70 Plan 04: Attachments

## What changed
- Data: `attach: true` on `piecie_dumbbells`, `piecie_rugbybal`, `piecie_koksmes`, `piecie_hawaiishirt` (case-sensitive grep for `Attach` found exactly these four; no Snelle). `syncStarterSet.mjs` only patches the listed fields on existing cards (`patchCard`), so the flag survives a re-run (read, not run).
- New `src/engine/attachments/`: `attachRules`, `getMaxAttachments`, `attachToMosje`, `dropAttachments`, `getReadyPiecies`, `attachStep`, plus `withAttach` (extra file, see calls).
- `createMosjeSlot`: `attachments: []`.
- `runPiecieEffect`: for `cardDef.attach` the effect is wrapped by `withAttach` (attach step with pauses, then the card's own effect if it exists; unknown effectId still only warns).
- `piecieActivationGate`: new reason "Attach needs one of your Mosjes on the field" (no existing gate covered it), checked before Energy.
- `activatePiecieFree`: no `returnTo` step for an Attach card.
- Leaving the field: `dropAttachments` in `markMosjeDefeated` (only on the real pile branch, not Shield / Not Today!), `returnMosjeToHand`, `callMosjeBackToWelloe`.

## "Ready Piecie" sites
No existing engine code counts or pays a ready Piecie by tag or by name. `questCosts`, `legalCostChoices`, `chooseQuestCostChoice` pay "a ready Piecie" by slot index (any tag), `dingetjeForTrait` / `dingetjeAsKatje` use the Dingetje by name in a slot: all left alone (not tag-based, attached cards are not a valid Dingetje/Quest cost target). Tag-based "ready gear" only exists in Personal Quest text (70-06), which will use `getReadyPiecies`.

## Tests
`npm test`: 203 files, 2721 tests green (base 201 / 2699). `ronald-kip-stacking`: 12 green. `node --check` clean on every changed src file and the CLAUDE.md list. New: `tests/engine/attachments.test.ts` (19), `tests/data/attach-flags-2-1.test.ts` (3); both failed before the implementation (missing imports / no flag). No old test needed a rewrite (`mosje-slot-factory` and the tile test pass unchanged). No browser run.

## Judgement calls
- `withAttach.js` is an extra file so `runPiecieEffect` stays small; `attachStep` returns `{ state, needChoice }` / `{ state, attachedTo }`.
- Replace question uses choiceKind `attachedCard`, options `{ label, attachIndex }`; the Mosje question is `ownMosje` with `{ label, slotIndex }`. The bot takes the first option, which is the oldest attachment.
- Dubbele Temminks ("double") is consumed but does not double an Attach activation (a second run would attach the same card twice). Phase 71 can revisit if the card's own effect should double.
- Attached cards are not tied to `ctx.attachedTo` on the Mosje beyond the activation; Phase 71 reads the slot's `attachments`.
- A free activation that pauses on the attach question has already left the hand; it ends on the Mosje after the answer.

## Notes for later
- `piecie_dumbbells` is still in `GIVES_MP_PIECIES` (legacy), so Jeffrey blocks it, and `piecieTargets.js` still has a legacy `own_slot_index` target for it. Both are stale for the 2.1 text (+1 die); Phase 71 should clear them.
- Attachments are not shown on the board (Phase 72).

## Questions for Gandalf
None.
