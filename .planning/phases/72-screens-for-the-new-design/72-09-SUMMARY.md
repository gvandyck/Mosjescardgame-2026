# Phase 72 Plan 09: Log, modals and animations in words Summary

The battle log, float texts, ability chip, quest badge, dice modal, target modal, copy button and the `main.js` log lines read in words; a source-scan guard keeps emoji out of `src/ui` and `src/main.js`.

## Changes
- `logRenderer`: no icon prefix; row text, `entries` and `asText()` are the plain message; row gets `data-log-type`; still `textContent` (T-72-14, unit-tested).
- `board.css`: 3px left border per log type; new `attack` and `win` colours.
- `actionAnimations`: "-N MP", "Immune", "Protected", "Returned to hand", "Draw N", "Activated", chip shows the name only, badge "Success" / "Failed", gain icon helper removed (quest / passive keep their sub labels), deck-out banner title without the glyph entity.
- `modalManager`: "Roll dice", empty burst spans, "Success!" / "Failed!", "Je Weet Niet: reroll", "Skiffa reroll (n left)", "Continue", target "Select target" and "(protected)", quest headings are the plain name.
- `rewardOverlay` "Copied"; `main.js` win line, deck-out line (per plan), Lucky Coin "Tails" / "Heads", "-N Damage" pill.
- Guard `tests/ui/no-glyphs-in-ui-2-1.test.ts` (4 tests: tokenizer scan of string literals, allow list, logRenderer plain rows, markup stays text).
- Spec `tests/ui/log-and-modals-words.spec.js` (2 tests).

## Tests
- Red first: the vitest log tests and the Playwright spec (src reverted by patch, seen failing on the old glyphs), then green.
- `npm test`: 253 files / 3460 tests green. ronald-kip-stacking 13/13. `node --check` clean on all changed src files and the CLAUDE.md UI list.
- Playwright headless 1920x1080 (temp config deleted): log-and-modals-words 2/2, smoke, attack-and-quest-2-0, snelle-reaction all green (smoke log-growth tests did not fail this run), attack-action 10/10, energy-pool 6/6, notification-rows 3/3 after update. `game-over-2-0.spec.js`: D-20 and D-21 red (deck id EXAMPLE_TAKSEN vs STARTER_PHYSICAL), the known one for 72-14; the rest of the file passes.

## Screenshot
`C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-09-log-in-words.png`: board with the Battle Log open showing an attack and a Quest line with coloured left borders, and a +25 float.

## Judgement calls
- CC-10: the trophy and skull in `getGameOverHeadline.js` stay (allow list). The "How to Win" trophy in the static topbar HTML is outside `src/` and stays too.
- Arrows are in the guard's range, so the energy hover preview now reads "3/6 to 2/6" (was an arrow) and the dice "Continue" lost its arrow. Specs `attack-action`, `energy-pool` updated.
- `cards/notification-rows.spec.js` pinned the star / heart / sparkle icons: rewritten to assert "+10 MP" with the "Quest reward" and "Passive" sub labels and no icon.
- Guard allow list: `getGameOverHeadline.js`, `cardTiersDemo.js`, `cardEditor/`, `cardAudit.js`.
- `smoke.spec.js` needed no edit (it only counts rows).

## Deviations
None beyond the spec updates above.
