Update the final card designs (Tiers 7/8 style) for **Obby Card Game 2.0** and add a new **reference sheet**: every card type and subtype, at every allowed tier, on one page I can keep pointing back to.

**Read first** (in the repo `Mosjescardgame-2026`): `docs/obby-2.0/card-tiers/Card Tier Style Reference.md` (updated 29 Oct 2026), `docs/obby-2.0/card-tiers/board-option-b/Obby Card Game 2.0 - Rules and Decisions.md`, and the real card data in `src/data/` for examples. If something is unclear or missing, ask me instead of guessing.

**What's new in 2.0, and how the card face must show it:**
- **Energy is the cost.** A plain number top-left with `COST` under it, no box, and 0 shows `0`. Placing a card is free; activating it costs Energy (+1 per turn, unspent Energy carries over, max 6).
- **Mosjes:** the summon cost shows only on the hand card. Footer: **Power** bottom-left, `LVL n` chip + `FIGHTING/DIGITAL/ARTISTIC MOSJE` in the middle, **MP** bottom-right. The text box ends with the level table (`L1 Power 10 · Phys ★★ …`, `L2 …`, `L3 … · HOLD`). The current level is bright, the other levels are dimmed.
- **Rarity rule:** Mosjes are **only ★★★★ (tier 4) or ★★★★★ (tier 5, foil)**. Two-star Mosjes do not exist. All other types can be tier 1–5. Quests are always tier 1.
- **Tier 3:** one thin rainbow **outer** ring only, with no ring around the art window.
- **Piecie:** tag under the pill (`FOOD`, `GEAR`, `SUBSTANCE`, `PET`, else `ATTACK` / `MP` / `UTILITY`), a `Needs: …` line when it has a requirement, and a `STAYS` chip when it stays. Rule reminder: placed face-down for free, it waits 1 turn, then you pay its cost to activate it.
- **Snelle:** `INSTANT · ANY TURN`, cost, `Needs: …` when it has one. It can only be played with a free Piecie slot.
- **Place:** `Good for: X · Bad for: Y` and `Only 1 in play`.
- **Quest:** dice need in place of a cost (`4+`, `2× 4+`), `Rolls: …`, `+WIN` / `−LOSE`, and two fail pips. On the board we now use **one shared Quest theme** (the type shows as text only). Show that version next to the stack-colour version.

**The sheet (new board, one row per type/subtype, tier 1 → 5 left to right, real cards from `src/data/`):**
- Mosje Fighting / Digital / Artistic: tiers 4 and 5 only. Leave the tier 1–3 cells empty with "not used for Mosjes".
- Piecie: one row per tag (FOOD, GEAR, SUBSTANCE, PET, ATTACK, MP, UTILITY), tiers 1–5.
- Snelle and Place: tiers 1–5.
- Quest Fighting / Digital / Artistic: tier 1, in both the stack-colour version and the one-theme version.
- Under each row, a one-line caption naming the card used and anything special about that subtype.

Keep the existing tokens (Sora + DM Sans, type colours, #050505 base, seigaiha texture as on Tiers 7/8). Board look for context: https://claude.ai/artifact/VG3iSUiuYLu89HeMJtYzoq (page "Option B · MOSJES Arena", board v2.4c).
