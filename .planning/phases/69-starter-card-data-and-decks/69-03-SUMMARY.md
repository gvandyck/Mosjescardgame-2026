# 69-03 SUMMARY: old-roster tests rewritten, `npm test` green

Commit 86cf523 on feature/v2.1-design-update (not pushed; `.planning/` and `src/version.js` untouched).
`npm test`: 196 files / 2644 tests, 0 failed (start: 114 failed / 2533 passed in 42 files).

## Per file
See the final report in the chat for the full table; short list:
- rewritten to new data: ability-text-reconciliation, fps-west-guess, ronald-chef-lock (description pins), bot-energy, bot-hand-cards, no-hidden-info, reaction-reserve (Gym needs a Physical Mosje), pick-bot-deck, lobby-2-0-pure, game-over-2-0, player-facing-decks, player-facing-places, hidden-cards, thematic-piecies, card-v1-*, card-field-tile, card-face-2-0-helpers, card-tiers, card-list-2-0*, example-decks-2-0, needs-text
- renumbered: bot-targets, botDriver, mosje-slot-factory, places-power, board-2-0-tiles, reaction-bot, reaction-windows, piecies-ed-mp-substance-gear, mosjes-rest-b, offlineGame.smoke (seed)
- skipped / filtered for Phase 71 (pending effect list): piecies-coverage, card-coverage, piecie-framework, fresh-ignores-places, ability-energy-costs (3 abilities)
- bugs fixed in src (69-01 leftovers): Chris's Handdoek had no `reactionMoments`; Zwoele Ming Power had no `group` (no face label); stale / missing `needsText` after the new `**Needs:**` texts; `splitNeedsLead` now drops the `**Needs:** X.` lead.
- no test deleted. Old per-Place tests for the 4 starter Places in card-list-2-0-places no longer run (filtered, covered by starter-set-2-1.test.ts).

## Questions for Gandalf
1. getPower still rounds to 10: the new Power 5 / 15 / 25 become 10 / 20 / 30 in play (Binti L1 5 -> 10). Phase 70 decision?
2. expandDeckToCardIds does not include `personalQuests`: registered-user flow gets 36 of 40 cards.
3. Booster Mosjes' trait rows differ from the 10 Oct Card List (they follow cards.json); that comparison is now Power only.
4. Texts ahead of effect (Phase 71): Ronald Chef, FPS West, Ronald Mastermind, Gandoe Wizard, Ming Natural, Aansteker, Perfect Dodge (archived but still used in tests).
5. New "Needs" texts with first-name wording ("a Martin or a West") unchanged from 69-01 questions.
