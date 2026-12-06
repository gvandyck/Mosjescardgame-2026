# 69-01 SUMMARY: starter Mosjes, Piecies, Snelle, Places in src/data

Commit d79d57e on feature/v2.1-design-update (not pushed; `.planning/` and `src/version.js` untouched).

- Guard test `tests/data/starter-set-2-1.test.ts` (94 tests: 15 Mosjes, 59 cards, pending list, archive). Written first: 92 failed / 2 passed before the data work, 94/94 after.
- Mosjes: 15 starters get type, start MP (Alyssa 0 -> 10), Power per level, trait rows, ability text, cost, rarity ★★★★. Ids, abilityId, synergy fields, art untouched.
- 42 existing starter cards: name, description, cost, rarity, `tag` (food/gear/pet/substance, else null), new field `piecieKind` on Piecies (food/gear/pet/substance/attack/trick). Legacy `subtype` (e.g. "ATTACK") untouched.
- 17 new cards added (11 Piecies, 1 Snelle, 5 Places: Dancepad, Rugbybal, Koksmes, Ronald's Fles Fireman, Schetsboek, Hawaii Pizza, Headset, MagicPrompt, Hawaiishirt, Blikje Monsteros, Zwoele Ming Power = 11 Piecies; Chris's Handdoek = Snelle; 5 Places). Ids `piecie_/snelle_/place_<slug>`, effectIds `effect_<slug>`, placeholder art, `isBoosterOnly: false`. Activating one only logs a warning (piecie/snelle runners and `resolvePlaceEffect` tolerate unknown ids). Ids listed in `src/data/pendingStarterEffects.js` (`PENDING_STARTER_EFFECTS`) for Phase 71.
- 17 archived cards: `disabled: true` (2 were already disabled), data kept.
- Sync is `scripts/obby2/syncStarterSet.mjs` (idempotent, uses the Phase 53 `patchCard`); kept.
- `npm test`: baseline 35 failed / 2492 passed (16 files); now 91 failed / 2495 passed (+ the 94 new guard tests passing, 36 files). 20 files newly fail, 8 more fail in more tests; all are old-roster/old-text/count pins (piecies-coverage expects 73 Piecies, card-v1-* use old texts, card-list-2-0-*, card-coverage, bot, player-facing-places, etc.) for plan 69-03. Nothing weakened or restored.

## Judgement calls
- Legacy `subtype` for new Piecies: food MOMENTUM-GAINING, gear/trick UTILITY, substance SUBSTANCE. New Places use trigger `PASSIVE`.
- `givesMP` set false on 12 existing cards whose new text gives no MP (Late Night Döner, Ctrl+S, Spiegelen, Kladje, Boosterpackkie, Stookerino, Those Eyelashes, Bowie & Stormey, Mouse, Dumbbells, Oh nee toch niet, Aansteker). `stays` and `tags` left alone.

## Questions for Gandalf
1. Dikke Plaat is in a starter deck but its data has `isBoosterOnly: true`; left as is (not in the plan). Should it become false?
2. Late Night Döner is subtype food but no longer gives MP: does Ronald's "first food Piecie +10 MP" still apply to it? (text taken literally).
3. Several texts name friends by first name only ("A Chris", "An Alyssa", "A Ronald", "A Ming", "A Youri", "A Gandoe"): taken literally; handlers in Phase 71 need to know whether that means any Mosje with that first name.
4. Hawaii Pizza ("With a Coert on your field") and Boosterpackkie: same first-name reading.
