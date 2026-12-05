# Phase 65: Mobile Play (touch UX and phone layout) - Context

**Gathered:** 2026-10-28 (Gandalf's answers to 3 AskUserQuestion rounds)
**Status:** Ready for planning (next: /gsd-plan-phase 65). Cheap Obby process: no research agent, no plan-checker, no UI-SPEC (this context is the contract).

<domain>
## Phase Boundary

Gandalf can play a full 2.0 game against the bot on his own phone at https://eightytwenty.nl/obbycardgame2/: lobby, board and game-over screen, Play vs Bot and Watch Bots, **portrait**, from 360x740 up. The desktop table at 1920x1080 does not change.

Requirements: MOB-01..MOB-09 (written in this discuss, see REQUIREMENTS.md). The 5 ROADMAP success criteria are refined by the decisions below.

Out of scope (other phases): board-tile tier look = Phase 66; online play, accounts, rooms = Phase 67; any rule change; card art; landscape phone layout (deferred).

</domain>

<decisions>
## Implementation Decisions

### Orientation and trigger
- **D-01:** **Portrait only, reflowed phone layout** (not a scaled desktop table). A phone held sideways (short landscape screen, coarse pointer) shows a "turn your phone upright" notice instead of a broken table. No landscape layout in this phase.
- **D-02:** The phone layout switches on by **viewport width** (portrait, around 700 px and below; the planner picks the exact breakpoint and aligns it with the existing `max-width: 599px` reaction-sheet rule in `styles/board-actions.css`). Wider screens keep the desktop table. Width, not "touch device", so it can be tested with a narrow desktop window too.
- **D-03:** Also fix the desktop at **1280x800 and up**: the table fits (board content no taller than the board, the hand never covers your row; the 63/64.1 known gap, today scrollHeight 485 vs clientHeight 404). A token tweak only. **1920x1080 and 1920x950 stay pixel-identical** (existing `board-layout-2.0`, `board-paint-clip`, `slot-tiles` specs stay green and unchanged).

### Table on the phone
- **D-04:** Each side wraps into **2 lines** (line of 2 Mosjes, line of 3 Piecies), the 240:176 landscape tile kept, tiles roughly 105-150 px wide, `--bu` still derived from the one tile token. **No sideways-scrolling rows on the phone**: the whole table (both sides, Place, 3 Quests with stacks and fail pips, Energy, piles) is visible at once with nothing clipped. The 170 px tile floor in `board-2-0.css` does not apply in the phone layout.
- **D-05:** **Tight fit: the opponent's side shrinks first** (down to about 70 %), your side stays big (you act there; tap any opponent card for the big view). Both sides always fully visible. The full table must fit at 360x740 together with the header, status strip and bottom bar.
- **D-06:** Middle strip on the phone: the 3 Quest tiles on their visible stacks in one line (stack count and live fail pips kept) plus the Place tile; **End Turn leaves the middle strip** (see D-09). Energy crystals become a slim horizontal row with "N/6" per side; deck and discard are small piles with count badges (discard tap opens the list as today); the Welloe pile only when it has cards. Exact arrangement of crystals/piles/Place is Claude's discretion within "everything visible, ≥44 px controls, no clipping".
- **D-07:** Header on the phone: the 3 top-bar controls (turn label, How to Win, Battle Log) must not truncate ("HOW TO ...", "BATT..." today); icon buttons or short labels, ≥44 px. The `Version` badge must not overlap any control (it covers the lobby Start button today); move or shrink it on the phone.

### Hand and playing a card
- **D-08:** **Hand = swipe-up drawer.** Collapsed: a thin bottom bar (card count, Energy, End Turn) so the board gets the full height. Swipe up or **tap the bar** opens the hand; swipe sideways through the cards (the picked option; the old V4 note had a vertical list, the planner may pick the better thumb layout as long as every card is reachable); swipe down, tap the bar again or tap the board closes it. Tap-to-open is the always-working path, swipe is the extra.
- **D-09:** **End Turn lives in the bottom bar**, always visible, ≥44 px, keeps the 63 D-11 confirm ("a Mosje can still act: end turn anyway?") and the "N actions left" hint.
- **D-10:** **Hand card tap model (touch only; desktop keeps hover-raise + click-to-play):** the first tap **raises** the card (big), shows the gold **"Place here"** on the slot the engine will fill (reuse `getNextFreeSlot` / `setSlotHint` from 64.1, triggered by the raise instead of hover) and shows **Play** and **Details** buttons. Play (or tapping the gold slot) plays through the existing `handlePlayCard` path; tapping elsewhere or another card cancels. Only one card raised at a time. An unplayable or unpayable card shows its reason (63 D-06 pattern). No accidental plays.
- **D-11:** **The marked slot must stay readable while a card is raised**: the raised card and the drawer never hide the "Place here" slot (carry the 64.1 D-12 rule over: the label is the topmost element at its centre, checked by a hit-test at 390x844 and 360x740, Mosje case and Piecie case). The planner decides how (e.g. the drawer shrinks to a raised-card panel).
- **D-12:** **No long-press and nothing hover-only.** Details is a button everywhere: raised hand card, field tray (63 D-03), and tapping an opponent card or a Place/Quest tile as today. Long-press may be added later.

### Field cards, actions, prompts
- **D-13:** Field actions reuse the Phase 63 tap model unchanged in behaviour: tap own card -> action tray (Attack · Quest · Ability · Details / Activate · Details), attack = glowing targets + preview banner + Confirm, Quest = tap a Quest tile, cost/dice pickers, reaction answers. Phone work: the tray and banners fit and clamp inside a 360 px screen, chips ≥44 px, nothing under the bottom bar or drawer.
- **D-14:** **All prompts and pickers become bottom sheets on the phone** (draw step, reaction prompts, cost / dice / target pickers, roll results, Welloe choices): slide up from the bottom, big buttons, safe-area padding, the board stays visible above. This generalises the existing `modal-card--reaction` bottom-sheet rule (board-actions.css) to everything routed through `showOptionSelect` and the other modal builders. The **detail view stays a big centred card** sized to the phone with a ≥44 px close.
- **D-15:** **Every interactive control is ≥44x44 CSS px** at 390x844 and 360x740 and reachable by touch; tiles themselves are bigger. Card faces stay free of text collisions down to about 100 px wide (62 mobile-ready rule); text that no longer fits is covered by the Details view.

### Other screens, install, hygiene
- **D-16:** **Lobby and game-over are phone-ready too** (Play vs Bot / Watch Bots, deck picks, name field, Start always reachable and not covered by the version badge, game-over buttons ≥44 px). The whole path lobby -> game -> game-over works by touch.
- **D-17:** **Add to Home Screen full-screen mode is IN** (small): web app manifest with relative `start_url`/`scope` for `/obbycardgame2/`, `display: standalone`, portrait, the existing obbyhouse icon (Android Chrome wants PNG icons at 192 and 512, one of them maskable; the iOS apple-touch-icon and meta tags stay as harmless extras; generate all from the jpg), theme-color, `viewport-fit=cover` with safe-area insets. No service worker, no offline mode. The site still works in a normal tab; nothing changes for V4 (separate deploy path); `noindex,nofollow` stays.
- **D-18:** **Touch hygiene is mandatory** (details are Claude's discretion): `100dvh` instead of `100vh` where height is budgeted, safe-area insets (notch, home bar), `touch-action: manipulation`, no pull-to-refresh or rubber-band scrolling on the board, tap highlight off, text selection off on the table, no double-tap zoom. Do not break pinch-zoom accessibility without a reason.

### Tests and proof
- **D-19:** Playwright **touch emulation** (`isMobile` + `hasTouch`) at **390x844 and 360x740**, headless via your OWN temporary config. New specs, never weakening old ones: (a) geometry: no page overflow, whole table visible, nothing clipped, every control ≥44 px, bottom bar/drawer/sheets never cover the marked slot or an action control; (b) a full phone turn by touch only (draw step sheet, raise + Play a Mosje and a Piecie with "Place here" visible, attack with Confirm, Quest, End Turn, a reaction sheet); (c) drawer open/close by tap and by synthetic touch swipe; (d) lobby and game-over reachable by touch; (e) rotate notice on a short coarse landscape screen; (f) 1280x800 fit and the 1920x1080 / 1920x950 desktop regression. The report-only `mobile-canary` may be promoted to asserting checks in the last plan.
- **D-20:** Say plainly what emulation proves (layout, taps, synthetic swipes) and what only Gandalf's phone can prove (swipe feel and inertia, Chrome's address bar and Android gesture navigation bar, safe areas, Install app / Add to Home screen, real tap accuracy, the Android edge-swipe Back gesture). Write a short **real-device checklist** (`65-HUMAN-UAT.md`) for Gandalf. Judge desktop at 1920x1080, phone at 390x844 and 360x740; one simple 1920x1080 headless screenshot (and a phone screenshot) with a 1-2 line caption after each finished UI plan.

### Ship
- **D-21:** Bump `APP_VERSION` for every shipped change (`2.0-A.4` next, format `2.0-A.<n>`). **No push by an agent**: a push to `obby-2.0` deploys the live site publicly and needs Gandalf's explicit go every time; after a push curl-check `https://eightytwenty.nl/obbycardgame2/src/version.js` and run `node scripts/live-smoke-obby2.mjs https://eightytwenty.nl/obbycardgame2/`. Never merge `obby-2.0` into `main`.

### How we work (STATE.md, Gandalf's cheap process)
- **D-22:** No research agent, no plan-checker, no UI-SPEC; the planner writes its own short research; **sonnet `gsd-executor` agents, one plan at a time on the main tree**; short executor prompts, terse updates (one line per finished plan); a phase verifier at the end. Executor rules: branch `obby-2.0`, no push, no branch switching, never read or scan `/_archive/`; headless Playwright only via your OWN temporary config in the repo root (delete afterwards), never the default "visual" project, never the 37-minute card library or `npm run test:sim` unless a plan says so; only the specs for touched code, the full sweep only in the last plan; no probe files in `tests/`, helpers in `tests/helpers/*.js`; one exported function per file, small files; never weaken, skip or delete a test; `node --check` each touched JS file separately; SUMMARY at most 15 lines; commit by explicit path (never `git add -A`; unrelated files are modified, e.g. `.claude/settings.local.json`, `pw-board.tmp.config.js`); commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; `.planning/` stays uncommitted; update STATE/ROADMAP only through `gsd-sdk query` verbs, one call at a time.

### Claude's Discretion
- Breakpoint numbers, exact tile sizes per phone width, how crystals / piles / Place / Quests are arranged in the 2-line table, drawer layout and animation, icon shapes, how the raised card + "Place here" + drawer coexist (D-11), apple-touch-icon generation, spec file names, plan split.
- Suggested plan split (not binding): 1 phone switch + viewport/touch hygiene + rotate notice + header; 2 phone table reflow (sides, middle, piles, crystals, fit rule); 3 bottom bar + hand drawer + End Turn; 4 tap-raise model + touch "Place here" + Details; 5 bottom sheets for all prompts, detail view fit, tray/banner clamping; 6 lobby + game-over + manifest/Add to Home Screen; 7 1280x800 desktop fit; 8 sweep, canary promotion, HUMAN-UAT, version bump.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Planning and rules
- `CLAUDE.md` (project rules; reproduce-bug-first; one function per file) and `docs/obby-2.0/README.md` (working rules; the Card List wins)
- `.planning/ROADMAP.md` Phase 65 entry; `.planning/REQUIREMENTS.md` MOB-01..MOB-09; `.planning/STATE.md`
- `.planning/phases/63-2-0-board-and-player-actions/63-CONTEXT.md` (D-03 action tray, D-04 attack, D-05 Quest, D-06 reasons, D-11 End Turn confirm, D-12 crystals, D-20 reaction prompts, **D-21 mobile-ready rules a-d**) and `63-UI-SPEC.md`
- `.planning/phases/64.1-ui-follow-up-place-here-slot-tiles-and-board-clipping-fixes-/64.1-CONTEXT.md` (D-02 slot look, D-03 `--paint-pad`, D-12 marked slot above the hand) and `64.1-02-SUMMARY.md`
- `.planning/phases/64-lobby-full-games-simulation-and-deploy/64-07-SUMMARY.md` (the mobile canary, what it showed)
- `.planning/phases/62-2-0-card-faces/62-CONTEXT.md` (sizes, mobile-ready face rule: no text collisions from ~230 px down to ~100 px)
- `docs/obby-2.0/Obby Card Game 2.0 - Claude Code Handoff.md` §4 (board layout), §6c (U1-U12); `docs/obby-2.0/Obby Card Game 2.0 - Phase 7 Card Frames and Art.md` §A3, §A7, §A8; `docs/developer-handoff.md` ("Lobby, game over, sim and deploy (Phase 64)", "Card faces (Phase 62)")
- Memory note `mobile-hand-spec` (V4 ideas on branch `feature/mobile-hand`: reuse the ideas, not the code); `feedback-test-at-full-hd`

### Deploy and test plumbing
- `.github/workflows/deploy-obby2.yml`, `src/version.js`, `scripts/live-smoke-obby2.mjs`, `playwright.config.js` (`mobile-canary` project), `tests/ui/mobile-canary.spec.js`, `tests/ui/tap-only-turn.spec.js`, `tests/ui/board-layout-2.0.spec.js`, `tests/ui/board-paint-clip.spec.js`, `tests/ui/slot-tiles.spec.js`, `tests/ui/helpers.js`, `tests/helpers/boardTaps.js`
- Canary shots (git-ignored): `tests/ui/screenshots/mobile-canary/{lobby,board,board-after-draw,board-full}.png` and `report.json`

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `styles/board-2-0.css`: the size tokens (`--field-tile-w`, `--field-tile-h`, `--bu`, `--row-w`, `--field-slots`, `--paint-pad`, `--board-extra`, `--hand-peek`, `--topbar-h`, `--status-h`, `--crystal-col`). The tile width is `max(170px, ...)`, the height budget uses `100vh`; `.game-board` is a size container (`100cqw`).
- `styles/board-actions.css` line ~195: the reaction prompt is already a **bottom sheet under 600 px** (`modal-card--reaction`, `env(safe-area-inset-bottom)`). Generalise it.
- `src/ui/board/`: `renderActionTray.js` (position: fixed, clamped to the board, flips below), `bindSlotHint.js` + `setSlotHint.js` + `getNextFreeSlot.js` (hover/focus/dragstart triggers today; the touch raise state is new), `bindTileTap.js`, `renderEndTurnButton.js`, `confirmEndTurn.js`, `countActionsLeft.js`, `showToast.js`, `buildEnergyCrystals.js`, `renderStatusStrip.js`.
- `src/ui/handRenderer.js` (hand cards, `.hand-card-wrap`, hover raise, click opens detail / plays), `src/ui/modalManager.js` (`showOptionSelect` at ~667, detail modals), `src/ui/actions/runDrawStepPrompt.js` (the draw-step modal that covers the board on a phone).

### Established Patterns
- `styles/arena.css` wraps the one-row board layout and the hand rules in `@media (hover: hover)`; touch devices (`hover: none`) therefore see the hand at full height over the player row (a Phase 63 known gap). The size tokens in `board-2-0.css` are outside that query on purpose.
- Everything is `.js` / CSS, no build step; one function per file; spec builder separate from the HTML builder; test hooks only behind `testMode=true` (`window.__testHooks`).
- Canary (390x844 touch) today: no page-level horizontal scroll, no console errors, but the Draw step prompt covers the board, the hand stands full height over the player row, right-hand slots and the Quest card are cut off, header buttons truncate, the version badge overlaps the lobby Start button.

### Integration Points
- `src/main.js` `renderFromState`, `handlePlayCard`, `handleActivatePiecie`, `handleUseAbility`; `game.html` (top bar, status strip, `.game-hand-panel`, version badge) and the lobby/game-over pages; `src/ui/boardRenderer.js` and `src/ui/board/buildBoardSkeleton.js` (zones, rows, piles, `--field-slots`).

</code_context>

<specifics>
## Specific Ideas

- **Device (Gandalf, 2026-10-28): his own Pixel 8 Pro, Android + Chrome, nearby for real tests.** An earlier note here assumed an iPhone from my own emulated shots; that was wrong. Test at 390x844, 360x740 and the Pixel 8 Pro visible size 395x731 (measured); expect Chrome's address bar and the gesture navigation bar to eat height unless installed (D-17). Android specifics: swipe-up from the very bottom edge goes Home, an edge swipe left/right is Back (can fire during sideways card swipes near the screen edge), Chrome pull-to-refresh and vertical-drag scroll must not steal the drawer swipe (`touch-action: none` on the bar, treat pointercancel as 'end without action'), long-press on an image can open Chrome's image menu.
- "Nothing hover-only, tap targets 44 px" is the 63 D-21 contract; this phase makes it true on a real phone.
- Earlier V4 ideas kept: swipe-up hand drawer; zoom-to-fit board replaced by a real reflow because 7 tiles in a row cannot be read at 390 px width; tap = quick-play replaced by tap-raise + Play button (accidental plays cost Energy).

</specifics>

<deferred>
## Deferred Ideas

- **Landscape phone layout** (the rotate notice covers it for now).
- **Long-press for the big card** (D-12): can be added later as a shortcut.
- Service worker / offline play, install prompt UI, haptics, sound: not needed for slice A.
- Tablet-specific layout: tablets get the desktop table (or the phone layout when narrow).
- Board-tile tier look: Phase 66. Online play, accounts, rooms (PC vs phone): Phase 67.
- Open sign-offs for Gandalf (not blockers): `64-HUMAN-UAT.md` and `64.1-HUMAN-UAT.md`.

### Reviewed Todos (not folded)
Todo matching skipped (keyword matches on earlier phases were all V4 / old-engine card-text reconciliations, none about phone layout or touch).

</deferred>

---

*Phase: 65-Mobile Play (touch UX and phone layout)*
*Context gathered: 2026-10-28*
