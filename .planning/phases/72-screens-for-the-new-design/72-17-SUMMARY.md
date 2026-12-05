---
phase: 72-screens-for-the-new-design
plan: 17
requirements: [NUI-01, NUI-02, NUI-03, NUI-04, NUI-05, NUI-06]
commit: aaddf25
---

# Phase 72 Plan 17: Final sweep of the card-face specs and the Phase 72 screens

Commit `aaddf25` (`test(72-17): final sweep of the card-face specs and the Phase 72 screens`). Headless Playwright, 1920x1080, one worker, temp config (deleted).

## Results

| Check | Result |
|---|---|
| `npm test` | 262 files / 3537 tests green (base was 261 / 3528) |
| `ronald-kip-stacking` | 13/13 green |
| `node --check` | clean on `src/main.js`, the CLAUDE.md UI list, `pauseTitle.js`, `settlePendingChoice.js` |
| Face specs (card-faces-*, cardv1-*, card-text-fits, personal-quest-cards-2-1, field-tile-no-overlap, field-facedown-size, no-card-flicker, notification-rows) | first run 87 passed, 1 failed (`cardv1-quest` field tile, class a). After the fix: green (cardv1-quest 9/9 in the re-run) |
| Sweep spec `screens-2-1-sweep` | 7/7 green |
| Extra duties batch (board-layout-2.0, slot-tiles, hover-dock, tap-only-turn, onboarding-starter-deck, active-deck-lobby, hidden-info, cinema/modal-preview) + sweep + cardv1-quest | first run of the batch: 25 passed, 4 failed. Final: all green (last combined run 39 passed, 1 failed = tap-only-turn flake, then fixed, 10 loaded runs green) |
| Full `tests/ui/cards` | 512 tests: 511 passed, 1 failed = `hand-animation-perf` (accepted Phase 62 gap) |

First-run red list (before any repair, Task 1): `cardv1-quest.spec.js:136` (asserted 2 fail pips; 72-15 removed them).

## Changed assertions (every one, with its source of truth)

- `cards/cardv1-quest.spec.js`: the Quest tile zones are need / WIN / LOSE; "pips" no longer required and the spec now asserts there is NO pips zone (72-15 removed the fail pips). Source: 72-15 summary and `old-rule-wording-2-1` guard.
- `board-layout-2.0.spec.js` D-21 c/d: the second badge on the stage is now a sideways Mosje ("SKIPS TURN", `sideways: true`) because the PROTECTED badge is gone in 2.1; FRESH stays. (Partial work from the killed executor, reviewed, kept.)
- `slot-tiles.spec.js` 64.1-03: the free-to-play 1-cost Snelle was `snelle_jensen`; Jensen! now needs a Piecie/Snelle target. Replaced by `snelle_ff_haaltje_nemen` ("Draw 1.", cost 2, no play condition) in the data; comments updated.
- `hover-dock.spec.js`: Bowie & Stormey text is two sentences in Phase 71; the spec now expects one paragraph per sentence of `card.description` (derived from the data) and at least 2.
- `tap-only-turn.spec.js`: Broodje Doner is "+10 Power until the end of your next turn" now (not +35 MP). Asserts +10 Power through `getMosjePower` and that MP is unchanged. Plus the flake fix below.
- `onboarding-starter-deck.spec.js`, `active-deck-lobby.spec.js`: ids and names are the starter decks (STARTER_PHYSICAL/DIGITAL/CREATIVE, names Physical/Digital); hidden decks list (PHYSICAL_FORCE ... EXAMPLE_*) asserted absent.
- `hidden-info.spec.js`:
  - b: Stookerino 2.1 card text: "opponent discards 1 card of their choice. With a Binti on your field: look at their hand first." Now b = with a Binti on the field the human gets the read-only reveal of the bot hand, `revealed.player_1` only; b2 = without a Binti no reveal and the bot still discards 1.
  - c: Strategic Insight is gone (Ronald is passive). Replaced by FPS West ("look at your opponent's hand. Then you can have this Mosje lose 20 MP; put 1 card ... on the bottom of their deck. They draw 1."): bot uses it, the human sees no reveal modal, only `revealed.player_2` holds the human hand; the bot's default answer is "Leave it" (first option, a Phase 73 strategy matter), so nothing public changes and MP stays 40.
- `cinema/modal-preview.spec.js`: root cause of "body intercepts pointer events": the hand is sunk on hover devices (`styles/card-v1.css`), and in Card frame v1 a tap on a playable hand card PLAYS it (only a Personal Quest opens detail from the hand). Not a game defect. Rewritten: Mosje detail from the Welloe pile row, Piecie/Snelle/Place from the discard pile rows, Personal Quest from the hand (hover first, as a player does). Screens still saved as `tests/ui/screenshots/modal-*.png`.
- `screens-2-1-sweep.spec.js` NUI-04: the glyph regex is the same as `no-glyphs-in-ui-2-1.test.ts`. The die symbols in a Personal Quest's printed Roll line (`rollText`, from `cards.json`) are card text, not screen chrome; those printed lines (taken from `PERSONAL_QUESTS`) are cut out before the check, everything else must be glyph-free. This is the only glyph exception.

## Source changes (`src/`)

- New `src/ui/actions/pauseTitle.js` (kept from the partial work, wording fixed) and `settlePendingChoice.js` uses it: pause title by key (wizard_pick "Take 1 of the top 3 cards", fps_west_bottom, ming_activate, binti_discard_card, stook_discard, attach_mosje, attach_replace, cost_mosje), else the pause's own prompt, else by kind of choice, never the bare "Choose". Fixed the string "discard pile" (72-15 wording guard) to "Choose one of your discarded cards". `tests/ui/pause-titles-2-1.test.ts` 13 tests.
- `src/main.js`: test hook `botUseAbility` now calls `settleLocalMosjePauses()` at the end (test mode only), so a pause the bot's ability opens (FPS West bottom pick) is answered by the bot and not left hanging.
- No real game defect was found in the extra duties.

## Class (c) / left alone

- `full-game-2.0` U11 (passive bot game timeout): Phase 73, not run, not touched.
- `hand-animation-perf` (Phase 62): accepted red in the card library run.
- tap-only-turn flake (found and fixed): ~1 in 8 loaded runs failed at the final poll with "reaction pending (r2-player_2-activatePiecie), active player_2". Cause: after the first "No reaction" the bot resumes its turn (`playBotSteps` -> `driveBotTurnSteps`) and may activate a Piecie left on its field from step 5, which opens a second Reaction window. The stage now clears the bot's Piecie slots before the bot attack; the poll's message names the pending reaction. 10 runs under CPU load green afterwards.
- Bot behaviour worth a look in Phase 73: the bot answers FPS West's optional pick with "Leave it" (first option).

## Judgement calls

- The sweep spec is a verification spec: no red phase. Proof it can fail: temporarily changed `'= 25 before card effects'` to 26 in the NUI-03 test, got `Expected "= 26..." Received "= 25..."`, restored.
- pause-titles-2-1.test.ts came from the killed executor; its import of the new file makes it red without `pauseTitle.js`; kept.
- Final screenshot opens the Battle Log popover (`#btn-toggle-log`) so the log is in the shot; the hand is sunk by design so only the top of the cards shows.

## Screenshots under `shots/`

`72-01-card-options.png`, `72-02-personal-quest-faces.png`, `72-04-personal-quest-detail.png`, `72-05-attachments.png`, `72-06-timed-tags.png`, `72-07-attack-preview.png`, `72-08-all-text-faces.png`, `72-09-log-in-words.png`, `72-10-ability-banner.png`, `72-11-wizard-top-3.png`, `72-12-lobby-decks.png`, `72-13-starting-mosje.png`, `72-14-game-over.png`, `72-15-old-rules-gone.png`, and this plan's `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-17-final-board.png`.

## Self-Check: PASSED
Commit aaddf25 exists; `tests/ui/screens-2-1-sweep.spec.js`, `src/ui/actions/pauseTitle.js`, the SUMMARY and the screenshot exist; temp config `pw-72-17.tmp.config.js` deleted; `pw-board.tmp.config.js` and `pw-65-10.tmp.config.js` untouched.
