---
phase: 65-mobile-play-touch-ux-and-phone-layout-for-the-2-0-game
plan: 03b
gap_closure: true
---
# Phase 65 Plan 03b: drawer swipe survives Android Chrome's pointercancel Summary
Cause (real Pixel 8 Pro, Chrome 156): pointercancel ~15 ms into a drag, then touchmoves and a touchend with the final position (no touchcancel); bindDrawerSwipe treated pointercancel as "end without action", discarding every real swipe. Fix: pointercancel listener removed (add + remove) in `src/ui/phone/bindDrawerSwipe.js`, header comment rewritten; touchcancel = no action, second-finger rule and thresholds kept. The replaced plan-03 rule "a pointercancel leaves the drawer unchanged" was a requirement proven WRONG by the real device, not a weakening.
Tests: (i) real Chrome sequence (touchstart, first touchmove, dispatched pointercancel, more touchmoves, touchend >= 48 px) opens the drawer from the bar and closes it from the handle, a 20 px drag still does nothing; (j) touchcancel mid-gesture leaves the drawer unchanged; `swipe()` got an optional `afterFirstMove` hook. Red first on unfixed code: (i) failed at 390x844, 360x740, 395x731 (drawer stayed closed), (j) passed.
Green: phone-hand-drawer 33/33 (3 viewports), phone-shell + phone-table-sides + desktop-layout-lock 53/53, vitest phone-breakpoint + app-version 7/7, node --check clean. Other pointercancel: only `src/ui/cardEditor/enableArtDrag.js:43` (finishes a card-editor art drag, unrelated, untouched); stale comment at `styles/phone-hand.css:7`.
Commits 87875ae (fix + tests), 703daa4 (APP_VERSION 2.0-A.9); not pushed. Real swipe needs a re-test on the Pixel 8 Pro (plan 11 sign-off). No MOB requirement ticked, plan counts and STATE unchanged.
