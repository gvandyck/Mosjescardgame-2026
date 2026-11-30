# Card

The full card face for every kind: Mosje, Energy, Special Energy, Piecie, Snelle and Place, drawn by `MosjesCards.renderCard(card, { art, width })`.

**FINAL, signed off 30 Nov 2026.** Where this preview and the repo's `docs/design/card-face-final/` (spec, `card-face.css`, `reference.html`) disagree, the repo wins: the preview below still shows the 28 Nov version.

## Use
- Set the size with `width` (the `--cw` variable). Nothing else changes between sizes: hand 88px, board 132–150px, inspect `min(86vw, 360px)`, reference 440px.
- Pass `art` as the card's `art` path from `deck.json`. Cards with `art: null` draw the seigaiha wave placeholder.
- `draft: true` adds the dashed outline for new or unapproved cards.
- `finish: 'normal' | 'holo' | 'confetti'` picks the finish; foil copies add ` ✦` after the card number. `anim: true` animates the light (only for zoomed, inspected or hovered cards).

## Anatomy
- **Every kind:** a 2px kind line centred in the black frame, broken around the two edge labels (left: kind · subtype, reading up; right: OBBY CARD GAME · #number, reading down). All text starts on one 2.5em inset; small text has the black outline + halo.
- **Mosje:** name + epithet top-left, HP top-right, an optional ABILITY box, 1–2 attacks (cost pips, name, damage, optional effect line), and a footer with Weak (type pip +20) and Retreat (any-pips, or Free). No kind line (only the faint rainbow line in the Confetti finish).
- **Energy:** seigaiha over a glow in its type colour, a big pip, one rules line ("Attach 1 Energy per turn. Pays the … part or the any part of a cost."), the tag ENERGY.
- **Special Energy:** art, amber kind line, a "Favourite of" line, the effect, the pays-only-any rule and the tag with the deck limit.
- **Piecie / Snelle / Place:** cost top-left (hidden when 0), name, effect over the art, the kind tag bottom-left as plain text (no pill background).

## Don't
- Don't put blur, glows or UI chrome on a card.
- Don't add icons inside effect text; only cost, weakness and retreat use pips.
- Don't show rarity on the face in any form (no symbol, seal, frame or colour). Rarity lives in the data, the Store and the Collection.
- Don't type the pip letters as text: use the vector glyphs, or they drift off centre between browsers.
