---
phase: 65-mobile-play-touch-ux-and-phone-layout-for-the-2-0-game
plan: 02
requirements-advanced: [MOB-08]
---
# Phase 65 Plan 02: Desktop fit at 1280x800 Summary
Built: one `@media (min-width: 1200px) and (max-height: 940px)` block in `styles/board-2-0.css` (`--field-tile-w` = min(max(170px, width term), max(height term, 100px)); 1920x1080 / 1920x950 are outside the query), comment updated, `tests/ui/desktop-fit.spec.js` (3 sizes + Welloe + 1920 screenshot), APP_VERSION 2.0-A.5. Not pushed.
Commits: cb143b4 (fix + spec + place-play setup), 6c9366e (version).
Red first (old CSS): 1280x800 board scrollHeight 491 vs clientHeight 404 (tile 170), 1536x864 491 vs 468, 1280x800 + Welloe 491 vs 404. 1440x900 already fitted on old code (tile 171.7, 495/495), so it is a guard, not a fix.
Green now: 1280x800 tile 126.3, board 391/391, lowest row/pile bottom 491 vs hand top 502; 1536x864 tile 155.4, 457/457, 557 vs 566; 1440x900 unchanged 171.7, 495/495, 595 vs 602; Welloe (8 columns) at 1280x800 same as plain. Tiles >= 100 px at 240:176, no sideways scroll, no clipped paint.
Eight named specs in ONE run: 32/32 green (desktop-fit 5, desktop-layout-lock 2: 1920x1080 + 1920x950 within 0.5 px, board-layout-2.0 6 incl. 1280x800 tap floor, board-paint-clip 7, slot-tiles 5, place-play 2, board-row-scroll 1, hover-dock 4). vitest app-version green. No other file in styles/ or any other spec touched.
Emulation proves: the geometry of the fit at three laptop sizes. Gandalf judges the feel of a laptop window; the 100 px floor is not reached at these sizes (it bites below about 1280x740, where 1280x720 still overflows by about 11 px).
Screenshots: C:/tmp/65-02-desktop-1280x800.png (whole table above the hand), C:/tmp/65-02-desktop-1920x1080.png.
Deviation (Rule 3): place-play.spec 1280x800 timed out on the new layout (passed on old code, checked by restoring the old CSS): the earlier `wrap.hover` leaves the 2nd Place raised and the smaller tiles put Piecie slot 0 under that raised card, so the tap never lands. Added `mouse.move(2,2)` + 500 ms before `tapOwnCard`; no assertion changed, the "Activate chip is the topmost element at its centre" guard still passes at 1280x800. Plan allows a rewrite only for this kind of reason; Gandalf may review.
MOB-08 left Pending on purpose: the desktop-unchanged half must hold through plans 03-10; plan 11 re-proves it and ticks it. Not run: npm test, sim, card library (no engine code touched; the sim project's default 1280x720 and any other >=1200 wide, <=940 high window now get the short-window tile). Self-Check: PASSED.
