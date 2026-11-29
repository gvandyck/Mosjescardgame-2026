# The list of all attacks and effects (Effect Index)

When Gandalf asks for **"a list for all attacks and effects"** (or "the effect list", "the attack list", "the effect index"), this folder is what he means.

| File | What's in it |
|---|---|
| `effect-index.md` | **Start here.** Every effect ID (the verb a card does, e.g. `MP_GAIN`, `DRAW`, `BENCH_DAMAGE`), how many cards use it, whether it is **Shared** (2+ cards) or **Single** (1 card), and which cards those are. Also lists durations, triggers and conditions. |
| `card-list.md` | One row per card: which effect IDs it uses and whether all of them are shared. Covers Piecies, Snelle, Places, Mosje abilities, Personal Quests, plus the Bench prototype cards and attack ideas. |
| `effect-index.json` | The same data for code: `effects` (by ID) and `cards` (with full card text). |
| `build_index.py` | Regenerates all of the above. |

## Why it exists
**One handler per effect ID, never one per card.** Before writing code for a card effect or attack, look up its effect ID here:
- **Shared** → a handler probably already exists (or should). Reuse it with parameters (amount, target, duration, trigger, friend bonus).
- **Single** → check the "fold into" column first. Most singles are a variant of a shared handler.
- **Bench ↔ Core twins** (e.g. `HEAL` = `MP_GAIN`, `DAMAGE_REDUCE` = `MP_SHIELD`): write one handler with a `resource: "MP" | "HP"` parameter.

## Status
Reference only, not a ruling. Card texts are owned by the Wording Pass (`docs/obby-2.0/wording-pass.md` on branch `card/mosje-roster-7nov`). Bench cards and attack ideas are exploration, not FINAL. Generated 29 Nov 2026.

## Updating it
Tag new cards with existing effect IDs first; only add a new ID when no existing handler fits. Then rerun:

```bash
python3 -I docs/effect-index/build_index.py <path to docs/obby-2.0/handover/cards.json> docs/effect-index
```

`cards.json` lives on branch `card/mosje-roster-7nov`. The Bench cards and attack ideas are tagged by hand inside `build_index.py` (the `BENCH` list). After the run, split `effect-index.md` at "## 4. Card list (core)" into `effect-index.md` and `card-list.md` (same as the current files), or ask Claude to do it.
