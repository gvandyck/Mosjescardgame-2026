# Claude Code prompt: coin sinks and player level, start (8 Dec 2026)

Paste this into Claude Code as is.

---

Read `docs/coin-sinks/PLAN.md` and `docs/coin-sinks/DESIGN-TODO.md`, then `docs/proto-bench-v2/STATUS.md` and
`docs/slab-market/LOOPHOLES.md`. This work is on Bench v2 (`prototypes/bench-v2/`, live branch `bench-live`).

**Today: phase 0 (coin ledger and event log) and the logic of phase 1 (player level).** No new screens for phase 1 yet:
its designs are not signed off. Show the XP and level only in the dev panel for now.

Ground rules:
- Run `gsd-discuss-phase` first, as CLAUDE.md says. Ask me what is unclear; the open choices in PLAN.md §5 have
  defaults you can use.
- Branch `feature/coin-ledger` from `origin/bench-live`, then `feature/player-level` from that. Never commit to `main`
  or `bench-live`. A push to `bench-live` deploys the live site: do not merge until I say OK.
- Every number in `prototypes/bench-v2/js/app/sinks-config.js`.
- New save fields and shared-profile fields go into `firestore.rules` with bounds. Tell me when the rules need a deploy
  before the code.
- Before you build, tell me in a few lines: every place in the code that changes coins today, and how you will put an
  event log under it without breaking the market tests. Then wait for my OK.
- Tests: every coin change carries a reason (a test fails if one doesn't); every XP source and its daily cap; a
  buy-then-sell loop gives no XP; the level curve; the free pack every 5 levels. All existing Bench v2 tests stay green
  (`npx vitest run tests/proto-bench-v2` and the Playwright config in `tests/proto-bench-v2/`).
- When done: a short summary of what changed where, and update `docs/proto-bench-v2/STATUS.md` with a dated note.
