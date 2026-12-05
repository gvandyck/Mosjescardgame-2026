# Phase 72: Screens for the New Design — plans index

Seventeen plans, run one after the other by one executor at a time. `npm test` is green at the end of every plan and the game stays playable after each one. Each UI plan ends with ONE 1920x1080 headless screenshot saved under `.planning/phases/72-screens-for-the-new-design/shots/` (named in its SUMMARY, never committed) for the orchestrator to send to Gandalf. The audit this index is built on is `72-AUDIT.md`.

## Plans

| Plan | Goal | Decisions | Screenshot |
|---|---|---|---|
| 72-01 | Generic option modal gets card options, a prompt card and an always-visible leave option | D-13, D-20 | `72-01-card-options.png` |
| 72-02 | Personal Quest card face: Needs / Pay / Roll blocks on the v1 frame and tier | D-01, D-20 | `72-02-personal-quest-faces.png` |
| 72-03 | Shared chip and tag-line components (builders and styles) | D-05, D-07, D-20 | none (shared piece, no screen) |
| 72-04 | Play a Personal Quest by tap: detail with Play, engine reason, Mosje pick by face, dice row, fail log | D-02, D-03, D-04 | `72-04-personal-quest-detail.png` |
| 72-05 | Attachment chips on tiles (own and opponent), detail and dock list with "n / max" | D-05, D-06 | `72-05-attachments.png` |
| 72-06 | Timed-effect tag lines on tiles (Alyssa +10, Ctrl+S, die mark, Blensen!) | D-07 | `72-06-timed-tags.png` |
| 72-07 | Attack breakdown before Confirm (Power, Triangle, Resilient, total), Power 0 and fresh sentences | D-08, D-09 | `72-07-attack-preview.png` |
| 72-08 | Faces, tiles and detail views in words: no hold chip, short trait names, no false bold name, glyph guard | D-10, D-12 (faces) | `72-08-all-text-faces.png` |
| 72-09 | Log, animations, dice and target modals in words; source-scan guard for emoji | D-10 | `72-09-log-in-words.png` |
| 72-10 | Honest ability names: banner and log helpers, stale `abilityName` of the 15 starter Mosjes | D-11 | `72-10-ability-banner.png` |
| 72-11 | The new pauses (Wizard, FPS West, Ming, Binti, searches, Schetsboek, attach replace) as card faces with a leave option | D-13, D-06 (replace pause) | `72-11-wizard-top-3.png` |
| 72-12 | Lobby deck tiles list 5 Mosjes, 4 Personal Quests and the theme | D-14 | `72-12-lobby-decks.png` |
| 72-13 | The player picks the starting Mosje from the deck's 5 (bot random) | D-15 | `72-13-starting-mosje.png` |
| 72-14 | Game over: winning Personal Quest face, Mosje, dice, sentence, knockout who; separate Personal Quest counter | D-16, D-17 | `72-14-game-over.png` |
| 72-15 | Old-rule leftovers: hold text and glow, fail pips, "Graveyard" wording, the 69 text stopgap | D-12 | `72-15-old-rules-gone.png` |
| 72-16 | Dead code from the 71 verification (set-aside, Emergency Healings step, FPS West reveal, Tough Gamble stub) | leftovers | none (no screen) |
| 72-17 | Final sweep: card-face specs, one sweep spec per NUI requirement, full card-library run | D-18, D-19, NUI-06 | `72-17-final-board.png` |

## Coverage: decision -> plan

| D | Plan | D | Plan | D | Plan |
|---|---|---|---|---|---|
| D-01 | 72-02 | D-08 | 72-07 | D-15 | 72-13 (modal from 72-01) |
| D-02 | 72-04 (modal from 72-01) | D-09 | 72-07 | D-16 | 72-14 |
| D-03 | 72-04 | D-10 | 72-08, 72-09 | D-17 | 72-14 |
| D-04 | 72-04 | D-11 | 72-10 | D-18 | every UI plan (screenshot), 72-17 |
| D-05 | 72-05 (chips from 72-03) | D-12 | 72-08 (hold chip), 72-15 | D-19 | 72-02, 72-04, 72-07, 72-08, 72-09, 72-12, 72-14, 72-15, 72-17 |
| D-06 | 72-05 (list), 72-11 (replace pause) | D-13 | 72-01, 72-11 | D-20 | 72-01, 72-02, 72-03 and every later plan |
| D-07 | 72-06 (tags from 72-03) | D-14 | 72-12 | | |

## Coverage: requirement -> plan

| Requirement | Plans |
|---|---|
| NUI-01 Personal Quest face, tap-play, reason | 72-01, 72-02, 72-04 |
| NUI-02 attachments readable | 72-03, 72-05, 72-06 |
| NUI-03 attack preview | 72-07 |
| NUI-04 all-text faces, new names | 72-08, 72-09, 72-10, 72-15, 72-16 |
| NUI-05 lobby decks, starting pick, game over | 72-12, 72-13, 72-14 |
| NUI-06 judged at 1920x1080 | every plan's screenshot and headless runs, 72-17 |

Deferred ideas (mockup rounds, phone layout, bot play toward a Personal Quest, booster faces) are in no plan.

## Order and why

1. **Shared pieces first (72-01 to 72-03).** The option modal with card faces is used by 72-04 (Mosje pick), 72-11 (pauses) and 72-13 (starting pick). The Personal Quest face is used by the hand, the detail view (72-04) and game over (72-14). The chip component is used by 72-05 and 72-06. None of the three changes what the player sees until a later plan uses it, except 72-02 (the Personal Quest face appears in the hand) and 72-01 (new modal capabilities, unused).
2. **72-04 right after the shared pieces:** it is the biggest new screen (NUI-01) and it proves the modal and the face together; it also creates the dice row 72-14 reuses.
3. **72-05 before 72-06:** both draw on the tile; the attachment chips fix the tile layout, the tag lines fit above them.
4. **72-07 (attack preview)** touches only the status strip and the target modal; it has no dependency on the tile work, but it follows it so the `board-2-0.css` edits are sequential.
5. **Wording plans 72-08, 72-09, 72-10 after the new screens**, so the glyph guards also cover the new markup (chips, tags, breakdown lines, Personal Quest blocks) and cannot be passed by a screen that is added later.
6. **72-11 after 72-10:** the pauses show card faces and the ability names they sit next to are already honest.
7. **72-12 and 72-13 (lobby, starting pick) before game over:** the lobby tile and the pick are the start of the flow; 72-14 closes it.
8. **72-15 (old-rule wording) after the screens** so its guard can scan everything the earlier plans added; **72-16 (dead code) after that** because it touches turn and loss code, the riskiest edit, when everything else is already committed and green; **72-17 last** because it needs every face and screen final.

## Calls for Gandalf

Every call below was made by Claude because the context left a gap. Each is easy to change.

| ID | Plan | Gap | Call made |
|---|---|---|---|
| CC-1 | 72-02 | D-01 says the Personal Quest face prints the `needs` / `pay` / `roll` strings; in the data those fields are the structured rules, the printed strings are `needsText` / `payText` / `rollText` (lower-case start, "this Mosje has 31+ MP."). | The face prints the `...Text` strings unchanged; CSS capitalises the first letter on screen only. |
| CC-2 | 72-04 | D-04 reuses "the existing dice animation", but the Quest and Personal Quest flows have none (they show a plain "dice 4, 5" modal; `showDiceRoll` rolls its own die and is not called). | The result modal shows the rolled dice as a row of die faces (numbers, no pictographs), the same row the game-over screen uses. A real roll animation is not built. |
| CC-3 | 72-04 | D-02: tap opens detail with Play; the hand Play button also exists. | Tap on the card body opens the detail with Play for Personal Quests only; the hover Play button stays as a shortcut (and for test helpers). |
| CC-4 | 72-04 | D-03: which reason shows when several Mosjes fail for different reasons. | Not your turn, then "You have no Level 3 Mosje", then the engine's reason for the Mosje that got furthest (Level 3 of the right type first). |
| CC-5 | 72-01, 72-11 | D-13 "a no / leave it option always visible". | One `leave` button under the card row, outside any scroll area, using the card's own wording ("Leave it", "Keep it in your hand", "Keep all on top"). Pauses with no "no" in the card text (a forced pick) have none. |
| CC-6 | 72-03, 72-05 | D-05 chip colour and "short name". | Colours by attachment kind: gear green, pet and Protector from the Place / Snelle tokens; the short name is the card name cut at 14 characters (full name in the title). |
| CC-7 | 72-06 | D-07 tag wording and what counts. | Texts such as "+10 Power until end of next turn", "Can't drop a level until end of next turn", "Rolls 1 die less on its next Quest", "Shielded from cards this turn"; a die grant that belongs to the player (no Mosje) is not shown. |
| CC-8 | 72-07 | D-08 layout of the lines. | Four lines plus a muted "Card effects can change this" under the status text; the status text itself is unchanged. |
| CC-9 | 72-08 | D-10: how far "Str / Tech / Art / Soc / Men / Res" goes. | The Quest "Rolls:" line uses those short names (was Strength, Technical...). Trait stars (the star glyph) stay on the Mosje level rows and the Quest corner, as the card list prints them. |
| CC-10 | 72-09 | D-10 and the game-over headline. | Emoji removed from the log, animations, modals and `main.js` log lines. The trophy and skull in the game-over headline stay (not in D-10's list); say if they go. Log rows have no icon prefix; the type shows as a coloured left border. |
| CC-11 | 72-10 | D-11 has two fallbacks ("<Mosje> ability" and "<Mosje> uses its ability"); some stale names have no good replacement. | Banner = real `abilityName`, else "<First name> ability"; log = "<Mosje> uses <name>" or "<Mosje> uses its ability". Per starter Mosje the old name stays only if it still describes the 2.1 text; otherwise a literal label of at most three words from the text; passives get no name. The 15-row table is in the 72-10 SUMMARY for you. |
| CC-11b | 72-08 | The face bolds the text before the first colon as an ability name, but in the 2.1 texts a colon is a condition ("Once per turn:"). | No bold on Mosje ability lines. Piecie / Snelle / Place unchanged. |
| CC-12 | 72-13 | D-15 pick: where and when it asks. | Only for Play vs Bot started from the lobby (the lobby sets `pickStart`); tests, bot-vs-bot and online starts are unchanged. Play again asks again. |
| CC-13 | 72-13 | The engine only picks a random Mosje. | `pickStartingMosje(deckDef, chosenId)`: the chosen id is used only if it is one of the deck's Mosjes. |
| CC-14 | 72-14 | D-17: where Personal Quest attempts are counted. | New `player.personalQuestStats { attempted, won }` set when an attempt resolves; the screen shows "General Quests won" and "Personal Quests" as two stats. |
| CC-15 | 72-15 | D-12 one pile vs the board's two pile buttons. | Both buttons stay (discarded cards and fallen Mosjes are two views of the one pile); the first is labelled "Pile" (was "Graveyard"), the second "Welloe pile". |
| CC-16 | 72-16 | Michelle's old ability id doubles as the marker that she has no button. | The stub function is removed; the `trig()` rule stays unless a safe rename to a neutral passive id is possible; the SUMMARY says which. |
| CC-17 | 72-14 | The context asks for the Mosje "level, MP" on the game-over screen. | Read from the winning slot at game over (it is still on the field); name only when the slot is gone. |

## Risks

1. **`modalManager.js` (1043 lines), `main.js` (2171) and `boardRenderer.js` (652) are edited by many plans.** Each plan confines its edit to one function or a few lines and puts markup and logic in new small files. The plans run in sequence, so there are no merge conflicts, but every executor must read the current file, not this index's line numbers (all line numbers here are from today's HEAD).
2. **Old specs pin old text.** About 20 vitest and a dozen Playwright specs assert hold text, fail pips, long trait names, "Starts with", or the old strip sentence. Each plan rewrites the ones it breaks (D-19) and names them in its SUMMARY; 72-17 runs the whole card-face set and the card library once more. Playwright runs are slow (the 70-09 card-library run was 356 tests); plans run only the specs they touch, and only 72-17 runs everything.
3. **D-04 has no animation to reuse** (CC-2). If Gandalf wants a rolled-dice animation it is a new component, not a restyle.
4. **Tile space at 1920x1080.** Badge pills, attachment chips (72-05) and tag lines (72-06) all sit on a small field tile next to the Power and MP boxes. Executors must check bounding boxes with `field-tile-no-overlap.spec.js`; if three rows cannot fit they shrink `--chip-size` first and report, they do not drop a decision.
5. **Small engine edits behind a UI phase.** All additive: `cardId` and `promptCardId` on four pause option lists (72-11), a second argument for `pickStartingMosje` (72-13), a Personal Quest counter (72-14), one possible export in `getTimedTotal` (72-06). The Ronald Kip stacking test runs in every plan as a guard although no MP rule changes. No card effect or rule is touched.
6. **72-13 changes how a game starts.** The prompt is gated by a flag only the lobby sets, because dozens of specs seed `mosjes:offline` and expect an immediate start. A spec that starts a game through the lobby UI will now see the modal; the plan runs the lobby and turn-flow specs to catch that.
7. **72-16 touches turn and loss code** (`turnManager.js`, `lossSteps.js`). It is a deletion of code proved to have no caller, but the simulation and the card library that would catch a mistake are not run by executors. 71-VERIFICATION and the 70 summaries say the sim is Gandalf's; run `npm run test:sim` once after 72-16 by hand (target: 0 crashes, timeouts under 25%).
8. **Hidden information.** Card options in pauses (72-11) show the opponent's hand to FPS West's owner and the top of the own deck to the Wizard's owner; the options are built only on the chooser's client and `getBotView` strips them for the other seat (a test asserts it). Attachments and timed effects are public by rule.
9. **Plan 72-15 is the largest** (23 files, most of them one-line test updates). It is still one concern (old-rule wording) and is split into two tasks; if the executor runs long it may stop after Task 1 and report, and the plan can be resumed.
10. **Data edits.** 72-10 changes `abilityName` of the 15 starter Mosjes (data pinned by `tests/data/card-list-2-0-mosjes.test.ts` and `obby2-patch-card.test.ts`); the card text is not touched. Booster Mosjes are not FINAL and are left alone.
11. **Not covered, on purpose:** phone layout, online rooms, deck-builder screens (hidden in slice A), booster card faces, bot behaviour (Phase 73), version bump and deploy (Phase 74). Nothing here pushes or tags.

## Not done here

- ROADMAP.md and STATE.md are not updated and nothing is committed by the planner.
- `docs/obby-2.0/handover/rules.md` section 15 gets no entry from the plans (no call changes play except the starting-Mosje pick, already ruled on 15 Nov); the CC table above is for the orchestrator to carry into section 15 or the SUMMARYs as it sees fit.
