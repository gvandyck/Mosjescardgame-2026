# Phase 71 Plan 13: Digital Mosjes B - Summary

FPS Coert fires on a 5 or 6 for Quests that roll Str or Tech, with a recorded Target; FPS West looks at the hand and may pay 20 MP to bottom one non-Personal-Quest card (guess game deleted).

Commit: 537969f

## Changes
- `fpsCoertHeadshot.js`: die >= 5; gate is `ctx.quest.rollTrait` in strength/technical; options skip fresh and Blensen!-shielded Mosjes; `markTargeted` on the pick before the 15 MP `loseMP(... 'ABILITY')`.
- New `fpsWestLookAndBottom.js` (ability function: reveal whole hand to owner, fires private hook `fpsWestBottom`) and `fpsWestBottomChoice.js` (`MOSJE_TRIGGERS.fpsWestBottom`: options "Leave it" (index -1) then each `opponentPickableHand` card; `payMpCost` 20, card to the end of the opponent deck, `drawFromEffect` 1 for the opponent; no pause when he can't pay 20 or nothing is pickable).
- `fpsWestGuess.js`, `fpsWestTacticalAnalysis.js` and `tests/abilities/fps-west-guess.test.ts` removed (`git rm`); registrations removed from `endOfTurn` / `cardPlayedFromHand` (now empty array).
- `mosjeAbilityRules.js`: FPS West has no inputs. `mosjes.js`: `synergyEffect: null` on `mosje_fps_west`.
- New `tests/abilities/starter-digital-mosjes-b.test.ts` (22 tests; 17 failed on the old code).

## Tests
`npm test`: 231 files, 3152 tests green. `ronald-kip-stacking` green (13). `node --check` clean on every changed src file.

## Old tests rewritten
`mosjes-deck2` (Coert block uses `rollTrait`, die 4 is the no-fire case; the FPS West holder-text block removed; registry row now checks `fpsWestBottom`), `hidden-info` (FPS West case uses the new ability), `synergy-2-0` (FPS pair removed from the five pairs; Quest-win test now pins "no extra MP").

## Judgement calls
- A Quest that rolls "best" does not count (call 9).
- Coert's hit stays a trigger: no reaction window (index risk 5); the Target is recorded and shields honoured.
- "Leave it" is `{label, index: -1}` so the bot's first-option default costs nothing. The 20 MP and draw 1 only happen when a card is bottomed (call 10).
- Old synergy line off via data (call 1); `questLogic.js` and `fpsWestRevealHand.js` left in place, dead through `isHolderTextActive`. `defaultAbilityInputs.js` still lists FPS West in `HAND_PEEK_ABILITIES` (harmless, no `oppHandCard` input uses it any more).
- The ability id/name "Tactical Analysis" stays in data (Phase 72).

## Left for later plans
Playwright card-library rows for FPS Coert/West (71-22) not run here.

## Questions
None.

## Self-Check: PASSED
