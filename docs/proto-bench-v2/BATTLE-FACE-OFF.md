# Battle screen, desktop: "A + fanned hand" (UI spec, 18 Dec 2026)

Gandalf's design for the battle screen on screens **1100 px and wider** (the same switch point as the rest of the app).
The phone layout (below 1100 px) is unchanged. Game logic is unchanged: only layout, the hand and where things sit.

## Decisions (main chat, 18 Dec)
1. **Hand click opens the card pop-up** (Play is there), as on the phone (Gandalf: B). Hover or keyboard focus lifts the card; on touch the first tap lifts, the second opens the pop-up.
2. **Selected Mosje:** clicking your own Mosje selects it (the Attacks panel shows it; a benched one shows its attacks greyed, "On de Bank"). Its pop-up: click it again once selected, right-click, long-press, or by keyboard Tab to it and press Enter twice (or Shift+F10 / the menu key). Their Mosjes: a click opens the pop-up. Targeting is unchanged (a click picks).
3. **Where the old bars' contents went:** abilities = buttons under Retreat; pick-a-target prompt + Cancel, Setup and Game over = the bottom-left turn spot; Auto battle "Skip to the result" = the End turn spot; Op Slot / Shhh popo notes = under the PLACE label.
4. **Switch point 1100 px.** Everything is drawn on a 1920x1080 stage and scaled with one factor, `k = min(width/1920, height/1080)`; the stage grows to fill other aspect ratios.
5. **No borders:** the LAST TURN chip gets a soft orange glow, KO circles are fills. The empty "De Bank" / "No Place" slot keeps the design system's `.tile.empty`.
6. **Log:** the Log button and the LOG edge tab both open the same drawer.

## Layout (stage px)
- Top bar (no panel): top 20, sides 32, 64 tall. Left: avatar 44, name Sora 800 17, "Hand · Deck · Discard", KO circles. Right: LAST TURN chip, Log, Menu (44).
- Board grid from top 104: columns `1fr 196px 1fr`, gap 36. Centre: their Active / VS line / your Active (`--aw` 196). Left: their Bench row, your Bench row, right-aligned (`--bw` 140, gap 14). Right: Place slot + "PLACE / SHARED" label; Attacks panel (glass, 420, radius 24, padding 18) next to your Active.
- Their attacks (Gandalf, 2 Jan 2027): the same panel, small (300 wide) and only to read, next to their Active. It shows what each attack does to your Active on their next turn, KO, and what Energy is missing. `js/ui/desk-foe.js`, test `foe-attacks.spec.js`. Not on the phone (no room): tap their Mosje.
- Hand fan (bigger, Gandalf 18 Dec: "teeny tiny"): real cards at `--hw` 230. Card i of N: `t = i - (N-1)/2`, scaled by `f = step/154` where `step = min(154, (1000-230)/(N-1))`; x = t·f·154, rotate = t·f·7deg, drop = 24 + 12·(t·f)² px, origin bottom centre, z-index rises left to right. At most 1000 px wide (rotated outer cards reach a little further), clear of both bottom corners. Lifted: rotate 0, 280 px, 6 px from the bottom, neighbours 52 px apart. The board starts at 96 with a 44 px VS row, so the resting hand never covers your Active or the Attacks panel. Transform only, 150 ms, none with reduced motion.
- Bottom left: turn line (mint dot + Sora 800 22), what's still allowed, your KO + Deck/Discard. Bottom right: End turn 260x64, 32 from the corner.
- Log drawer: 360 wide from the right over `--ui-scrim`; turns as caps headers, 3 px bar per line (orange = them, mint = you); filters All / Damage / "Bot only" (the opponent's name + only); close 44.

Code: `js/ui/desk-*.js`, `css/battle-desk.css`. Tests: `tests/proto-bench-v2/desk-fan.test.ts`, `desk-board.spec.js`.
