# Claude Code prompt — Mosjes tier 4/5 only + simpler tier 3

Paste everything below the line into Claude Code (repo root: `Mosjescardgame-2026`).

---

Read `docs/obby-2.0/card-tiers/Card Tier Style Reference.md` (updated 29 Oct 2026, see the update box at the top) and look at the images in that folder. Do **not** write code yet.

## The ruling (Gandalf, 29 Oct 2026 — do not re-open)

1. **Every Mosje is ★★★★ or ★★★★★. Nothing lower.** Two-star (or one- or three-star) Mosjes must not exist, in the data or in the renderer.
   - ★★★★ = tier 4: full art, plain even black frame, no shine (the "base" card).
   - ★★★★★ = tier 5: full art + holographic foil. The card editor's `foil: true` flag may also force tier 5.
   - Mosjes **never** use the boxed frame (tiers 1–3). Remove any temporary override that draws boxed Mosjes.
2. **Piecies, Snelle and Places** can be ★ to ★★★★★ (tiers 1–5). **Quests** have no rarity and are always tier 1.
3. **Tier 3 is simplified for readability:** keep only the thin rainbow **outer** ring (the inner line, about 1.25u instead of 2u). **Remove the rainbow ring around the art window.** The art window gets the same grey triple outline as tiers 1 and 2 (1px white 14 %, 3u black, 4u white 7 %). Lower the tier-3 card glow to `0 0 24u rgba(255,190,120,.08)`. Cosmos dots and sheen inside the art window stay, faint.

## Step 1 — investigate and report (no code)

- Find every place rarity is read or set: card data in `src/data/` (Mosjes especially), the card editor, `getRarityTier` (or equivalent), `styles/card-tiers*.css`, the renderer, `boosterEngine.js` (drop weights), `deck-builder.js` (`RARITY_COPY_LIMITS`), `modalManager.js` (`copyLimit`), and any tests or fixtures.
- **List every Mosje whose rarity is below ★★★★** (id, name, current rarity). For example, the live game shows Alyssa "Fissa Fissa!" at ★★ and Gandoe "The Unpredictable Wizard" at ★★★ in the hover panel; check where those values come from.
- Tell me what raising them to ★★★★ changes for deck copy limits and booster drop rates (Mosjes take the ★★★★ / ★★★★★ values, that is intended), and which tests or fixtures assume low-star Mosjes.
- Stop and wait for my approval of the list.

## Step 2 — implement (after approval)

1. **Data:** raise every Mosje below ★★★★ to `★★★★`. Keep existing ★★★★★ Mosjes as they are. Do not change any non-Mosje rarity.
2. **Tier helper:** Mosje → tier 5 if ★★★★★ or `foil: true`, otherwise tier 4, whatever the data says. Other types: tier = stars (1–5); Quests: 1.
3. **Guard rails:** a data test that fails if any Mosje has fewer than 4 stars; the card editor only offers ★★★★ / ★★★★★ for Mosjes (and keeps the foil flag).
4. **Tier 3 CSS:** remove the art-window rainbow ring; make the outer rainbow ring thin (about 1.25u); give the tier-3 art window the tier 1/2 grey outline; lower the glow as above.
5. **Docs:** update `card-spec.md` and any rarity notes in the repo to match the ruling (the style reference is already updated).
6. Do **not** touch game logic, Quests, drop weight values, copy-limit values or card backs.

## Step 3 — verify

- All existing tests green, plus the new Mosje rarity test and tier-helper tests (a Mosje with ★★ → tier 4; ★★★★★ → tier 5; `foil: true` → tier 5; Piecie ★★★ → tier 3).
- Render one Piecie, Snelle and Place at tier 3 and show me before/after screenshots: there must be one thin rainbow ring and no ring around the art.
- Render Alyssa and Gandoe in the hand and the hover panel: full art, tier 4 or 5, never boxed.
- Stop for my visual approval before committing. Commit on a new branch, not main.
