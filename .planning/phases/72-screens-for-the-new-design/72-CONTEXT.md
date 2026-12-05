# Phase 72: Screens for the New Design - Context

**Gathered:** 2026-11-20 (no question round: Gandalf said "don't ask me anything, assume" and "keep going". Roadmap success criterion 4 asks for mockup choices before the build; instead Claude makes the calls below, builds them, and sends a 1920x1080 screenshot after each finished UI plan so Gandalf can redirect. Every call marked CC is Claude's call; it also goes into `docs/obby-2.0/handover/rules.md` §15 when it changes play, otherwise into the plan summaries.)
**Status:** Ready for planning

<domain>
## Phase Boundary

A player can see and use everything the new rules (Phase 70) and starter cards (Phase 71) add, in the existing web game, judged at 1920x1080 on desktop. UI only: markup, CSS, renderers, modals, and the data fields those need. No rule or card-effect changes except where a screen needs a small engine read (a reason string, a preview number). The phone layout stays parked on `ui/mobile-play-65`. No bot work (Phase 73), no version bump or deploy (Phase 74).

Requirements: NUI-01 to NUI-06 (`.planning/REQUIREMENTS.md`).
</domain>

<decisions>
## Implementation Decisions

### Personal Quest card (NUI-01)
- **D-01:** A Personal Quest has its own card face, built on the existing card-frame-v1 template and rarity tiers (`src/ui/card*`, `getFrameTier`): type colour = the card's `mosjeType`, ★ tier from data, name on top, then three labelled blocks in this order: **Needs**, **Pay**, **Roll** (a block is left out when the card has none; Kampioen Van De Box style "it can't fail" prints as Roll text). The block text is the printed text from the data (`needs` / `pay` / `roll` strings), never regenerated from the structured data. The face is used in the hand, the detail view, the deck builder preview and the game-over screen.
- **D-02:** Play by tap, as the rules already allow: tapping a Personal Quest in the hand opens its detail with a **Play** button (70-09 added the button and a tray chip; keep both and polish). The Mosje pick is the existing generic SelectionModal. Only Level 3 Mosjes of the right type that started the turn at Level 3 are offered; the others are listed greyed with their reason.
- **D-03:** When the card can't be played, the screen says why, in one plain sentence from the engine's own legality check (`canAttemptPersonalQuest` reason: no Level 3 Mosje, wrong type, started the turn below Level 3, Need not met with the first failing Need named, Pay can't be paid, Mosje already acted). The reason shows on the detail view and as the title text of the disabled Play button. CC: one reason at a time, the first that fails.
- **D-04:** After a Personal Quest roll the existing dice animation is reused; a win goes to the game-over screen (D-17), a fail shows a one-line log entry that names what was discarded.

### Attachments (NUI-02)
- **D-05:** An attachment shows on the Mosje tile it sits on as a small chip row along the bottom edge of the tile (max 3 chips, Jeffrey, The Strongman's third fits). A chip is the card's short name plus its subtype colour; hover or tap on a chip opens the attached card's detail view. Opponent Mosjes show theirs the same way (attachments are public).
- **D-06:** The Mosje's detail view lists its attachments with their full text under the ability, and a line "Attachments 2 / 2" (3 / 3 for Jeffrey, The Strongman). CC: when a third is played and replaces one, the existing Attach pause already asks which; keep it and show the two current cards with faces.
- **D-07:** Timed effects that sit on a Mosje (Alyssa's +10 Power, Ronald Dr. Phill-osoof's die mark, Ctrl+S, shields) show as a short tag line on the tile ("+10 Power until end of next turn"), one per effect, max 2 lines then "+N more". Reads from `state.timedEffects` and the slot flags the engine already sets.

### Attack preview (NUI-03)
- **D-08:** The attack confirm step shows the breakdown from `previewAttack`: `Power 20`, `Triangle +10 (Physical beats Digital)`, `Resilient −5 (Res 1)`, `= 25 before card effects`. The status strip keeps the final number. When the triangle or Resilient is 0 the line is left out. CC: card reductions that exist only in play (Michelle's, shields, Bowie & Stormey) are not guessed in the number; a muted line says "card effects can change this".
- **D-09:** Power 0 shows "Can't attack (Power 0)". A fresh target shows "Protected until its owner's next turn".

### All-text card faces and names (NUI-04)
- **D-10:** Card faces use words, not glyphs (rules §9): trait names Str / Tech / Art / Soc / Men / Res, type names Physical / Digital / Creative, no emoji, no ▣ ⚃ icons except in Quest and Personal Quest **Roll** lines, where the die icon stays (rules §9). ★ stays as the rarity mark. The detail views, the hand, the field tiles, the log and the modals all use the same names.
- **D-11:** Ability names: the activation banner (`src/main.js` takes the text before the first colon of `abilityDescription`) is replaced by the Mosje name plus "ability" unless the data has a real `abilityName`; stale `abilityName` strings from the 10 Oct design (Chaos Roll, Brute Force, Tough Gamble, Strategic Insight and the others the audit finds) are replaced by short names derived from the 2.1 text, kept in the data file. CC: no new design names are invented; where no good name exists the banner says "<Mosje> uses its ability".
- **D-12:** Leftovers of old rules that are still visible are removed: fail pips on Quest faces, "Welloe pile" vs "discard pile" wording (one pile: label it "Welloe pile" where it is about Mosjes and "Pile" otherwise), the hold-Level-3 win banner and any text that mentions it, old level-up-to-0 and 95-cap wording.

### Choices and pauses
- **D-13:** The new pauses (Wizard's top 3, FPS West's pick, Ming's activate-or-keep, deck searches for MagicPrompt and Mouse, Schetsboek, Binti's discard, Stookerino and Those Eyelashes) use the generic SelectionModal with card faces as options instead of a plain name list; one component, configured by option type. A "no / leave it" option is always visible and labelled.

### Lobby and deck choice (NUI-05)
- **D-14:** The lobby deck picker offers the three starter decks (Physical, Digital, Creative; ids `STARTER_PHYSICAL`, `STARTER_DIGITAL`, `STARTER_CREATIVE`) with name, the 5 Mosjes' names, the 4 Personal Quests' names and a one-line theme. The Example Decks (30 cards, no Personal Quest) are not offered in the lobby; they stay in the code for the simulation and tests. CC: the registered-user deck builder is hidden in slice A as before.
- **D-15:** Starting the game, the player picks their starting Mosje from the deck's 5 Mosjes (rulings 15 Nov); the bot picks at random. The pick uses the generic SelectionModal with card faces.

### Game over (NUI-05)
- **D-16:** A Personal Quest win ends the game with a screen that shows the winning Personal Quest card face, the Mosje that did it (name, level, MP), the dice that were rolled and the line "<Player> completed <Quest> with <Mosje>". A knockout win says who was knocked out. Reads `state.winningQuest` and `winReason`.
- **D-17:** The game-over screen's stats row drops "Quests attempted" confusion: Personal Quest attempts are counted separately from general Quest attempts (CC).

### Process
- **D-18:** Everything is judged at 1920x1080 headless; layouts are not made responsive here. Each UI plan ends with ONE simple 1920x1080 headless screenshot saved under `.planning/phases/72-screens-for-the-new-design/shots/` (not committed) and sent to Gandalf with a 1–2 line caption by the orchestrator. Playwright specs for each screen assert text and structure, not pixels, plus the screenshot for the human eye.
- **D-19:** The card-library specs that pin card-face text (`card-faces-*`, `cardv1-*`, `card-text-fits`) are updated to the new faces in the plan that changes the face; `hand-animation-perf` stays an accepted gap.
- **D-20:** Small files, one function per file, generic reusable components (SelectionModal, one card-face builder per card type, one chip component); no logic in card data; CSS tokens from the existing card design system.

### Claude's Discretion
Plan cut and order, component and file names, exact CSS values, chip colours, wording of reasons within the rule that they are one plain sentence naming the real cause.
</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` Phase 72, `.planning/REQUIREMENTS.md` NUI-01..06
- `docs/obby-2.0/handover/rules.md` (§7 Personal Quests, §8 Attachments, §9 card text rules and the word-not-glyph rule, §12 stats), `card-list.md` (all texts), `starter-decks-draft.md`
- `design/HANDOFF.md`, `design/CLAUDE_CODE_PROMPT.md`, `docs/obby-2.0/card-tiers/` (frame and tier style), `docs/obby-2.0/Obby Card Game 2.0 - Phase 7 Card Frames and Art.md`
- `.planning/phases/70-rules-engine-update/70-09-SUMMARY.md` (Play action, tray chip, game-over text), `70-02-SUMMARY.md` (`previewAttack`), `70-04-SUMMARY.md` (attachments), `70-07-SUMMARY.md` (`timedEffects`)
- `.planning/phases/71-starter-card-effects/71-VERIFICATION.md` and the 71 SUMMARY notes on pauses and stale names
- Memory notes: test at 1920x1080; headless windows only; one progress screenshot per finished UI plan
</canonical_refs>

<code_context>
## Existing Code Insights

- UI: `src/ui/` (boardRenderer, handRenderer, modalManager, logRenderer, actionAnimations, board/, actions/), `src/main.js` (wiring and the `testMode` hooks), `src/ui/board/buildAttackPreview.js`, `src/ui/actions/runPersonalQuestFlow.js`, card faces under `src/ui/` (card frame v1 builders).
- Tests: vitest for pure UI builders (`tests/ui/*.test.ts`); Playwright specs in `tests/ui/` and `tests/ui/cards/` (one worker, headless, 1920x1080); `tests/ui/helpers.js`.
- Never read `/_archive/`. The untracked `design-lab/`, `try-arena.html`, `design/` files are the user's design work: read them, never edit or delete them.
</code_context>

<deferred>
## Deferred Ideas

- Real mockup rounds with Gandalf (he asked to be asked nothing for now): if he wants other looks, the screenshots are the review point.
- Phone layout (Phase 65, parked), Android PWA icons, online rooms.
- Bot playing towards a Personal Quest (Phase 73); the simulation timing flag (median 30 rounds) is also Phase 73.
- Booster card faces and kits.
</deferred>

---

*Phase: 72-screens-for-the-new-design*
*Context gathered: 2026-11-20*
