# Phase 68: Planning Reconcile, Versioning and Branch Plan - Context

**Gathered:** 2026-11-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Get everything in place to build milestone v2.1: planning files that match reality, one working branch that starts from the live game (2.0-A.3) and holds the 15 Nov design, the phone work parked safely, and the version, tag and changelog rules. No card data, engine or UI work in this phase.
</domain>

<decisions>
## Implementation Decisions

### Phone work (Phase 65)
- **D-01:** Phase 65 is parked. Branch `ui/mobile-play-65` already points at dd246ac (the 25 unpushed commits, 2.0-A.4..A.13).
- **D-02:** Commit the loose 65-10 leftovers onto `ui/mobile-play-65`: `game.html`, `index.html`, `scripts/live-smoke-obby2.mjs`, `manifest.webmanifest`, `assets/icons/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `scripts/make-app-icons.mjs`, `tests/shell/pwa-manifest.test.ts`. Do not commit unrelated untracked files (`Owners Downloads/`, `design-lab/`, `assets/Card art.zip`, `_perf.out`, `*.tmp.config.js`, `try-arena.html`, `.verify-161dfb4/`, `design/*`, `docs/obby-2.0/card-tiers/`, `.claude/*`); leave them where they are.
- **D-03:** After D-02 is verified (branch contains the commits and the files), set local `obby-2.0` back to `origin/obby-2.0` (e1c226b, 2.0-A.3). Check first that `git log origin/obby-2.0..obby-2.0` is fully contained in `ui/mobile-play-65`.
- **D-04:** Push `ui/mobile-play-65` to GitHub as a backup (it does not deploy).

### Working branch
- **D-05:** Working branch `feature/v2.1-design-update`, cut from `origin/card/mosje-roster-7nov` (which contains PR #12 `card/physical-rename`). Push it to GitHub (does not deploy). All v2.1 phases commit here.
- **D-06:** PR #12 stays open and is folded into the single release PR (`feature/v2.1-design-update` → `obby-2.0`) in Phase 74. Nothing is pushed to `obby-2.0` before Gandalf's go in Phase 74.
- **D-07:** Record the baseline on the working branch: syntax check clean, `npm test` with the known old-roster failures (handover says 35 of 2,492). Do not fix them here (Phase 69).

### Versioning
- **D-08:** `APP_VERSION` format `2.0-<slice>.<n>` stays (guarded by `tests/shell/app-version.test.ts`). The working branch is set to `2.0-A.14` from the start; that is the number of the first design-update release. A.4–A.13 were phone builds, never live.
- **D-09:** Every deploy on `obby-2.0` gets a git tag equal to its version. Tag the already-live builds after the fact: `2.0-A.1`, `2.0-A.2`, `2.0-A.3` (find the commits by their APP_VERSION bump; A.3 = e1c226b). Push the tags.
- **D-10:** `docs/obby-2.0/CHANGELOG.md`, short and player-first. Per version: `## <version> — <date>`, **For the player** (3–6 bullets), **Rules / cards:** one line, **Phase:** one line. Backfill A.1–A.3 from the 64 / 64.1 summaries; one note that A.4–A.13 were phone builds that never went live; an "Unreleased — 2.0-A.14" entry that later phases fill in.

### Docs
- **D-11:** Add a "Rulings" section to `docs/obby-2.0/handover/rules.md` (dated entries); every answer Gandalf gives on a rule or card during v2.1 goes there.
- **D-12:** Light update of the repo `CLAUDE.md`: keep every working rule; fix stale facts (TypeScript engine / `src/effects` / `src/cards` paths, the old simulation command → `npm run test:sim`, "536 tests", "don't touch the engine until Phase 6", the stale state table) and add a v2.1 pointer to `docs/obby-2.0/handover/README.md`. Show Gandalf the diff in plain words.
- **D-13:** Planning files (`PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`, phase folders 63–68) were updated in the working tree on 2026-11-15 and must be carried onto the working branch unchanged (`commit_docs` is false; the tracked copies on the design branch are older and say "next: Phase 63").

### Claude's Discretion
How to carry the planning files across the branch switch (stash, copy, or commit), and the exact wording of the changelog backfill.
</decisions>

<canonical_refs>
## Canonical References

- `docs/obby-2.0/handover/README.md` (on `origin/card/mosje-roster-7nov`) — scope, deploy facts, test baseline
- `docs/obby-2.0/handover/claude-code-prompt.md` — the Versioning and "Rules that stay" sections
- `docs/obby-2.0/handover/rules.md` — gets the Rulings section
- `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md` (RECON-01..05), `.planning/STATE.md`
- `.planning/milestones/v2.0-STATE-at-switch.md` — the v2.0 state before the switch
- `.github/workflows/deploy-obby2.yml` — deploys on push to branch `obby-2.0` only
- `CLAUDE.md` — repo rules
</canonical_refs>

<code_context>
## Existing Code Insights

- `src/version.js` holds `APP_VERSION`; `tests/shell/app-version.test.ts` guards the format.
- A trial merge of local `obby-2.0` (phone work) and the design branch is conflict-free today (checked with `git merge-tree`), useful when Phase 65 is picked up again.
- The design branch touches 183 files outside docs (renames across `src/` and `tests/`).
- Live site reports `2.0-A.3`; there are no `2.0-*` tags yet.
</code_context>

<specifics>
## Specific Ideas

Changelog entry shape Gandalf picked:
```
## 2.0-A.14 — 2026-11-xx
**For the player**
- Win by completing a Personal Quest
- Three new starter decks: Physical, Digital, Creative
- Gear and pets attach to a Mosje (max 2)
**Rules / cards:** level-up to 10 MP, type triangle, Resilient; 86 starter cards
**Phase:** 68–74 (v2.1)
```
</specifics>

<deferred>
## Deferred Ideas

- Phase 65 plan 11 and re-fitting the phone layout to the new board: after v2.1.
- `cards.json` gaps (two Personal Quests with type null, "Coert, Tech Savant" name, templates as a string): Phase 69 discuss.
</deferred>

---
*Phase: 68-planning-reconcile-versioning-and-branch-plan*
*Context gathered: 2026-11-15*
