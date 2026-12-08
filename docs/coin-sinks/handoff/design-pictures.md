# Design: profile pictures and rented things (design chat, 8 Dec 2026)

Canvas, boards 10 and 11: https://claude.ai/artifact/DvxNEow43TZFELENbxeEYF (private to Gandalf).

**Status: decided. It can be built, after the code change below.** Logic: `code-profile-flex.md`.

## Picked by Gandalf
- The weekly foil is **a frame around the picture you already wear**, not three separate pictures.
- Shape: **rounded square**. Free picture: **your first letter**.

## Code change needed
`sinks-config.js` has `pic-holo`, `pic-confetti`, `pic-wavey` as pictures (`kind: 'pic'`), so you can only wear a
picture **or** a foil. They have to become frames that are worn on top of a picture (for example `kind: 'frame'`,
`wear.frame`), shared along with `pic` (`benchDecks`, `benchFlex`) and listed in `firestore.rules`.

## As drawn
- Shop: "Pictures" (3 across, price / Yours / Wearing) and "Foil frames, rented per week" (100.000).
- Seen in: the VS splash, the battle player bar, friends list, profile. The board itself does not change.
- Rent (every rented thing): days left and a "Renew by itself every week" switch; one day before with too few coins:
  orange tag and the amounts; afterwards "Gone" with "Rent again".

## CSS notes
- `.av`: square, radius 28%. Initial: `#34303f` tile (light `#dcd9ea`), Sora 800.
- Frame: the picture is inset `max(2px, 7.5%)`, behind it a `conic-gradient` that turns (5s, transform only;
  off with `prefers-reduced-motion`). Colours per foil on board 10.
- Twelve turning frames at once have not been timed on a phone.

## Art
The pictures on the canvas are crops of existing game art, as stand-ins (Stormey is a second crop of the Bowie art).

The real art is not on the canvas yet. The profile-art chat saved 10 pictures that Gandalf picked on 8 Dec (desert,
jungle, water, cave, fire, lava, snow, swirl, burst, stormey) on the local branch `feature/profile-art`, in
`assets/profile-art/` (not pushed). Only `pic-stormey` matches an id in `sinks-config.js`; new ids, prices and which
placeholders stay are not decided.
