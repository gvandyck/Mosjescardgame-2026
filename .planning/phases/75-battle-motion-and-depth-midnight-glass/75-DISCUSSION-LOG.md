# Phase 75: Battle Motion and Depth (Midnight Glass) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-05
**Phase:** 75-battle-motion-and-depth-midnight-glass
**Areas discussed:** Target game, overall direction, attack, bot pacing, speed setting, scope, KO, intro, turn change, win/lose, card played, screen transitions, haptics, Fast mode

---

## Target game

| Option | Description | Selected |
|--------|-------------|----------|
| Bench v2 | prototypes/bench-v2 on ui/card-face-final; guide rewritten around Midnight Glass | ✓ |
| Live 2.0 game | game.html + styles/, after the 2.0-A.14 release | |
| Both, one guide | Shared motion section, a section per design system | |

**Notes:** Roadmap placement: Gandalf said "just do it now, make sure to include in roadmap somewhere though", so it was added as Phase 75 in a new "Bench v2 prototype track" section, outside v2.1.

## Overall direction (area selection)

**User's choice (free text):** "make everything slow/loud. Its a game we can go bold and big!", applied to all four offered areas (moments, bot pacing, speed setting, outside battle).

## Attack

| Option | Description | Selected |
|--------|-------------|----------|
| Full lunge + screen shake | Lunge, board shake, big red number, HP drains; ~900 ms | ✓ |
| Lunge, no screen shake | Only the defender shakes | |
| Card zoom attack | Card zooms to centre with attack name, then hits; ~1.5 s | |

## Bot pacing

| Option | Description | Selected |
|--------|-------------|----------|
| Step by step | Each bot action plays in order with a short pause | ✓ |
| Step by step, tap to skip | Same, tap fast-forwards | |
| Everything at once | One combined animation | |

## Speed setting

| Option | Description | Selected |
|--------|-------------|----------|
| Normal / Fast / Off | Menu setting next to Pop-ups; Off = reduced motion | ✓ |
| No setting | Only the system reduced-motion setting | |

## Scope outside battle

| Option | Description | Selected |
|--------|-------------|----------|
| Battle + screen transitions | Includes bold transitions and VS intro | ✓ |
| Battle only | Transitions later | |

## Knock Out

| Option | Description | Selected |
|--------|-------------|----------|
| Shatter + KO slam | Flash, crack, fall, huge KNOCK OUT, screen shake; ~1.5 s | ✓ |
| Desaturate + drop | Grey, sink, KO stamp; ~900 ms | |
| Card burns away | Red embers dissolve | |

## Battle intro

| Option | Description | Selected |
|--------|-------------|----------|
| VS splash | Actives slide in, VS crashes in, glow flares, board deals; ~2 s, skippable | ✓ |
| Board deals in | No splash; ~1 s | |

## Turn change

| Option | Description | Selected |
|--------|-------------|----------|
| Full-width sweep | YOUR TURN / THEIR TURN across the middle; ~1 s, unblocks after ~400 ms | ✓ |
| Bold top banner | Existing banner pops bigger; ~500 ms | |

## Win/lose

| Option | Description | Selected |
|--------|-------------|----------|
| Victory blast | Rainbow Obby-head confetti, giant VICTORY, coins count up; DEFEAT slam | ✓ |
| Bold popup only | Result popup scales in with glow | |

## Card played / Energy attached

| Option | Description | Selected |
|--------|-------------|----------|
| Fly + slam + burst | Fly to target, overshoot slam, colour ring; ~600 ms | ✓ |
| Show card first, then fly | Zoom to centre first; ~800 ms more | |

## Screen transitions

| Option | Description | Selected |
|--------|-------------|----------|
| Bold slide + red wipe | Depth slide; Obby-red wipe into battle; ~400–600 ms | ✓ |
| Fade + scale | Quick crossfade; ~250 ms | |

## Haptics

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, on big moments | Buzz on hits, longer on KO and victory; off with speed Off | ✓ |
| No vibration | Visual only | |

## Fast mode

| Option | Description | Selected |
|--------|-------------|----------|
| Same moments, half time | Everything plays at ~50% | ✓ |
| Only the big ones | Skip small moments | |

## Claude's Discretion

- Easing curves and exact durations, shake amplitude, how the shatter is drawn, effect detection and queue design, vibration patterns, a bolder target pulse.

## Deferred Ideas

- Sound effects (own phase).
- Motion/consistency fixes for the live 2.0 game (`styles/`).
