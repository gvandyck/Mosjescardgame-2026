# Mosje art: face profiles and photo ideas (handoff, 5 Dec 2026)

**Status:** draft reference material, docs only. Nothing here changes the rules, card text or code, and nothing is FINAL.

## What this is

Gandalf built a photo library of the friend group in the **Mosjes Face Profiles** tagger (a private claude.ai artifact):
https://claude.ai/artifact/ToB4qkTMXX8EbDBuJrs3rp

In it, each photo has:
- **face tags**: a box around a face, named with a Mosje
- **Mosje alt ideas**: an idea attached to one person's tag (e.g. "Scumbag Gandoe")
- **card ideas**: an idea attached to the whole photo, with a card type and the Mosjes involved (e.g. "The Cheers")

From that library Claude wrote:

| File | What's in it |
|---|---|
| [`profiles.md`](profiles.md) | A look profile per Mosje (face, hair, glasses, style, stand-outs), a plain description for any image tool, a ready Midjourney prompt and an "avoid" list |
| [`card-ideas.md`](card-ideas.md) | Every idea from the photos, **in Gandalf's exact words**, with Claude's suggestions kept apart |

**The photos themselves are not in this repo**: they're private pictures of real people and stay in the tagger.

## The library at a glance (5 Dec)

- **54 images**: 46 photos + 8 WhatsApp stickers; 2 photos untagged (the pergola shots 58777 / 58778, duplicates of tagged ones)
- **111 face tags** across **14 Mosjes**
- **11 ideas**: 3 card ideas (all still *Undecided* on type) + 8 Mosje alts

| Mosje | Tags | Profile confidence |
|---|---|---|
| Gandoe | 12 | High |
| Cless | 12 | High (1 tag to check, see below) |
| Binti | 10 | High |
| Michelle | 10 | High |
| Chris | 9 | High |
| Ronald | 9 | High |
| Coert | 8 | High |
| Youri | 8 | High |
| West | 8 | Medium (two different looks) |
| Alyssa | 4 | Medium |
| Jisca | 4 | High |
| Ming | 3 | Low |
| Aad | 2 | Medium (very distinctive) |
| Jeffrey | 2 | Low |

## Things to check (open)

1. **Cless tag on 58764** (the hug photo by the sofa): that crop looks like a different person from his other 11 tags. Check the tag; it may belong to someone else. Until then, leave it out of Cless's art.
2. **West has two looks**: now = shoulder-length hair + full beard; older (Greece, Tequila Party sticker) = short dark hair, stubble, wraparound sunglasses. The profile uses the current look; the older one suits a throwback alt. Confirm which is canonical.
3. **Ming and Jeffrey** need one close, well-lit face each before final art. Jeffrey's only usable face is in a dim bar photo.
4. The three card ideas are still **Undecided** on type; Gandalf picks.
5. **Roster change:** Martin and West are the same person; the roster now uses **West** only. **Aad** (Gandalf's father) was added as a new Mosje.

## Patterns worth knowing for the design work

- **Greece trip** produced three ideas (The Cheers, Gewoon Gezellig, Scumbag Gandoe): a possible small themed set (Place + Piecie + alt).
- **"Hard gaan"** appears twice (Gandoe & Chris, Michelle): could be one shared theme / Equip / Special Energy instead of two one-offs, in line with the existing substance Energies.
- **Aadje** ties straight into the existing *Geen Raad? Vraag Aad!* Quest.
- **Welloe Jeffrey** can play on "Welloe" already being the game's word for the discard pile.
- **Brands:** two ideas mention real brands/venues (a designer hat, a restaurant). On cards, describe them generically, per the no-real-brands rule.

## How to continue

1. Fix the open checks above in the tagger (Tag tab).
2. Add photos for Ming and Jeffrey; anyone can be re-profiled.
3. In the tagger, **Profiles → Generate profile** has Claude write a fresh profile from the current tags, and **Write alt prompt** turns an alt idea into a likeness-keeping Midjourney prompt. **Ideas** shows every idea; **Download .md / .json** exports everything.
4. Make art in Midjourney from `profiles.md`. Many cheap tries; keep the shared style line identical across cards so the set looks consistent.
5. When ideas become real cards, run them through the normal design flow (Effect Index, one effect per card); this folder stays as the source of the stories.
