# Bench v2: the sets plan (Gandalf, 9 Dec 2026)

Gandalf's final pick (picker in chat, 9 Dec 2026). Not FINAL as card design: every new card still needs a Bench effect
(the old texts use MP, Power and Quests, which Bench does not have), a test and art. Numbers: see `CARD-NUMBERS.md`;
the new cards get their numbers when they are built, inside their set.

Legend: `#0xx` = in the game now · **planned** = in NEW-EFFECTS, not built · **old** = old 2.0 card to bring back · **idea** = Gandalf's new idea.

## Design rule: set cards work only for their friend (Gandalf, 9 Dec) — read this before building
- Every key card in a Mosje set works **only for that friend** (any of their Mosjes): e.g. MagicPrompt is Gandoe only,
  because nobody else in the group knows how to use Claude. "A Gandoe" includes DJ 80/20; "a Michelle" includes Tuk;
  "a West" includes Martin, The Precision Driver (the `friend` tag in `data/deck.json`, `E.isFriend`).
- Rewards stay **low** (+10, 10–20 healing, 1 reroll, 1 search): the card is flavour first.
- Why (Gandalf): two ways to build a deck. A **specific deck** built around a few Mosjes or types uses their set cards;
  a **generic deck** uses the loose boosts and tools that work for any Mosje. A friend-only card pulled from a pack is a
  known risk; that is why the loose cards stay generic.
- Wording: "Attach to a Gandoe." / "Attach only to a Gandoe." (Special Energy) / "Play only with a Gandoe in play." /
  "A Michelle takes 10 less damage" (Places). One effect per card.
- Open: the set cards already in the game (Keyboard, Mouse, Hawaiishirt, Koksmes, Dumbbells, Gym, De Belt, Tony,
  Het Podium …) still work for anyone; Gandalf decides later whether they become friend-only too.

## Order of work (Gandalf, 9 Dec)
1. Bench effects for the new cards, in batches of about 10, shown to Gandalf as cards.
2. The new Mosjes (HP, weakness, retreat, attacks).
3. Gandalf reviews everything.
4. Art for every card without art.
5. Build, then the new numbers go live once.

## Mosje sets
- **DJ 80/20:** Draaitafels (old, Piecie)
- **Gandoe, The Cloude Wizard:** #004 Keyboard · MagicPrompt (old, Piecie)
- **Gandoe, The Destroyer:** #006 Boxing Gloves · #007 De Box · #067 De Belt (moved from loose) · Shadowboxen (planned, now a Special Energy; was Touwtjespringen)
- **Michelle, Iron Tuk:** #009 Bowie & Stormey · Knijpkat (old, Piecie)
- **Tuk, The Healing Spirit:** #011 Eendjes Voeren · Thuiszorg (old, Snelle)
- **Aad, The Master Key:** Turblow (idea, Special Energy) · Terras Aad (idea, Place)
- **Alyssa, The Bulldozer:** #014 Katten & Vogels · Rugbybal (old, Piecie) · Rugby Training (old, Place)
- **Binti, The Sharp Tongue:** #016 Varkenspootjes · #017 Tony · Roast-boekje (old, Piecie)
- **Chris, The Beatmaker:** Perfect stepchart (idea, Special Energy)
- **Chris, Widestance:** Dancepad (old, Piecie)
- **Cless, The Grinder:** Late Night clicks (idea, Special Energy)
- **Coert, The Hawaiian Tech Savant:** #023 Hawaiishirt · #024 Coert's Bong · #025 Texas Pizza
- **FPS Coert:** #027 Mouse · Night Vision (old, Piecie)
- **Flightsim Coert:** #029 Yoke & Pedals · De Cockpit (old, Place)
- **Jeffrey, The Strongman:** #031 Dumbbells · #032 Gym · Jeffrey's Plates (planned/old, Piecie)
- **Jeffrey, The Silent Gambler:** Lucky Cóin (planned, Snelle) · Punto Banco (old, Place)
- **Jeffrey, The Maple:** Autoclicker (idea, Piecie: a cheat program that clicks for you)
- **Ming, The Natural:** #036 Ming's Daggoe · Zwoele Ming Power (old, Piecie)
- **Ronald, Dr. Phill-osoof:** #038 Ronald's Fles Fireman · Obby keuken (idea, Place)
- **Ronald, The Master Chef:** #040 Koksmes · #041 Chef's Special · #042 Ronald Kip · #043 Ronnie's Kitchen
- **Parkour West:** Grip-schoenen (old, Piecie) · De Daken (old, Place)
- **Martin, The Precision Driver:** Racestuur (old, Piecie) · Track Highscore (old, Piecie) · Circuit Zandvoort (old, Place)
- **Youri, The Speedrunner:** #047 Blikje Monsteros · Youri's Beta (old, Piecie) · Youri's Woonkamer (old, Place)

## New Mosje sets (old 2.0 Mosjes, go after Youri)
- **Alyssa, Fissa Fissa!:** no key cards yet (Perron became a loose Place, 9 Dec)
- **AZN Cless, The Wild Card:** #021 ViannaPoes (moved from Cless, The Grinder) · ChestPress (old, Piecie)
- **Cless, The Teacher:** Kanji Flashcards (old, Snelle) · Homeschool (old, Place)
- **Coert, KasteLuck:** Tezloezoe (planned as Tesla; renamed 9 Dec, Piecie) · Toploader (old, Piecie) · Pre-order Market (old, Place)
- **Martin, Señor West:** Señor West's Sombrero (old, Piecie) · Those Eyelashes Tho... (old, Piecie)
- **Jisca, The Maestro:** #090 Het Podium (moved from loose) · Gekke Vogels (old, Piecie)
- **FPS West:** new Mosje; theme as close to FPS Coert as possible, with synergy between the two (Gandalf, 9 Dec). Cards: Minimap, Blaze Grenade (was Smoke Grenade).
- **Coert, KasteLuck** also gets Boosterpackkie (old, Piecie).

Packs: Black / Frost / Gold split in `PACKS-SPLIT-9-dec-2026.md` (build after this plan).

## Loose cards (added)
- Piecies: (Bagga of Greed archived 9 Dec: too close to Pot of Weed)
- Substances (own list now, any Mosje): Straffoe (old; Dobbeltje dropped 19 Dec), plus the 9 substances in the game
- Snelle: Frenssen!, Blensen!, Bijna Welloe, Dubbele Temmings, Gevalletje Klakkeloos (all old)
- Places: Obby #1, Obby #2 (old) · Perron (old; generic, 9 Dec) · Silverstone (DDR arcade) (old; a Place for Chris, Cless, West and Gandoe, not in a set: Gandalf, 9 Dec)

## Approved effects (Gandalf, 9 Dec)
### Batch 1
- **Draaitafels** · Piecie · Tool · Gear · cost 1 · Gandoe set (DJ 80/20). Attach to a Gandoe. Once during your turn, when his attack rolls dice, you may roll 1 of those dice again.
- **MagicPrompt** · Piecie · Gear · cost 0 · Gandoe set (Cloude Wizard). Play only with a Gandoe in play. Search your deck for a tool, show it and put it into your hand. Shuffle your deck.
- **Shadowboxen** · Special Energy · Gandoe set (Destroyer). Attach only to a Gandoe. While this is attached to him: his attacks do +10.
- **Knijpkat** · Piecie · Tool · Gear · cost 1 · Michelle set (Iron Tuk). Attach to a Michelle. At the end of your turn, remove 10 damage from her.
- **Thuiszorg** · Snelle · cost 1 · Michelle set (Tuk). Your opponent's turn, after one of your Michelles takes damage from an attack: remove 20 damage from her.
- **Turblow** · Special Energy · substance (like Coert's Bong) · Aad set. What it is: the homemade brass bong Aad (Gandalf's dad) built: weed in the bowl on top, a button starts a motor that pulls the vapor into the chamber, cooled vapor comes out of the side mouthpiece (mechanical cooling). Attach only to an Aad. When you attach this: search your deck for a tool and attach it to him. Shuffle your deck.
- **Terras Aad** · Place · Aad set. Tools that players attach to an Aad cost 1 less Energy.
- **Rugbybal** · Piecie · Tool · Gear · cost 1 · Alyssa set. Attach to an Alyssa. When she attacks, also put 10 damage on 1 of your opponent's Mosjes on de Bank.
- **Rugby Training** · Place · Alyssa set. An Alyssa takes 10 less damage from attacks.
- **Roast-boekje** · Piecie · Trick · cost 1 · Binti set. Play only with a Binti in play. Your opponent discards 1 random card from their hand.
### Batch 2
- **Perfect stepchart** · Special Energy · Chris set (Beatmaker). Attach only to a Chris. While this is attached to him: his retreat costs 0.
- **Dancepad** · Piecie · Tool · Gear · cost 1 · Chris set (Widestance). Attach to a Chris. Once during your turn, while he is your Active: draw 1.
- **Late Night clicks** · Special Energy · Cless set (Grinder). Attach only to a Cless. When you attach this: draw 1.
- **Night Vision** · Piecie · Gear · cost 0 · Coert set (FPS Coert). Play only with a Coert in play. Look at your opponent's hand.
- **De Cockpit** · Place · Coert set (Flightsim). A Coert takes 10 less damage from attacks.
- **Jeffrey's Plates** · Piecie · Tool · Gear · cost 1 · Jeffrey set (Strongman). Attach to a Jeffrey. His attacks do +20. He can't attack during the turn you attach this. (Replaces the NEW-EFFECTS version: cost 2, +30.)
- **Punto Banco** · Place · Jeffrey set (Silent Gambler). Once during each player's turn, a player with a Jeffrey in play may discard 1 card. If they do, they draw 1.
- **Lucky Cóin** · Snelle · cost 0 · Jeffrey set (Silent Gambler). When one of your Jeffreys rolls dice for an attack: roll 1 of those dice again. (Replaces the NEW-EFFECTS Piecie version.)
- **Autoclicker** · Piecie · Tool · Gear · cost 1 · Jeffrey set (Maple). Attach to a Jeffrey. At the end of your turn, if he did not attack this turn: draw 1.
- **Silverstone (DDR arcade)** · Place · loose (not a set card). Attacks by a Chris, Cless, West or Gandoe do +10.
### Batch 3
- **Zwoele Ming Power** · Piecie · Trick · cost 0 · Ming set. Play only with a Ming in play. Search your deck for a Place, show it and put it into your hand. Shuffle your deck. (Same name as Ming's attack: Gandalf keeps it; it combos with that attack's +20 for a Place played.)
- **Obby keuken** · Place · Ronald set (Dr. Phill-osoof). A Ronald takes 10 less damage from attacks.
- **Grip-schoenen** · Piecie · Tool · Gear · cost 1 · West set (Parkour West). Attach to a West. His retreat costs 1 less.
- **De Daken** · Place · West set (Parkour West). Attacks by a West do +10.
- **Racestuur** · Piecie · Tool · Gear · cost 1 · West set (Martin). Attach to a West. His attacks do +10.
- **Track Highscore** · Piecie · Trick · cost 0 · West set (Martin). Play only with a West in play. Draw 1.
- **Circuit Zandvoort** · Place · West set (Martin). Once during each player's turn, they may retreat a West for free.
- **Youri's Beta** · Piecie · Tool · Gear · cost 1 · Youri set. Attach to a Youri. When he moves from de Bank to Active: draw 1.
- **Youri's Woonkamer** · Place · Youri set. A Youri that moved from de Bank to Active this turn: his attacks do +10.
- **Perron** · Place · loose (generic, Gandalf 9 Dec). At the start of each player's turn, remove 10 damage from their Active Mosje.
### Batch 4
- **ChestPress** · Piecie · Tool · Gear · cost 1 · Cless set (AZN Cless). Attach to a Cless. He gets +20 HP.
- **Kanji Flashcards** · Snelle · cost 0 · Cless set (Teacher). When your opponent plays a Piecie: if you have a Cless in play, draw 1.
- **Homeschool** · Place · Cless set (Teacher). Once during each player's turn, a player with a Cless in play may look at the top card of their deck. They may put it on the bottom.
- **Tezloezoe** (was Tesla; no real brand) · Piecie · Tool · Gear · cost 1 · Coert set (KasteLuck). Attach to a Coert. Once during your turn: attach 1 Basic Energy from your discard pile to him.
- **Toploader** · Piecie · Tool · Gear · cost 1 · Coert set (KasteLuck). Attach to a Coert. Your opponent's Piecies can't put damage on him.
- **Pre-order Market** · Place · Coert set (KasteLuck). When a player attaches a tool to a Coert: they draw 1.
- **Boosterpackkie** · Piecie · Trick · cost 0 · Coert set (KasteLuck). Play only with a Coert in play. Draw 1. Then roll 1 die. 5–6: draw 1 more.
- **Señor West's Sombrero** · Piecie · Tool · Gear · cost 1 · West set (Señor West). Attach to a West. He takes 10 less damage from attacks.
- **Those Eyelashes Tho...** · Snelle · cost 1 · West set (Señor West). When your opponent plays a Snelle: if you have a West in play, cancel it. (Gandalf, 9 Dec: a Snelle that blocks a Snelle.)
- **Gekke Vogels** · Piecie · Tool · Pet · cost 1 · Jisca set. Attach to a Jisca. Her retreat costs 0.
### Batch 5
- **Dobbeltje** · Piecie · Trick (no Substance since 19 Dec) · cost 0 · loose. Roll 1 die for your Active. 1–2: put 10 damage on it. 3–6: its attacks do +20 this turn.
- **Straffoe** · Piecie · Substance · cost 0 · loose. Put 20 damage on your opponent's Active. Put 10 damage on your Active.
- **Frenssen!** · Snelle · cost 1 · loose. When your opponent plays Jensen!: cancel it.
- **Blensen!** · Snelle · cost 1 · loose. When your opponent plays Frenssen!: cancel it. If a Jensen! was played this turn, this costs 0.
- **Bijna Welloe** · Snelle · cost 0 · loose. Your opponent's turn, after an attack leaves one of your Mosjes with 30 HP or less: remove 20 damage from it.
- **Dubbele Temmings** · Snelle · cost 2 · max 1 per deck · loose. When you play a Piecie that is not a tool: its effect happens twice.
- **Gevalletje Klakkeloos** · Snelle · cost 1 · loose. When your opponent plays a Piecie that makes them draw cards: you draw the same number.
- **Obby #1** · Place · loose (group). Attacks by a West, Ronald or Gandoe do +10.
- **Obby #2** · Place · loose (group). A Chris or Gandoe takes 10 less damage from attacks.
- **Minimap** · Piecie · Gear · cost 0 · FPS West set. Play only with a West and a Coert in play. Look at the top 3 cards of your deck and put them back in any order.
- **Blaze Grenade** (was Smoke Grenade; "blaze" as in smoking weed, fits Coert's Bong) · Snelle · cost 1 · FPS West set. When an opponent's Mosje attacks a West or a Coert: that attack does 20 less damage.
- Archived: **Bagga of Greed**.

## Approved new Mosjes (Gandalf, 9 Dec)
Each gets a `friend` tag so the set cards work for them. Weakness follows the triangle (+20).
- **Alyssa, Fissa Fissa!** · Physical · 90 HP · weak Creative · retreat 1 · friend Alyssa. Ability: When you play a Place: remove 10 damage from Alyssa. Attacks: Feestje [P] 20 · Tot De Ochtend [P**] 60, put 10 damage on Alyssa.
- **AZN Cless, The Wild Card** · Physical · 100 HP · weak Creative · retreat 1 · friend Cless. Attacks: Benchpress [P] 20 · Wild Card [P**] 20×: roll 3 dice, 20 damage for each 4+.
- **Cless, The Teacher** · Creative · 90 HP · weak Digital · retreat 1 · friend Cless. Ability: Once during your turn: you may discard 1 card. If you do, draw 1. Attacks: Overhoren [C] 10, draw 1 · Proefwerk [C**] 50.
- **Martin, Señor West** · Physical · 100 HP · weak Creative · retreat 1 · friend West. Attacks: Siësta [P] remove 20 damage from this Mosje · ¡Olé! [P**] 20, the Defending Mosje can't attack during your opponent's next turn. (Watch in playtests.)
- **FPS West** · Digital · 80 HP · weak Physical · retreat 1 · friend West. Ability: While a Coert is in play: this Mosje's attacks do +10. Attacks: Flank [D*] 20, also put 10 damage on 1 of your opponent's Mosjes on de Bank · Rush A [D**] 60 (mirrors FPS Coert's Rush B).
- **Jisca, The Maestro** · Creative · 90 HP · weak Digital · retreat 1 · friend Jisca. Ability: Once during your turn, after you play a Piecie: roll 1 die. 5–6: draw 1. Attacks: Dirigeren [C*] 30 · Crescendo [C**] 30+, +10 for each Piecie you played this turn (max +40).
- **Coert, KasteLuck** · Physical · 100 HP · weak Creative · retreat 2 · friend Coert. Pulling cards, like opening packs (Gandalf, 9 Dec). Ability (Lucky Pull): Once during your turn: look at the top card of your deck. If it is a Mosje or a Special Energy, you may show it and put it into your hand. Attacks: Pakje Openen [P] draw 2 · God Pack [P**] 20+: show the top 3 cards of your deck, +20 for each Mosje or Special Energy among them (max +60), put them on the bottom of your deck.

Design status: all new cards approved (9 Dec). Next: art, then build, then the new numbers go live once.
