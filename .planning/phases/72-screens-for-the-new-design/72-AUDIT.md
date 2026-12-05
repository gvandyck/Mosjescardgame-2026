# Phase 72: UI audit before planning

Read-only look at `src/ui/`, `src/main.js` and the engine reads the screens need, on branch `feature/v2.1-design-update` (HEAD 3997cef). Nothing was edited. `/_archive/` was not read.

## Headline

Phase 70 and 71 already gave the game the engine side of everything NUI asks for, and a first working UI for three of them: the Personal Quest **Play flow** (hand button, tray chip, Mosje pick with the engine's reasons, roll, win line), the **attack number** (`previewAttack` feeds the status-strip line) and the **three-deck lobby** (only the three starter decks are player-facing). What is missing is almost all of the *presentation*:

- A Personal Quest has **no card face**: type `PERSONAL_QUEST` is not in `SPEC_BUILDERS` (`src/ui/cardV1/buildCardV1.js`), so `renderCard` falls back to the old unified template (`uc-text` with `personalQuestText()`, a 69 stopgap).
- **Attachments are invisible**: `slot.attachments` is read by no UI file (only `pickPersonalQuestChoice`). `toMosjeTileCards` does not even pass it on.
- **Timed effects are invisible**: `state.timedEffects`, `player.questDiceGrants` (Ronald's die mark) and `state.blensenShield` are not drawn anywhere.
- The attack preview is **one line, no breakdown** (no triangle line, no Resilient line, no "card effects can change this", no Power 0 or fresh-target sentence beyond the toast).
- **Glyphs and emoji are everywhere** outside the faces (log icons, dice modal, animations, detail view, pack overlay) and two face builders still print the dead rule: `LVL 3 · HOLD`.
- The hold-Level-3 rule is still **drawn**: status strip "wins at the start of their next turn" (`pickStatusMessage.js`), the gold `mosje-card--hold` glow (`boardRenderer.js:438`), the chip text.
- The new pauses (Wizard, FPS West, Ming, Binti, deck searches, Schetsboek, attach replace) all go through `modal.showOptionSelect` with **name-only rows**; several engine options carry no `cardId` (Wizard, FPS West, attach replace).
- The lobby tile shows name and description only (no five Mosjes, no four Personal Quests) and **there is no starting-Mosje pick**: `pickStartingMosje` returns a random Mosje when the deck has no `startingMosje`.
- The game-over screen is generic: it names the Personal Quest in a sentence (`describeWin`, 70-09) but shows no card, no Mosje level/MP, no dice; its "Quests won x/y" row ignores Personal Quest attempts (a 70 ruling says they are not Quest stats, and nothing counts them).

## NUI requirements

| Req | Exists | Where | Missing |
|---|---|---|---|
| NUI-01 PQ face + tap-play + reason | Play button on hand card (70-09), tray chip "Personal Quest" with engine reason, Mosje pick with disabled rows + reason, `canAttemptPersonalQuest` reasons, `getPersonalQuestOptions` | `ui/handRenderer.js:75,160`, `ui/board/getMosjeTrayActions.js`, `ui/actions/runPersonalQuestFlow.js`, `engine/personalQuests/*` | Card face (Needs / Pay / Roll blocks); detail view for a Personal Quest (`showCardPreview` has no PERSONAL_QUEST branch and shows no Play button); reason on the hand card / detail; Mosje pick as cards; dice shown as dice (a plain "Continue" modal now); fail log naming what was discarded |
| NUI-02 attachments readable | Engine: `slot.attachments`, `getMaxAttachments`, Attach pause with `attach_replace` | `engine/attachments/*` | Chip row on the tile, chip tap to detail, "Attachments 2 / 2" in the Mosje detail and hover dock, replace pause with faces; timed-effect tags |
| NUI-03 attack preview | `previewAttack` (base, triangleBonus, resilientReduction, final), one-line strip text with final number, Confirm / Cancel | `engine/attack/previewAttack.js`, `ui/board/buildAttackPreview.js`, `buildStripMode.js`, `renderStatusStrip.js` | Breakdown lines, "card effects can change this", "Can't attack (Power 0)", "Protected until its owner's next turn" (modal path says "Fresh - safe") |
| NUI-04 all-text faces, new names | Mosje faces use Str/Tech/Art/Soc/Men/Res and Power rows; Piecie/Snelle/Place faces are text | `ui/cardV1/*` | `LVL 3 · HOLD` (x2), Quest Rolls line prints "Strength / Technical / Mental..." (long names), emoji and glyphs in detail view / hand title / place banner / pack overlay / log / dice modal / animations, activation banner shows the clause before the first colon, stale `abilityName` strings |
| NUI-05 lobby + game over | Lobby: only the 3 starter decks (`getPlayerFacingDecks`), tiles with name + description. Game over: `describeWin` PQ sentence, `data-win-reason`, headline, stats, log | `data/playerFacingDecks.js`, `ui/lobby/*`, `ui/rewardOverlay.js`, `ui/gameOver/*`, `main.js:846` | Tile content (5 Mosjes, 4 PQs, theme line); starting-Mosje pick; winning-card face, Mosje level/MP, dice, knockout "who"; PQ attempts counted separately |
| NUI-06 1920x1080 | All Playwright specs already run at 1920x1080 headless | `playwright.config.js`, `tests/ui/*` | Nothing to build; each plan proves it with a screenshot |

## Decisions D-01..D-17: state of the code

| D | What exists | Files | Missing |
|---|---|---|---|
| D-01 PQ face | Data has `needsText`, `payText`, `rollText` (strings) and structured `needs`/`pay`/`roll`; `mosjeType`, `rarity` (stars). Frame tier from `getFrameTier` (stars, so tier 1-5) | `data/personalQuests.js`, `data/getFrameTier.js` | Spec builder, Needs / Pay / Roll labelled blocks, face for hand / detail / deck-builder preview / game over. Note: the context says "`needs` / `pay` / `roll` strings"; in the data the *strings* are `needsText` / `payText` / `rollText` (`needs`/`pay`/`roll` are the structured data). The plan uses the `...Text` strings. Roll text prints the die glyph (kept, D-10) |
| D-02 Play by tap | Hand Play button works (70-09); for card-v1 faces the button is hidden and a tap clicks it, so a v1 PQ tap would play at once | `handRenderer.js:96-100` | Tap opens detail with a Play button; Mosje pick as card faces; grey rows with reason |
| D-03 reasons | `canAttemptPersonalQuest` returns one plain sentence, in the order the context wants | `engine/personalQuests/canAttemptPersonalQuest.js` | Showing it on the detail view and as title of the disabled Play button; a card-level reason when there are several Mosjes (none exists) |
| D-04 roll result | Info modal "Personal Quest succeeded / failed: dice 4, 5" and a log line | `runPersonalQuestFlow.js` | No dice animation exists for the flows (`showDiceRoll` in `modalManager.js` rolls its own die and is not used by Quest or PQ flows): see CC-2. Fail log naming what was discarded |
| D-05 chips on tile | `tile-badges` pills exist (Fresh, Skips turn, Acted) | `ui/board/getTileBadges.js`, `buildTileBadges.js` | Whole chip component and the attachment row |
| D-06 detail list | `showCardPreview` (modal) and the hover dock (`hoverZoom.js`, reads `data-cv1-*` hooks only) build detail for a Mosje | `modalManager.js:436`, `hoverZoom.js`, `cardV1/buildCardPanel.js` | Attachment section and "Attachments n / max"; replace pause shows names only (`attachStep.js` options `{label, attachIndex}`) |
| D-07 timed tags | Engine stores `state.timedEffects` (`power`, `noLevelDrop`), `questDiceGrants`, `blensenShield`; Fresh pill exists | `engine/durations/*`, `engine/quests/addQuestDiceGrant.js`, `engine/targets/isShielded.js` | Tag lines on tiles |
| D-08 breakdown | `previewAttack` returns the four numbers | `engine/attack/previewAttack.js` | Lines, muted note |
| D-09 Power 0 / fresh | `buildAttackPreview` has "has 0 Power: no effect"; fresh toast reason in `getTileBadges` | `buildAttackPreview.js`, `runAttackFlow.js:44` | The two exact sentences |
| D-10 words not glyphs | Mosje and Piecie/Snelle/Place faces are mostly words | `ui/cardV1/*` | See NUI-04. Emoji/glyph hits in: `actionAnimations.js`, `boardRenderer.js:421`, `handRenderer.js:132`, `logRenderer.js:8-13`, `modalManager.js` (dice modal, target modal, detail, hand viewer), `packOpeningOverlay.js`, `main.js` log lines |
| D-11 ability names | Banner resolver in `main.js:105` takes text before the first colon; `abilityName` exists in `data/mosjes.js` for all 32 Mosjes (ids not shown to players) | `main.js:105`, `ui/actionAnimations.js:17,166`, `data/mosjes.js` | Resolver rule, stale names (Chaos Roll on `mosje_gandoe_wizard`, Brute Force, Tough Gamble, Strategic Insight, Unstoppable, Party Power ...). Old texts like "Once per turn" currently become the banner |
| D-12 old wording | Board still draws two pile widgets, the "Graveyard" label, hold-L3 status text and glow, 2 fail pips on Quest field tiles, `LVL 3 · HOLD` | `boardRenderer.js:538-650`, `pickStatusMessage.js:23`, `buildFieldTileStats.js:29-35`, `buildQuestSpecV1.js` (`failTokens`) | Removal. `main.js:1599` has a "95 MP" option in a test hook (leave unless it is player-facing: check) |
| D-13 choices with faces | `settlePendingChoice.js` names only; `pickCardOrder.js`, `offerHistorianKeep.js`, `buildAbilityInputOptions.js` names only | `ui/actions/*` | Card option support in the modal; `cardId` on options of `gandoeWizardPick`, `fpsWestBottomChoice`, `mingActivateChoice`, `attachStep`; always-visible "leave it" |
| D-14 lobby decks | `getPlayerFacingDecks()` = the 3 starter decks; `STARTER_DECKS_21` has `tagline`, `description`, `mosjes`, `personalQuests` | `data/playerFacingDecks.js`, `data/starterDecks21.js`, `ui/lobby/toDeckTileSpecs.js`, `buildDeckTilesHtml.js` | Names of Mosjes and Personal Quests on the tile; tile is a tab-focusable radio button, keep it |
| D-15 starting Mosje pick | `pickStartingMosje(deckDef)` random fallback; `createPlayerState` calls it | `engine/setup/pickStartingMosje.js`, `engine/gameState.js:89`, `main.js startGame` (sync) | Engine read of a chosen id, the pick modal on the game page, a lobby flag so tests keep starting at once |
| D-16 game over card | `state.winningQuest { cardId, playerId, mosjeCardId, mosjeName, slotIndex, dice }` is set; `winReason`; `describeWin` | `engine/personalQuests/resolvePersonalQuestAttempt.js`, `main.js:846` | Card face, Mosje level + MP, dice, line "X completed Q with M", knockout "who" |
| D-17 stats | Row "Quests won x/y", "Mosjes lost" | `gameOver/buildGameSummary.js`, `buildRewardOverlayHtml.js` | Separate PQ attempt count (engine counter does not exist) |

## Leftovers the 71 verification lists (all inert)

- `src/engine/mosje/armSetAside.js`, `returnSetAside.js` (called from `turnManager.js:158` and `:346`).
- `src/engine/mp/lossSteps/emergencyHealingsStep.js` (registered in `lossSteps.js:15`).
- `ability_michelle_tough_gamble`: function in `abilities/mosjeAbilities.js:120`, `abilityId` in `data/mosjes.js:148`, `trig()` rule in `rules/mosjeAbilityRules.js:24`.
- `src/engine/mosje/fpsWestRevealHand.js` and `questLogic` branches; stale comment near `main.js:1164` (Strategic Insight).
- Stale `abilityName` strings (see D-11).

## Test and file facts the plans rely on

- One generic modal: `modal.showOptionSelect({ title, prompt, options:[{id,label,metaLabel,disabled}], allowCancel, autoSelectSingle, variant })` in `modalManager.js` (1043 lines). Specs click `.modal-mosje-select-btn[data-id=...]` (`tests/ui/helpers.js clickModalOption`): the class and `data-id` must stay.
- `renderCard(card, { compact, fieldMode })` is the one card entry point; `buildCardV1` has `SPEC_BUILDERS` per type.
- CSS is linked from `game.html` (and `index.html` for lobby) one file per concern; new CSS files need a `<link>` in both pages only if the lobby uses them.
- Test hooks live in `main.js` under `window.__testHooks` (testMode only): `setHand`, `setMosjeOnField`, `setNextDice`, `clearEntryProtection`, `getGameState`, `setTurnNumber`.
- `tests/helpers/forceHumanPersonalQuestWin.js` plays a PQ win through the real UI (hand `pq_charge` + `mosje_alyssa_bulldozer` at Level 3, dice `[6,6,6,6]`).
- Temp Playwright config pattern (root, deleted afterwards): see untracked `pw-board.tmp.config.js` (http-server on 5500, headless, 1920x1080, workers 1).
- `src/main.js` is 2171 lines, `modalManager.js` 1043, `boardRenderer.js` 652: plans add new small files and keep edits there to a few lines each.
