# Prompt for Claude Code: implement the 30 Nov 2026 design package

Paste this into Claude Code from the repo root (branch `design/card-face-final`).

---

The MOSJES card face is signed off (30 Nov 2026), together with the finishes, the booster pack, the slabs and the brand colour. Everything is in the repo:

- `docs/design/card-face-final/` — the source of truth:
  - `HANDOFF.md` — every decision (start here), with links to the two updates below.
  - `card-face.css` — the final card CSS, clean. `reference.html` — every kind and finish rendered with the real art (open it in a browser).
  - `PACKS-UPDATE.md` — the Eclipse booster in black + Obby red, the drag-to-rip, face-down glows, odds (Confetti 1 in 100 packs, any card, every pack).
  - `SLABS-UPDATE.md` — grade odds (10: 6%, 9: 14%), the card shows its condition per score, the red Obby grail slab for a Confetti 10.
  - `assets/` — seigaiha, Obby confetti, Obby mark, Eclipse pack, pip glyphs (P/D/C/S).
- `docs/design/styleguide/` — a full copy of the MOSJES Design System (README, `tokens.json`, every component's README and a working `preview.html` that uses the repo's art and fonts). The new or updated previews are **PackOpening**, **Store** and **SlabGrades**.
- The 29 Nov project docs "Booster Pack and Rip Handoff" and "Holo Card Handoff" are still the base for behaviour; the two update files above say what changed.

**When sources disagree:** `docs/design/card-face-final/` wins, then the styleguide READMEs, then the older previews (Card, Collection, Slab, SlabReveal previews still show the 28–29 Nov look).

Follow CLAUDE.md. Specifically:
1. Read `HANDOFF.md`, `PACKS-UPDATE.md` and `SLABS-UPDATE.md`, and open `reference.html` plus the PackOpening, Store and SlabGrades previews (a Playwright screenshot is fine) before anything else.
2. Start with `/gsd-discuss-phase`. Settle with me: which renderer gets the card face first (Bench v2 prototype or the live `src/ui` renderer), where the card `number` lives, how a copy stores `finish` and its four condition scores, and the order of the work (suggested: card face → finishes → pack + rip → slabs).
3. Work on new branches from `main` (e.g. `ui/card-face-final`, `ui/booster-rip`, `ui/slab-grades`), never on `main`.
4. Copy the CSS, tokens and assets; don't restyle. Keep pack size, price, finish odds and grade odds in one config so they can be tuned. If something you need isn't in these docs, stop and ask me instead of inventing it.
5. Don't touch rules, card effects or card text (except "Basic Energy" → "Energy" on the Energy card itself), copy limits or card backs.
6. Verify in a real browser with Playwright: every card kind and finish at 440px and 88px against `reference.html`; the rip with mouse and touch; a slab at grades 10, 7 and 3 and a Confetti 10. Then run the full verification sequence from CLAUDE.md (`node --check …`, `npm test`) and keep it green.
7. Show me screenshots (and a GIF of the rip) before merging.

Known content issue (not for this work, but don't ship it to print): `assets/piecie-art/Redbull.jpeg` shows the real brand; Rebouleh needs new art.
