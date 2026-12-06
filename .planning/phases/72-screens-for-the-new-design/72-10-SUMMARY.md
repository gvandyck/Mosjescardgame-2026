# Phase 72 Plan 10: Honest ability names Summary

Activation banner and log use the data's real `abilityName` (else "<First name> ability" / "<Mosje> uses its ability"); 9 of the 15 starter Mosjes got a new or empty `abilityName`.

## Changes
- `src/ui/abilities/getAbilityBannerName.js`, `getAbilityLogLine.js` (pure helpers).
- `src/main.js`: resolver and the "Used ability" log line only (the Effect line stays).
- `src/data/mosjes.js`: `abilityName` only, 9 starter rows.
- Tests: `tests/ui/ability-banner-name.test.ts`, `tests/data/starter-ability-names-2-1.test.ts` (seen red on 5 stale names), `tests/ui/ability-banner.spec.js` (seen red: chip said "Once per turn").
- `tests/ui/mosje-ability-flow.spec.js`: stale test "Wizard shows no Ability chip" (false since 71-12, the Wizard has an ability) now uses Alyssa as the trigger-only Mosje.

## The 15 names (CC-11)
| id | old | new | why |
|---|---|---|---|
| mosje_chris_ddr | Perfect Combo Chain | Free Piecie | text is a free extra Piecie activation |
| mosje_alyssa_bulldozer | Unstoppable | keep | still fits |
| mosje_jeffrey | Brute Force | (empty) | passive: holds 3 attachments |
| mosje_michelle | Tough Gamble | (empty) | passive: loses less MP |
| mosje_ronald_chef | Strategic Insight | (empty) | passive: first food +10 MP |
| mosje_coert_tech | Extra Resources | Extra draw | text is an extra draw |
| mosje_gandoe_wizard | Chaos Roll | Top 3 | top-3 pick |
| mosje_youri | Speed Activate | keep | fits |
| mosje_fps_coert | Headshot Precision | keep | fits (Quest win roll, hit opponent) |
| mosje_fps_west | Tactical Analysis | Look at hand | looks at hand |
| mosje_ming_natural | Lucky Draw | keep | reveal and draw |
| mosje_jeffrey_gambler | High Stakes | keep | stake Energy |
| mosje_dj_8020 | Lucky Beats | Reroll | reroll dice |
| mosje_binti | Cutting Words | keep | fits |
| mosje_ronald_mastermind | Master Plan | Fewer dice | target rolls 1 die less |

## Results
- `npm test`: 255 files / 3481 tests green; ronald-kip-stacking 13 green.
- Playwright (headless 1920x1080): ability-banner 2/2, mosje-ability-flow 3/3, mosje-ui-offers-2-0 all green (6 passed with the 7 flow tests minus the one fixed).
- Screenshot: `C:/Users/Gandoe/Documents/GitHub/Mosjescardgame-2026/.planning/phases/72-screens-for-the-new-design/shots/72-10-ability-banner.png` (taken after the Wizard's pick pause, when the chip appears; may show the chip mid-animation).

## Deviations
- The plan asked for an empty-name Mosje with a chip; none of the empty-name Mosjes has a button ability, so the fallback is covered by unit tests and the Playwright spec uses Wizard ("Top 3") and Ming ("Lucky Draw").
- Banner chip is only shown after the ability's pick pause completes (existing behaviour), so the spec answers the pause first.

## Self-Check: PASSED
