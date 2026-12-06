# Phase 71 Plan 01: Friend field, friend helpers, field Need kinds, guards - Summary

Every Mosje now has a `friend` string; four small helpers answer the friend forms of rules section 9; two Need kinds (`fieldMosjeType`, `fieldFriend`) are registered; the coverage guards follow the pending list. No existing card behaves differently.

## Changes
- `src/data/mosjes.js`: `friend` on all 35 Mosjes (after `tags`).
- `src/rules/friendRules.js`: `FRIEND_ALSO` (DJ 80/20 also Gandoe), `FRIEND_GROUPS` (FPS = FPS Coert, FPS West).
- `src/engine/friends/`: `getFriends`, `isFriend`, `friendSlotsOnField`, `pickFriendOnField` (only accepts one of its own options, T-71-01).
- `src/engine/needs/kinds/fieldMosjeType.js`, `fieldFriend.js`, registered in `needKinds.js`.
- `tests/helpers/registryPending.js`: the 17 card ids with no card-library row yet.
- Guards adjusted: `card-coverage`, `piecies-coverage`, `piecie-framework`, `starter-set-2-1` (no fixed 183/73/11/17 counts; pending list = only ids of the 17 new cards, each once; "pending or has a handler").

## Tests
New: `mosje-friends-2-1`, `friends`, `needs-field-kinds` (23 tests; seen failing first). `npm test`: 219 files, 2923 tests green. `ronald-kip-stacking`: 12 green. `node --check` clean.

## Friends given to non-starter Mosjes
Gandoe, The Destroyer: Gandoe. Alyssa, Fissa Fissa!: Alyssa. AZN Cless and Cless, The Teacher: Cless. Parkour West: West. Ming, The Predictor: Ming. Martin (Historian, Senor West, Precision Driver): Martin. Hacker: Hacker. Chris, The All-Rounder: Chris. Placeholder Tactician / Drainer / Amplifier: Placeholder. Jisca: Jisca. Tuk (Healer, Architect): Tuk. Binti Creator: Binti. Coert KasteLuck and Kast-elein: Coert.

## Deviations / judgement calls
- Guard row check also skips `disabled` cards (not only `REGISTRY_PENDING`), because 71-20/71-21 remove the rows of the archived cards and the guard must not then demand them. Registry entries may still name disabled cards.
- Count tests became sanity checks (non-empty kinds, pending lists name real cards; live + pending = all not-cut Piecies) since counts now come from the data.
- Martin, Senor West has friend Martin and tag WEST; "a West" via `isFriend` is true only for Parkour West and FPS West (friend field), not for Senor West. The plan text says "A West = FPS West in the starter set"; flag for later if Senor West should count.
- Need reasons follow the plan wording ("Needs a Physical Mosje"), not the "Needs: ..." style of older kinds.
- During the first test write one heredoc truncated `needs-field-kinds.test.ts`; fixed before implementation (all three test files had failed on the old code).

## Questions
None.

## Self-Check: PASSED
