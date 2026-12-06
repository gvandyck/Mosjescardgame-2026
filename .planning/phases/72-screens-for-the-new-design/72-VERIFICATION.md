---
phase: 72-screens-for-the-new-design
verified: 2026-11-21
status: human_needed
score: 5/6 requirements verified, 1 roadmap criterion waived by Gandalf (needs sign-off)
gaps: []
human_verification:
  - test: "Roadmap SC4: Gandalf has seen and chosen options (mockups) before the build"
    expected: "Gandalf accepts the 17 per-plan 1920x1080 screenshots (.planning/phases/72-screens-for-the-new-design/shots/, 15 files) as the review point"
    why_human: "72-CONTEXT.md line 3: Gandalf said 'don't ask me anything, assume'; no mockup round happened. Deviation from the literal criterion."
---

# Phase 72 Verification (read-only code review, HEAD aaddf25)

Method: read code and specs; test runs taken from the brief (npm test 262/3537 green, card library 511/512 with only hand-animation-perf red, sweep spec 7/7). Not re-run.

| Req | Verdict | Evidence |
|---|---|---|
| NUI-01 PQ face, tap-play, reason | VERIFIED | `src/ui/cardV1/buildCardV1.js:23` registers PERSONAL_QUEST -> `buildPersonalQuestSpecV1.js` + `getPersonalQuestBlocks.js` (Needs/Pay/Roll). Detail branch `src/ui/modalManager.js:485`. Play button in `handRenderer.js:76`; reason via `src/ui/personalQuests/getPersonalQuestPlayState.js` and `buildPersonalQuestMosjeOptions.js` (engine `getPersonalQuestOptions` sentences, no reimplementation). Spec `tests/ui/screens-2-1-sweep.spec.js:60`. |
| NUI-02 attachments readable | VERIFIED | `boardRenderer.js:440-445` chip row via `board/getAttachmentRows.js`, `toMosjeTileCards.js` passes attachments; detail `modals/buildAttachmentSection.js`; `hoverZoom.js`. Sweep `:91`. |
| NUI-03 attack preview | VERIFIED | `board/buildAttackBreakdown.js:15-16` Triangle +N and Resilient -N lines, wired in `buildStripMode.js:8,17`. Sweep `:106` asserts the total equals the Confirm cost. |
| NUI-04 all-text faces | VERIFIED | grep of `src/ui` and `main.js` finds no `HOLD`/`mosje-card--hold`; "Graveyard" hits are only the internal `graveyardUtils` import names (not player text). Guards `tests/ui/no-glyphs-in-ui-2-1.test.ts`, old-rule wording guard, sweep `:131`. One documented exception: die symbols in a PQ's printed Roll line (card text). |
| NUI-05 lobby, starting pick, game over | VERIFIED | `ui/lobby/buildDeckTileListsHtml.js`, `getDeckTileLists.js`; starting Mosje passed through `main.js:1261-1263`; `ui/gameOver/getWinningQuestInfo.js`, `buildWinningQuestHtml.js`, `buildRewardOverlayHtml.js:50-53` render card, Mosje, dice from `state.winningQuest`. Sweep `:165`. |
| NUI-06 1920x1080 | VERIFIED | Sweep `:190` (no horizontal scroll on lobby, board, game over); all specs run at 1920x1080 headless. |

## Roadmap criteria
1. PQ face + tap + reason: VERIFIED. 2. Attachments + attack preview: VERIFIED. 3. All-text faces, three decks, game over names PQ: VERIFIED.
4. "Gandalf has seen and chosen options (mockups) before the build": NOT MET literally. Waived in 72-CONTEXT.md (Gandalf asked for no questions); replaced by per-plan screenshots. Marked human sign-off, not a code gap.

## Anti-patterns
No TBD/FIXME/XXX in `src/ui` or `src/main.js`. Dead code from 71 verification removed in 72-16.

## Notes (non-blocking)
- `hand-animation-perf` stays red (accepted Phase 62 gap); `full-game-2.0` U11 timeout and the bot answering FPS West with "Leave it" go to Phase 73.
- Shots dir holds 15 PNGs (plans 03 and 16 have none by design).

## Overall: PASS on code (NUI-01..06 delivered); phase status human_needed only for SC4 sign-off by Gandalf.
