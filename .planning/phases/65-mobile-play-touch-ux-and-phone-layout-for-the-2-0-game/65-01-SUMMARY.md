---
phase: 65-mobile-play-touch-ux-and-phone-layout-for-the-2-0-game
plan: 01
requirements-advanced: [MOB-06, MOB-09]
---
# Phase 65 Plan 01: Phone foundation Summary
Built: one 700 px phone query (`src/ui/phone/*`, `styles/phone-base.css`, `phone-header.css`), viewport-fit=cover, touch hygiene + 100dvh page, #rotate-notice (short coarse landscape, both pages), phone header (44x44 icon buttons via CSS + aria-label, wrapping label, popovers as sheets, 9 px version caption), APP_VERSION 2.0-A.4. Not pushed.
Commits: 4b2648b (lock + baseline + helpers, recorded on untouched code), 6f8e82d (foundation), 250e0d4 (header + phone-shell spec), 5269630 (version).
Red first (phone-shell on old code, 16 of 17 red): no viewport-fit; touch-action auto, overscroll auto, body 691 px not 844 (legacy 900 px rule); turn label cut (55 px wide, ellipsis); buttons 45x34 / 38x34 (30 px at 360), no aria-label; badge pointer-events auto; no #rotate-notice; log popover x -16 at 360. Already green at 390: popovers; badge overlapped nothing on the game page.
Green now: phone-shell 28/28 (both phones, notice on lobby + game, 2 screenshot tests), desktop-layout-lock 2/2 (1920x1080 tile 235.46, board 100..740.58; 1920x950 tile 176.37, board 100..605.42; 0.5 px), board-cutover, lobby-2-0 (6), snelle-reaction (7, incl. the 390 sheet); vitest phone-breakpoint, app-version, lobby html/pure, deploy-workflows (63).
Emulation proves: width switch, rotate-notice media rule, header geometry, hygiene properties. Only Gandalf's Pixel 8 Pro (Android Chrome, not an iPhone) proves: real Chrome address bar and 100dvh, camera-cutout / gesture-bar safe areas, tap feel, emoji icon rendering (65-HUMAN-UAT.md, plan 11).
Screenshots: C:/tmp/65-01-phone-390x844.png (header done; table not yet reflowed, plan 02), C:/tmp/65-01-desktop-1920x1080.png.
Deviations: (1) caption top is safe-t + 45 px (plan 43) to clear the 44 px label box; (2) notice markup sits after the module script (still last child of body); (3) own temp config got a 1920x1080 default viewport (snelle-reaction f asserts x=960), deleted; (4) the mark-complete verb ticked MOB-06 / MOB-09, I set them back to Pending (lobby + game-over is plan 10, Gandalf's checklist is plan 11). Not run: npm test, sim (no engine code touched). Self-Check: PASSED.
