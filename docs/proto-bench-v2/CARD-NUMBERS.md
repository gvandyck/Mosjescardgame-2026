# Bench v2 card numbers (since 9 Dec 2026)

Gandalf, 9 Dec 2026: the card numbers go per set, so the index reads by theme.

- **#001** The Protector.
- **Sets:** one set per Mosje: the Mosje, then its key cards (for example Gandoe, The Destroyer + Boxing Gloves + De Box; Michelle, Iron Tuk + Bowie & Stormey; Tuk + Eendjes Voeren; Coert, The Hawaiian Tech Savant + Hawaiishirt, Coert's Bong, Texas Pizza). Gandoe's Mosjes first (#002 DJ 80/20), then Michelle's, then the other friends A–Z.
- **Loose cards** (no key card of one Mosje) come after the sets.
- **New cards:** go at the end of the list as a new set (a Mosje + its key cards). No number moves. A loose card can go anywhere at the end too.
- Test: `tests/proto-bench-v2/card-numbers-per-set.test.ts`.

**Renumbered once more on 9 Dec 2026 (the sets plan, `SETS-PLAN-9-dec-2026.md`):** 7 new Mosje sets and 51 new cards. The new
Mosje sets come after Youri (Alyssa, Fissa Fissa!; AZN Cless; Cless, The Teacher; Coert, KasteLuck; Martin, Señor West; FPS West;
Jisca, The Maestro). De Belt moved into the Destroyer set, Het Podium into the Jisca set, ViannaPoes into the AZN Cless set.
The loose cards come last: Energy, Piecies, Substances (own list since 9 Dec), Snelle, Places. Bagga of Greed is archived.
Tool: `prototypes/bench-v2/tools/renumber-sets.py` (its `SETS` = `tests/proto-bench-v2/card-numbers-per-set.test.ts`).

Older docs use older numbers. The table maps the numbers of the morning of 9 Dec (the first per-set list) to the new ones; "new" = a card added by the sets plan.

| New | Old | Kind | Card |
|---|---|---|---|
| #001 | #001 | snelle | The Protector |
| #002 | #002 | mosje | DJ 80/20, The Lucky Mixer |
| #003 | new | piecie | Draaitafels |
| #004 | #003 | mosje | Gandoe, The Cloude Wizard |
| #005 | #004 | piecie | Keyboard |
| #006 | new | piecie | MagicPrompt |
| #007 | #005 | mosje | Gandoe, The Destroyer |
| #008 | #006 | piecie | Boxing Gloves |
| #009 | #007 | place | De Box |
| #010 | #067 | piecie | De Belt |
| #011 | new | energy | Shadowboxen |
| #012 | #008 | mosje | Michelle, Iron Tuk |
| #013 | #009 | piecie | Bowie & Stormey |
| #014 | new | piecie | Knijpkat |
| #015 | #010 | mosje | Tuk, The Healing Spirit |
| #016 | #011 | place | Eendjes Voeren |
| #017 | new | snelle | Thuiszorg |
| #018 | #012 | mosje | Aad, The Master Key |
| #019 | new | energy | Turblow |
| #020 | new | place | Terras Aad |
| #021 | #013 | mosje | Alyssa, The Bulldozer |
| #022 | #014 | piecie | Katten & Vogels |
| #023 | new | piecie | Rugbybal |
| #024 | new | place | Rugby Training |
| #025 | #015 | mosje | Binti, The Sharp Tongue |
| #026 | #016 | energy | Varkenspootjes |
| #027 | #017 | piecie | Tony |
| #028 | new | piecie | Roast-boekje |
| #029 | #018 | mosje | Chris, The Beatmaker |
| #030 | new | energy | Perfect stepchart |
| #031 | #019 | mosje | Chris, Widestance |
| #032 | new | piecie | Dancepad |
| #033 | #020 | mosje | Cless, The Grinder |
| #034 | new | energy | Late Night clicks |
| #035 | #022 | mosje | Coert, The Hawaiian Tech Savant |
| #036 | #023 | piecie | Hawaiishirt |
| #037 | #024 | energy | Coert's Bong |
| #038 | #025 | piecie | Texas Pizza |
| #039 | #026 | mosje | FPS Coert |
| #040 | #027 | piecie | Mouse |
| #041 | new | piecie | Night Vision |
| #042 | #028 | mosje | Flightsim Coert |
| #043 | #029 | piecie | Yoke & Pedals |
| #044 | new | place | De Cockpit |
| #045 | #030 | mosje | Jeffrey, The Strongman |
| #046 | #031 | piecie | Dumbbells |
| #047 | #032 | place | Gym |
| #048 | new | piecie | Jeffrey's Plates |
| #049 | #033 | mosje | Jeffrey, The Silent Gambler |
| #050 | new | snelle | Lucky Cóin |
| #051 | new | place | Punto Banco |
| #052 | #034 | mosje | Jeffrey, The Maple |
| #053 | new | piecie | Autoclicker |
| #054 | #035 | mosje | Ming, The Natural |
| #055 | #036 | piecie | Ming's Daggoe |
| #056 | new | piecie | Zwoele Ming Power |
| #057 | #037 | mosje | Ronald, Dr. Phill-osoof |
| #058 | #038 | energy | Ronald's Fles Fireman |
| #059 | new | place | Obby keuken |
| #060 | #039 | mosje | Ronald, The Master Chef |
| #061 | #040 | piecie | Koksmes |
| #062 | #041 | piecie | Chef's Special |
| #063 | #042 | energy | Ronald Kip |
| #064 | #043 | place | Ronnie's Kitchen |
| #065 | #044 | mosje | Parkour West, The Flow Fighter |
| #066 | new | piecie | Grip-schoenen |
| #067 | new | place | De Daken |
| #068 | #045 | mosje | Martin, The Precision Driver |
| #069 | new | piecie | Racestuur |
| #070 | new | piecie | Track Highscore |
| #071 | new | place | Circuit Zandvoort |
| #072 | #046 | mosje | Youri, The Speedrunner |
| #073 | #047 | substance | Blikje Monsteros |
| #074 | new | piecie | Youri's Beta |
| #075 | new | place | Youri's Woonkamer |
| #076 | new | mosje | Alyssa, Fissa Fissa! |
| #077 | new | mosje | AZN Cless, The Wild Card |
| #078 | #021 | piecie | ViannaPoes |
| #079 | new | piecie | ChestPress |
| #080 | new | mosje | Cless, The Teacher |
| #081 | new | snelle | Kanji Flashcards |
| #082 | new | place | Homeschool |
| #083 | new | mosje | Coert, KasteLuck |
| #084 | new | piecie | Tezloezoe |
| #085 | new | piecie | Toploader |
| #086 | new | place | Pre-order Market |
| #087 | new | piecie | Boosterpekkie |
| #088 | new | mosje | Martin, Señor West |
| #089 | new | piecie | Señor West's Sombrero |
| #090 | new | snelle | Those Eyelashes Tho... |
| #091 | new | mosje | FPS West |
| #092 | new | piecie | Minimap |
| #093 | new | snelle | Blaze Grenade |
| #094 | new | mosje | Jisca, The Maestro |
| #095 | #090 | place | Het Podium |
| #096 | new | piecie | Gekke Vogels |
| #097 | #048 | energy | Physical Energy |
| #098 | #049 | energy | Digital Energy |
| #099 | #050 | energy | Creative Energy |
| #100 | #051 | energy | Kannetje Melk |
| #101 | #052 | energy | Dikke Jonko |
| #101 | #053 | piecie | Te Hard Gaan |
| #102 | #054 | piecie | Kleine Taks |
| #103 | #057 | piecie | Protein Shake |
| #104 | #058 | piecie | Super Saiyan Mos |
| #105 | #059 | piecie | Harde Didde |
| #106 | #060 | piecie | Laat me chillen! |
| #107 | #061 | piecie | Stookerino |
| #108 | #062 | piecie | Shhh, popo komt! |
| #109 | #063 | piecie | TemPiecie |
| #110 | #064 | piecie | Jantje jantje jantje... |
| #111 | #066 | piecie | Slecht Gezet |
| #112 | #068 | piecie | Malibu Cola |
| #113 | #075 | piecie | Broodje Döner |
| #114 | #076 | piecie | Dikke Taks |
| #115 | #077 | piecie | Dubbele Dosis |
| #116 | #078 | piecie | Afblijven! |
| #117 | #079 | piecie | Warm Kannetje Melk |
| #118 | #055 | substance | Redbouleh |
| #119 | #056 | substance | Kan het?! |
| #120 | #065 | substance | Bong Hit Demolition |
| #121 | #069 | substance | Larry |
| #122 | #070 | substance | Pot of Weed |
| #123 | #071 | substance | Stripje Bennies |
| #124 | #072 | substance | Tikker |
| #125 | #073 | substance | Grammetje Pieter |
| #126 | #074 | substance | Sloepoe |
| #127 | new | substance | Dobbeltje (a Trick since 19 Dec; number kept) |
| #129 | new | substance | Straffoe |
| #128 | #080 | snelle | Ff Haaltje Nemen |
| #129 | #081 | snelle | Jensen! |
| #130 | #082 | snelle | Aansteker |
| #131 | #083 | snelle | Bodyguard |
| #132 | #084 | snelle | Nog Niet Klaar |
| #133 | #085 | snelle | Je Weet Niet |
| #134 | #086 | snelle | Jammertje Gepakt! |
| #135 | new | snelle | Frenssen! |
| #136 | new | snelle | Blensen! |
| #137 | new | snelle | Bijna Welloe |
| #138 | new | snelle | Dubbele Temmings |
| #139 | new | snelle | Gevalletje Klakkeloos |
| #140 | #087 | place | Arcade |
| #141 | #088 | place | Bank Chilling |
| #142 | #089 | place | #Woonkamer |
| #143 | #091 | place | Dooie Boel |
| #144 | #092 | place | Zo is Natuur |
| #145 | new | place | Silverstone |
| #146 | new | place | Perron |
| #147 | new | place | Obby #1 |
| #148 | new | place | Obby #2 |
| #149 | new | piecie | Firewall |
| #150 | #101 | substance | Dikke Jonko (moved 20 Dec: Doorroken) |
| #151 | new | substance | Affoe (20 Dec: Doorroken) |
| #152 | #129 | substance | Baffoe (was Straffoe until 29 Dec; moved 20 Dec: Doorroken) |

**20 Dec 2026 (Doorroken, Gandalf's pick):** Dikke Jonko, Affoe and Straffoe sit together at the end.

**20 Dec 2026, later (Gandalf: "i dont want empty numbers in the count"):** the two empty numbers (#101 and #129) are closed.
Every card after #101 moved up one, after #129 up two; the order did not change. So the numbers run #001–#152 with no gaps,
the same as the 152 cards in "Cards collected". The table above shows the numbers after this change. No number gaps, ever:
the test checks it.

**30 Dec 2026:** #153 Glute Day, a tool for Cless (+40 HP, what ChestPress did before). ChestPress (#079) is now for every Physical Mosje, +20 HP, the same as Dumbbells (Gandalf, 30 Dec).

**30 Dec 2026, the FPS duo:** #154 Headset, #155 Airdrop (FPS Coert's own Energy since 1 Jan 2027, before that a Piecie), #156 Perfect Shot, #157 Tarkovia: Factory, #158 Sniper, #159 Glock 18C (FPS Coert's tool, Rush B does 90; until 1 Jan 2027 the Energy One Deag), for FPS Coert and FPS West. All six are in the Frosty Booster; Dubbele Dosis, Aansteker and Stookerino moved to Eclipse, so both boosters stay the same size. #160 Hart van Goud (Michelle's own Energy) is in Eclipse. #161 Tarkovia: Woods is the second map (one per FPS Mosje, both work for both; also in Frosty). #162 Tarkovia: Icebreaker is the third map (+20 HP each time), in Frosty; Bodyguard moved to Eclipse. #163 Red Rebel (FPS West's tool: 30 damage back on whoever attacks him) is in Frosty. #164 Instant Dining (Place, a Ronald or Ming do +30) and #165 Hospitality Awards (Ming's own Energy, +30 while a Place is in play) are in Eclipse. #166 Tarkovia: Labs is the fourth map (draw 1 card each time), in Frosty. #167 AS Val (FPS Coert's tool: +20, no Snelle while he attacks) is in Frosty.

**2 Jan 2027:** #169 Ginyu Scam (Snelle, cost 1), in the Eclipse Booster. #168 is Call of the Welloes, on its own branch until the two come together.

**2 Jan 2027:** #170 Lichten Aan! (Piecie, Trick, free, 1 per deck), Top Tier like The Protector: `foilOnly` with the same odds, `noPrize`, every foil but Elite (that one is only for The Protector and 1337; `foilOnly.own` in packs.json), in no booster list. Not live yet; its picture is still to come.

**31 Dec 2026:** #1337, named "1337" since 04:44 (Gandalf; first "Elites", the id stays `elites`) (Special Energy, Top Tier like The Protector, foil only). Its number is on purpose (Gandalf): it stays the
last card of the Collection and is the ONE gap. The next new card still gets the next number after #166. The Weekend Trader never has it (`noPrize`). It only comes from packs: in every foil and never Common, with The Protector's odds (`foilOnly.oneIn`; Gandalf, 1 Jan 2027).

## Alt Arts (29 Dec 2026)
A card whose picture was replaced keeps its first picture; the newer picture is a card of its own that keeps the SAME
#number ("#150 Alt") and says "Alt Art" on its left edge (Gandalf, 29 Dec); its certs and No. 1s are its own. Only a truly new card
gets a new number. Alt Arts are one line each under `alts` in `prototypes/bench-v2/data/deck.json` (`of`, `art`, `artPos`). Then run `make-deck-js`, `make-packs-js`, `make-card-values` and `make-card-thumbs`. An Alt Art plays exactly like its
card, shares its deck limit, and comes only out of the Alt Art Booster.
