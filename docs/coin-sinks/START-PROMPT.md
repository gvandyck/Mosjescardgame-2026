# Short start prompt for Claude Code (8 Dec 2026)

Paste the block below into Claude Code.

```
Bench v2 work. All plans for today are on the branch origin/docs/coin-sinks (git fetch first).
Read, in this order:
1. docs/proto-bench-v2/FIX-slab-numbers-8-dec-2026.md: a bug, do this first (unique cert per slab, a "No." for every grade 10).
2. docs/coin-sinks/PLAN.md: coin sinks and player level, phases 0 to 8.
3. docs/coin-sinks/PROMPT.md: what to build after the fix (phase 0 coin ledger, then the phase 1 level logic, no new screens).
4. docs/coin-sinks/DESIGN-TODO.md: screens wait for these designs; don't build them yet.

Rules: follow CLAUDE.md (gsd-discuss-phase first, reproduce bugs first). One branch per job from origin/bench-live
(fix/slab-numbers, then feature/coin-ledger, then feature/player-level). Never push to bench-live or main without my
OK: bench-live deploys the live site. Keep all Bench v2 tests green. Ask me when something is unclear.
Start with the slab numbers fix: tell me what you found before you change code.
```
