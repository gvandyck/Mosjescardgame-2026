# Handoff: playtest fixes from Coert (7 Dec 2026)

Feedback from a playtest of the live game. Four fixes, each on **its own branch**, so each one can be merged without waiting for the others.

## Before you start (all four)
- Follow `CLAUDE.md`. Each fix is a bug: reproduce it in a Playwright spec under `tests/ui/`, make the spec **fail on the current code**, then fix it. Keep the spec as a regression guard.
- Never commit to `main`. Before you commit, run `node --check src/main.js src/ui/*.js` and `npm test`, and keep both green.
- Gandalf is away. When something is unclear, take the most reasonable reading, write it down in the summary, and go on. **Stop and ask instead** only when a choice can't be undone (for example deleting player data) or when the code does something these notes don't expect.
- Reference docs: `docs/design/card-face-final/` and `docs/design/styleguide/` on branch `design/card-face-final`. Do not read `/_archive/`.
- Do not work on Frosted Glass. It is a draft and not decided.

---

## 1. "Open another" shows too early in the pack opening
Branch: `fix/pack-open-another`

**Problem:** on the pack opening screen ("Obby Crew Booster"), the "Open another (n left)" button is visible while the cards are still face down.

**Spec:** `docs/design/styleguide/components/PackOpening/README.md`. While cards are face down, the only button is **Reveal all**. "To collection" and "Open another (n left)" / "Back to the shop" appear only on the pack haul, after the last card is flipped.

**Fix:**
- Hide "Open another" and "To collection" until **every** card is flipped. That can happen by tapping the cards one by one or with "Reveal all". With "Reveal all", show the buttons after the stagger finishes, not before.
- The back arrow in the header keeps working at all times.

**Tests:** buttons hidden while any card is face down; buttons visible after tapping all 5 cards one by one; buttons visible after "Reveal all" once the stagger is done.

**Not in scope:** the spec has "Reveal all" as an underlined text button, but the game makes it a big red button. Don't change it. Just mention it in your summary.

---

## 2. Card zoom: too slow, and it spins
Branch: `ui/fast-card-zoom`

**Problem:** opening and closing a zoomed card (the inspect view in the Collection, hand, board and pack haul) is slow and uses a spinning-card effect.

**Spec:**
- **Open:** the card grows from the exact spot of the card you tapped up to inspect size. Use FLIP: measure where the source card is, then animate only translate and scale. 180ms, `cubic-bezier(.2,.8,.2,1)`. No rotateX, rotateY or rotateZ: no flip, no spin.
- **Backdrop:** fades in over 150ms at the same time.
- **Close** (tap outside, back, or Esc): the reverse, shrinking back into its spot, 140ms ease-in. If the source card is no longer on screen, fade it out while it shrinks to 0.96.
- Animate only `transform` and `opacity`, never width, height, top or left. The card itself stays at opacity 1 the whole time.
- With `prefers-reduced-motion` on: no movement, just a 100ms crossfade.
- Keep the pointer tilt and the foil light once the card is open.
- **Do NOT change the pack-opening flip.** The rotateY when a face-down card is revealed is intended.
- Use one shared zoom for every screen, not a separate version per screen.

**Tests:** no rotate in the computed transform while the card opens; the open finishes within about 200ms; the card closes back into its spot.

---

## 3. Rename the finish "Vissa" to "Wavey"
Branch: `fix/rename-vissa-wavey`

Gandalf renamed the finish. Only the name changes: the look and the odds stay the same.

- Change the finish value (`'vissa'` → `'wavey'`), the CSS class (`.fin-vissa` → `.fin-wavey`), the asset (`vissa.svg` → `wavey.svg`) and every label players see: pack opening, Collection, Store drop rates, Market, slabs and the log.
- The reference is already renamed: `docs/design/card-face-final/` (`HANDOFF.md`, `card-face.css`, `assets/wavey.svg`, `WAVEY_PROMPT.md`).
- **Players already own Vissa copies.** Migrate saved data on load: every copy, slab, listing or Market price entry with finish `'vissa'` becomes `'wavey'`. Never delete or reset a copy. Add a unit test for the migration, including a save that has a Vissa slab listed on the Market.

---

## 4. Selling: 24-hour wait becomes 1 hour, and no daily sell limit
Branch: `fix/resale-wait`

**Problem:** after buying a card, Coert has to wait 24 hours before he can sell it. He bought two Holos by accident and is now stuck with them.

**Decided (Gandalf, 7 Dec):** keep a resale wait, but make it **1 hour**, and show the time that's left.

**Do this:**
1. **Find where the 24-hour wait comes from** and write down what it is attached to: the Store, the Market, raw cards or slabs. If other code depends on the exact 24 hours (a test, the server), adjust it to the new value. If you can't tell what it's for, **stop and report**.
2. **Set the wait to 1 hour.** Keep it in one config value, `resaleWaitMinutes = 60`, so Gandalf can change it later without a code change. The wait applies to quick sell and to listing for players.
3. **Show the timer.** On a copy or slab that's still waiting: a small "Can sell in 42 min" on the tile, and on the Sell button (disabled, with the time left), counting down live. When the timer ends, the button just becomes active. No reload needed.
4. **Add an undo for accidental buys.** For 2 minutes after a purchase, the purchase shows an "Undo" option: in the toast right after buying, and on that copy in the Collection or Slab Vault. Undo gives back the full price and reverses the Heat change from that purchase. It does not work once the copy has been used: put in a deck, listed, graded or traded. Keep the time in `buyUndoMinutes = 2`.
4b. **Remove the daily sell limit (decided 7 Dec, afternoon).** Coert hit a cap of 5 sales per day. The grading limit per day already throttles how many slabs enter the game, so the sell cap is redundant. Find the cap, then set it off: one config value `dailySellLimit = 0` (0 = no limit), for quick sell and player listings alike. Remove any "x of 5 sold today" UI. **Keep the grading limit per day exactly as it is.** Test: a player can sell 10+ cards in one day.
5. Copies that are already waiting under the old 24 hours: from now on they can be sold 1 hour after they were bought. Most of them, Coert's two Holos included, can then be sold right away.
6. Don't refund Coert's Holos in code. Once the wait is 1 hour, he can just sell them.

**Tests:**
- Selling is blocked before 1 hour and allowed after it. Use a fake clock, not a real wait.
- The timer shows the right time left.
- A copy bought more than 1 hour ago under the old 24-hour rule can be sold.
- Undo within 2 minutes refunds the full price and reverses the Heat.
- Undo is gone after 2 minutes, and after the copy has been listed or put in a deck.

---

## When you're done
For each branch, write a short summary: what changed and in which files, the spec that failed first and now passes, and screenshots of the pack opening (before and after reveal) and of the zoom. Also list anything you assumed or left open, especially where the 24-hour wait came from and how you changed it. Don't merge into `main`. Gandalf will review first.
