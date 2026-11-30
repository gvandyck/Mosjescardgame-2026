# Slab

A graded card: one of your cards sealed in a **clear plastic case** with a white grading label on top (Bench v2 screen 7, Slab Vault, 29 Nov 2026). Code: `prototypes/bench-v2/css/screens/slabs.css` and `js/app/slabs.js` (`slab()`).

- **Gandalf's rule: the case is clear.** No coloured or dark case. The case is a faint glass sheen (`--slab-case`: a light diagonal gradient) with a 1px white line and an inner highlight. **Only the card is foil** (`.foil`): a soft rainbow tint in `color-dodge` that drifts, plus a light sweep (`.shine`). Never blur over the card.
- **Updated 30 Nov 2026:** the card inside shows its own condition (off-centre print, corner wear, scratches, print banding; a 10 is spotless), and a **Confetti 10** gets the only red slab, the **Obby grail**. Spec and preview: **SlabGrades**. New grade odds: 10 → 6, 9 → 14 (rest unchanged).
- **Glow around the case grows with the grade:** 10 = `--slab-glow-10` (pink + blue, the rainbow one), 9 = `--slab-glow-9` (gold, `ui-coin`), 7–8 = `--slab-glow-7` (soft white-blue), 6 and lower = none. Classes `.mslab.g10 / .g9 / .g7 / .glow`.
- **Label** (`.mslab-label`): `--slab-label` (#f1f0f7) with dark text: "MOSJES GRADING", the card name · epithet, the cert number ("Cert 00003"), and on the right the grade (Sora 800) with its word: 10 GEM MINT, 9 MINT, 8 NM-MT, 7 NEAR MINT, 6 EX-MT, 5 EXCELLENT, 4 VG-EX, 3 VERY GOOD. A 10 is the only rainbow number (`.slab-rainbow`, `--slab-rainbow`).
- **Size is one variable:** `--sw` (slab width). The padding is 4% of it, the label text scales with it, and the card inside is `--cw: calc(var(--sw) - 2 * var(--slab-pad))`. Vault tile ~180–196px, hero 190–230px, detail 290–380px.
- **Grade report** (`.report .parts .part`): four scores, Centering, Corners, Surface, Print. **The grade is the lowest of the four**; that score is marked (`.part.low`, `ui-coin` ring and number). On desktop each score has a short "what it means" line.
- **Showcase** (`.pin`): one slab the player picks ("Make it my showcase"); it sits big in the vault hero and gets a small gold "Showcase" pill on its tile.
- Class names are `.mslab*` on purpose: the Collection screen has its own small `.slab` for its read-only row.
