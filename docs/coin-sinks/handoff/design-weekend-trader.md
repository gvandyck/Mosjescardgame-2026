# Design: the Weekend Trader screen (design chat, 8 Dec 2026)

Canvas, boards 6 and 7: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided, one page. It can be built.**

Rules and API: `code-slab-extras.md` on `feature/slab-extras`.

## Said by Gandalf
- His name is **Weekend Trader** (8 Dec). Trade and paid signing happen there.
- **One page**, no tabs (8 Dec).
- The player picks the pen: **silver 100.000, gold 150.000** (see `design-autograph.md`).

## As drawn
- One page: who he is and until when, this weekend's ask with the prize slab, then
  "Your name on a slab" (both prices, how many of 5 are left).
- Trade: pick (only slabs that fit; gold tick on the picked ones; total sell value against the minimum) →
  warning ("You lose these 2 slabs…", plus a line if one is signed or on your profile) → reveal.
- Away: "Back Friday 18:00", no ask. After your trade: only the autograph part.
- Sign: two pen buttons (silver, gold, each with its price), try your name on a slab → warning ("for good") → done. Blocked states are a greyed button with the reason.
- The Traded Slab has **no "No."**: nothing under its 10.
- His picture is a placeholder circle ("art to come"). The Dutch one-liners are placeholders too.
- Computer: ask and prize left, autograph right.

## Not drawn
- The way in (a banner in the Lobby and on the Market) and the trade animation.
- A Traded Slab's own slab page (code: hide Sell and Put up for sale).

## CSS notes
Phone parts as in the Studio screen (`.phone`, `.panel`, `.btn`, `.warn`). New: `.pens` / `.pen` (picked = fill and gold glow), `.pk` (picker tile; picked = fill, gold
glow and a round gold tick, no border), `.kicker` (small caps label). Exact CSS: board 6's `<style>` block.
