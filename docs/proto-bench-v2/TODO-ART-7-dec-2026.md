# Tomorrow (7 Dec 2026): finish as much card art as possible

Written 6 Dec. Goal: get every card in Bench v2 an image, and build the cards whose art is already waiting.

## 1. Cards in the game with no art yet (18)
#14 Chris (Beatmaker) · #40 Ronald's Fles Fireman · #47 Stookerino · #49 TemPiecie · #50 Jantje Jantje... · #54 ViannaPoes · #56 Ming's Daggoe · #59 Slecht Gezet · #60 De Belt · #64 Nog Niet Klaar · #65 Je Weet Niet (Opnieuw rollen toch?!) · #66 Jammertje Gepakt! · #68 Het Podium · #69 Ronnie's Kitchen · #70 Dooie Boel · **#74 Keyboard · #75 Yoke & Pedals (joystick and pedals image, pasted in chat but not saved on disk) · #76 Malibu Cola**.
Save new images in `assets/piecie-art/` (name them like the card, e.g. `Yoke & Pedals.png`), then set `art` in `data/deck.json` and run `node tools/make-deck-js.cjs`.

## 2. Art that is already on disk but has NO card yet
These are cards from the New Effects handoff (`NEW-EFFECTS-6-dec-2026.md`) that are **not built yet**. Art map is in that doc.
- `snelle-art/Lucky Coin.jpeg` → **Lucky Cóin** (not added yet)
- `snelle-art/Sleutelpuntje.jpeg` → **Sleutelpuntje** (not added yet)
- `piecie-art/Call of the Welloes.jpeg` + `place-art/Place- Welloe Graveyard.jpeg` → **Call of the Welloes** (check which one is the card)
- `place-art/Place Tesla.jpeg` → **Tesla** (name still open)
- `place-art/Place-Skiffa.jpeg` → **Skiffa** (Place)
- `place-art/Place- Dierenasiel.jpeg` → **Dierenasiel** (Place)
- `snelle-art/affoe.jpeg` → Ff Haaltje Nemen #35 (already has other art: decide which one stays)
- `place-art/place-bank-ALT.jpeg` → Bank Chilling alt art (print/holo variant)

## 3. Other unused images in `assets/piecie-art/` (find out which cards they are for)
Afblijven!, Broodje Döner, Chefs Special, Dikke Taks, Emergency Healings, Larry - zegeltje, Stripje bennies, Tikker, Warm kannetje melk, dubbele-dosis, grammetje pieter, pot-of-weed.
Unused Mosje art: Binti The Creator, Chris The All-Rounder (+ALT), Cless Teacher, Coert Kasteluck (+ALT), FPS West, Jisca The Maestro, Martin The Historian / senor West, Alyssa fissa, AZN Cless the Wildcard, Binti and Michelle ALTs.
Do not use (Gandalf's call): `Place The Boxing Ring.jpg`, `place-Quest Haven.jpeg`, `place-Quest Haven ALT.jpeg`. (`De box.jpeg` is now the placeholder art of Boxing Gloves: Gandalf, 9 Dec.)

## 4. Cards in the New Effects doc still to build
Part 1 and 2: Doorschuiven, Roddelen, Naar Huis, Opnieuw delen toch?!, Schetsboek, Lucky Cóin, Tweede Adem, Touwtjespringen, Jeffrey's Plates, Boxing Gloves, Sleutelpuntje, Call of the Welloes, Tesla, Skiffa, Dierenasiel; plus the changed Mosjes (Sample, Te Veel Tokens, Nu even niet!). Numbers: the next free number at the end of the list (per-set numbers since 9 Dec, see `CARD-NUMBERS.md`; the numbers above are the old ones). Gandalf said "just add the cards": no phases.

## 5. From the "New Effects" chat (claude.ai share, read 6 Dec): what it says
- **"Phase 1" in that chat's Claude Code prompt = the art plus the cheap cards** (rename, Schetsboek, Tweede Adem, Touwtjespringen, Boxing Gloves, Jeffrey's Plates, Doorschuiven, Opnieuw delen toch?!, Sleutelpuntje). Phase 2 = cards that need a small engine change (Skiffa, Dierenasiel, Tesla, Te Veel Tokens, Nu even niet!, Lucky Cóin, Roddelen, Naar Huis, Call of the Welloes). Phase 3 = Sample (plan first, show Gandalf).
- **Final art mapping (Gandalf's picks):** Lucky Coin → Lucky Cóin · affoe → Ff Haaltje Nemen · Sleutelpuntje → Sleutelpuntje (new Piecie) · Place- Welloe Graveyard → Call of the Welloes · Skiffa → Skiffa · Dierenasiel → Dierenasiel · Place Tesla → Tesla (tool for Coert, name open: real brand) · place-bank-ALT → Bank Chilling alt art. De box → Boxing Gloves (placeholder, 9 Dec). Not used: Boxing Ring, Quest Haven, Quest Haven ALT.
- Note: `assets/piecie-art/Call of the Welloes.jpeg` also exists. Check whether it is the same picture as `Place- Welloe Graveyard.jpeg` and pick one.
- Built 9 Dec (Gandalf): Boxing Gloves #005 (placeholder art "De box"), the Place De Box #006 (art "De box"; a Gandoe +20) and the Place Eendjes Voeren #009 (art "Eendjes voeren"; a Michelle +20: Michelle loves feeding animals). Nog Niet Klaar, Dooie Boel and the other cards without an image stay "no art yet".
- Open from the chat, not decided: more Creative support cards (Metronoom, Bladmuziek, Kattenbrokjes) because Creative has the fewest.
