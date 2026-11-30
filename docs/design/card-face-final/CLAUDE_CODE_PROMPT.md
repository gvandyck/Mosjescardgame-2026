# Prompt for Claude Code: implement the final card face

Paste this into Claude Code from the repo root.

---

The MOSJES card face is signed off (30 Nov 2026). Everything is in `docs/design/card-face-final/` on branch `design/card-face-final`: `HANDOFF.md` (the decisions), `card-face.css` (the clean final CSS), `reference.html` (open it to see every kind and finish, with a live tilt section) and `assets/` (seigaiha, Obby confetti, Obby mark, pip glyphs).

Follow CLAUDE.md. Specifically:
1. Read `HANDOFF.md` and open `reference.html` in a browser (Playwright screenshot is fine) before anything else.
2. Start with `/gsd-discuss-phase`. Things to settle with me there: which renderer gets this first (the Bench v2 prototype card renderer or the live game's `src/ui` card renderer), where the card `number` comes from, and how a copy's `finish` is stored.
3. Work on a new branch from `main` (e.g. `ui/card-face-final`), never on `main`.
4. Copy the CSS and assets; don't restyle. If something you need isn't in the handoff, stop and ask me instead of inventing it.
5. Don't touch rules, card text (except "Basic Energy" → "Energy" on the Energy card itself), drop rates, copy limits or card backs.
6. Verify in a real browser with Playwright: one card of every kind and every finish at 440px and at hand size (88px), compared to `reference.html`. Then run the full verification sequence from CLAUDE.md (node --check, npm test) and keep it green.
7. Show me screenshots before merging.
