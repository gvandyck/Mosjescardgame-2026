# Bench v2: deck-builder plan

*2 Dec 2026. Gandalf's answers: one deck; Basic Energy from your collection; adding a card puts in your most worn copy, and you can swap it; build the deck inside the Collection; any mix, at least 1 Mosje. The card limit was left to me (below). Nothing is built yet.*

## What the player gets
- In the **Collection**, an **Edit deck** button opens deck mode. Your deck shows next to the cards (on a phone: a drawer you pull up from the bottom).
- **Add** a card: tap **+** on it in the grid. Your most worn loose copy goes in.
- **Remove** a card: tap **−** on it, in the grid or in the deck list.
- **Swap a copy:** tap a card in the deck list. You see all your copies of that card (the grade guess and the finish, the same Condition block as now) and pick one.
- A counter shows **N cards · M Mosjes**, plus why the deck can't be played yet, in one plain line ("Your deck is empty", "Add at least 1 Mosje").
- The deck you build is the one you play with: Player vs Bot and hot-seat. The bot keeps playing a starter deck. **Random deck** still works, even while your deck can't be played.
- Wear (live since today) hits exactly the copies in your deck that went onto the table.

## Rules
- **Any size, at least 1 Mosje**, otherwise any mix (Gandalf, 2 Dec: "player can be dumb if they want").
- **Max 2 of each card** (Mosje, Piecie, Snelle, Place, Special Energy), unless the card prints a lower limit or a higher one: Kannetje Melk 4, Nog Niet Klaar 1, The Protector 1. Basic Energy: no limit, but only the copies you own.
- **You can only add copies you own** that aren't in a slab.
- **Slabbing** a copy that's in your deck takes it out of the deck. Before you seal it, a warning says so.
- **Starting point:** your starter deck becomes your deck, filled with your most worn copies. This includes players who already have an account.

## How it works inside (for the build)
1. **Copies get a fixed id** (`uid`) in `js/app/copies.js`. Old saves get ids once, when they load. Today a copy is "number i in the list", and that number shifts when a copy is slabbed.
2. **Save:** `p.deck = [copyUid, …]`. Add `deck` to the allowed fields in `firestore.rules` and the cloud save. No default in `save.js`: a missing deck means "make it from your starter deck". The rules go live with the next `npm run bench:deploy`.
3. **New `js/app/deck.js`:** `MosjesDeck.list(p)` (card id → count), `check(p)` → `{ ok, reasons[] }`, `add(p, cardId)`, `remove(p, copyUid)`, `swap(p, oldUid, newUid)`, `fromStarter(p)`. The rules above live here, and nowhere else.
4. **Engine:** `E.newGame({ decks: [...] })` also accepts a card list `{ cardId: count }` instead of a deck name (`setup.js listFor`). `UI.decks()` gives your own list when it's valid, else your starter deck.
5. **Wear:** `MosjesWear.apply` wears the deck copies of a played card (the n-th played Alyssa → the n-th Alyssa copy in your deck), not "the most worn copy".
6. **Collection UI** (`js/app/collection.js` + CSS): an Edit deck toggle, a deck panel (grouped: Mosjes, Energy, Piecies, Snelle, Places; counter; reasons), +/− on grid cards, and a copy picker built on `MosjesSlabs.mountCondition`. Desktop: the deck panel takes the left column (where the vault was). Phone 412: a bottom drawer, no sideways scroll.
7. **Dashboard:** the deck tile shows "Your deck · N cards", plus "can't play yet" when it can't. Vs bot with an unplayable deck: a short note plus "Play with a random deck" or "Fix my deck".

## Tests
- `deck.spec.js`:
  - Migration (starter → deck, 30 copies).
  - Add and remove.
  - Limits: 3rd Alyssa refused, 5th Kannetje Melk refused, 2nd Nog Niet Klaar refused.
  - At least 1 Mosje.
  - Swap a copy.
  - Slab warning, and the copy leaves the deck.
  - Play vs bot uses your list (`players[0]` deck contents).
  - Phone and 1920×1080 layout.
- `wear.spec.js`: the worn copy is the one in the deck.
- `cloud/economy.spec.js`: `deck` saves to Firestore under the rules.
- The full bench suite, at the end.

## Order of work
1. Copy ids + `deck.js` + migration + engine card list (no UI yet; tests through hooks).
2. Collection deck mode + copy picker (screenshots at phone and desktop).
3. Dashboard tile, the vs-bot check, slab warning, wear on deck copies.
4. Firestore rules + cloud test, full suite, then ask Gandalf to deploy.

## Open points for Gandalf
- Deck size: any size (decided 2 Dec).
- Packs still give Basic Energy (you need it now that Energy comes from your collection). Keep the current pack odds?
