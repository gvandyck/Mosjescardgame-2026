# MOSJES Bench v2: every card in the game today

**2 Dec balance:** Gamekamer won only 21 of 100 bot games vs Sterke Jongens. Gandalf chose: boost Gamekamer and weaken Sterke Jongens a bit, aim for even. Gamekamer Mosjes +20 HP and +20 damage, Michelle Ironman 30, Alyssa Charge! 40, Gandoe 110 HP. Now 507 vs 493 of 1000 bot games.

**1 Dec update:** 46 new cards added, marked **NEW**. They are older 2.0 cards rewritten Pokémon-style, with simple effects (one job per card). They are drafts: not in the prototype deck or `deck.json` yet. Each one says which old card it came from.

*For Claude Design: brainstorm new cards. Written 30 Nov 2026 from the live prototype data (`prototypes/bench-v2/data/deck.json`, rarities from `data/packs.json`). Everything is a playtest placeholder, not FINAL.*

## The game in short
- Pokémon-style. Each player has 1 **Active** Mosje (the only one that attacks and gets attacked) and up to **3 on the Bench**. **Knock Out 3** of your opponent's Mosjes to win (or KO their Active when they have nobody left to move up).
- A turn: draw 1, then in any order: attach **1 Energy** per turn, bench Mosjes (free), play Piecies, play 1 Place, retreat once; then attack with your Active. **Attacking ends your turn.** The first player can't attack on turn 1.
- **Energy:** Basic Physical (P), Digital (D), Creative (C). **Special Energy** (the friends' favourites) counts as 1 Energy but only pays the *any* part of a cost; most heal when attached. Attack costs are pips: `P` = 1 Basic Physical, `any` = any Energy. **Nothing is spent when you attack.**
- **Piecie and Snelle costs** are paid by discarding that many Energy attached to any of your Mosjes. Cost 0 is free.
- **Weakness:** Physical beats Digital, Digital beats Creative, Creative beats Physical: +20 damage.
- Damage maths: printed damage → + boosts (Te Hard Gaan, Gym, Alyssa) → + Weakness → − reductions (Michelle, Bowie & Stormey, The Protector), minimum 0. Damage a card *puts on* a Mosje is not an attack (no Weakness, no reductions).
- **Tools** attach to a Mosje: max 2 (Jeffrey 3), and max 1 Pet per Mosje (decided 1 Dec). **Snelle** are reactions played on the opponent's turn, one per trigger, no chains. **Place:** one shared Place in the middle that affects both players; no new one can be played until it is destroyed, unless its own effect says it replaces one.
- **Rarity** (decided 30 Nov): ● Common, ◆ Uncommon, ★ Rare (all Mosjes). **Holo** is a shiny finish any card can come out as, not a rarity.
- Full rules: `docs/proto-bench-v2/RULES.md`.

## Card count: 71 different cards

The playtest deck is still 30 cards built from the first 25. The 46 NEW cards are drafts on top. *Art:* lines point to art that already exists in `assets/`.

| Kind | In the playtest deck (different / copies) | NEW drafts | Total different |
| --- | --- | --- | --- |
| Mosjes | 8 / 8 | 13 | 21 |
| Energy | 7 / 12 | 2 | 9 |
| Piecies | 5 / 5 | 20 | 25 |
| Snelle | 2 / 2 | 6 | 8 |
| Places | 3 / 3 | 5 | 8 |
| **Total** | **25 / 30** | **46** | **71** |

## Mosjes

By type: Physical 6, Digital 8, Creative 7 (with the NEW ones; the playtest deck has 3 / 3 / 2).

### Jeffrey, The Strongman
Physical · 120 HP · weak to Creative (+20) · retreat 2 · ★ Rare · 1× in deck

- **Ability:** This Mosje can hold 3 tools.
- **Opdrukken** (P): 20
- **Deadlift** (P any any): 60

### Michelle, Iron Tuk
Physical · 110 HP · weak to Creative (+20) · retreat 2 · ★ Rare · 1× in deck

- **Ability:** This Mosje takes 10 less damage from attacks.
- **Ironman** (P any): 30 *(balance 2 Dec, was 40)*

### Alyssa, The Bulldozer
Physical · 100 HP · weak to Creative (+20) · retreat 1 · ★ Rare · 1× in deck

- **Ability:** While this Mosje has 50 or more damage on it, Charge! does +20.
- **Charge!** (P any): 40. Put 10 damage on this Mosje. *(balance 2 Dec, was 50)*

### Gandoe, The Cloude Wizard
Digital · 90 HP · weak to Physical (+20) · retreat 1 · ★ Rare · 1× in deck

- **Vibe Coded** (D any): 40
- **Hocus Pocus** (D any any): 20×. Roll 3 dice: 20 damage for each 4+.

### Youri, The Speedrunner
Digital · 70 HP · weak to Physical (+20) · retreat free · ★ Rare · 1× in deck

- **Ability:** Once per turn, while this Mosje is on your Bench: draw 1.
- **World Record Run** (D): 20+. If this Mosje moved from your Bench to Active this turn: +30.

### Coert, The Hawaiian Tech Savant
Digital · 110 HP *(balance 2 Dec, was 90)* · weak to Physical (+20) · retreat 1 · ★ Rare · 1× in deck

- **Aloha Tech Support** (D any): 50. Attach 1 Basic Energy from your discard pile to one of your Benched Mosjes. *(balance 2 Dec, was 30)*

### Ronald, Dr. Phill-osoof
Creative · 100 HP · weak to Digital (+20) · retreat 1 · ★ Rare · 1× in deck

- **Nog Eén Shotje** (C): 20
- **Ongevraagd Advies** (C any any): 50. Your opponent's Active can't retreat during your opponent's next turn.

### Binti, The Sharp Tongue
Creative · 100 HP *(balance 2 Dec, was 80)* · weak to Digital (+20) · retreat 1 · ★ Rare · 1× in deck

- **Binti Brandt** (C any): 40. Put 5 damage on 1 opponent Benched Mosje. *(balance 14 Dec, was 20)*

### Ronald, The Master Chef · NEW
Physical · 100 HP · weak to Creative (+20) · retreat 2 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/Ronald The Master Chef.png`.*
*Was: Mosje ability (food gives more MP).*

- **Even Prepjes** (P): Search your deck for a Ronald Kip or Kannetje Melk and attach it to this Mosje. Shuffle your deck.
- **Koekenpan Klap** (P any any): 60

### Parkour West, The Flow Fighter · NEW
Physical · 90 HP · weak to Creative (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Was: Mosje ability (MP gain and shield after a Quest win); Over Alle Daken attack idea (29 Nov).*

- **Muurtje Over** (P): 10. Switch this Mosje with one of your Benched Mosjes.
- **Over Alle Daken** (P any): 30. Roll 1 die. 4+: prevent all damage from attacks done to this Mosje during your opponent's next turn.

### Gandoe, The Destroyer · NEW
Physical · 110 HP *(balance 2 Dec, was 130)* · weak to Creative (+20) · retreat 3 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/gandoe-the-destroyer.jpg`.*
*Was: Mosje ability (drop a level, once per game). Now a no-ability heavy hitter.*

- **Prikje** (P): 20
- **Lichten Uit** (P P any): 90. Discard 1 Energy from this Mosje.

### FPS Coert · NEW
Digital · 80 HP · weak to Physical (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Was: Mosje ability (gamble after a Quest win); Headshot attack idea (29 Nov).*

- **Headshot** (D any): Put 30 damage on 1 opponent Benched Mosje.
- **Rush B** (D any any): 60

### Martin, The Precision Driver · NEW
Digital · 100 HP · weak to Physical (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/Martin The Precision Driver West.jpeg`.*
*Was: Mosje ability (MP and draw after a Quest win); Vol Gas attack idea (29 Nov).*

- **Ideale Lijn** (D): 20
- **Vol Gas** (D any any): 80. Discard 1 Energy from this Mosje.

### Flightsim Coert · NEW
Digital · 100 HP · weak to Physical (+20) · retreat 2 · ★ Rare · draft, not in the deck
*Was: Mosje ability (shield after a failed Quest).*

- **Checklist** (D): Draw 2.
- **Butter Landing** (D any any): 40. Remove 20 damage from one of your Mosjes.

### Jeffrey, The Silent Gambler · NEW
Creative · 80 HP · weak to Digital (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/Jeffrey The Silent Gambler.png`.*
*Was: Mosje ability (stake Energy, gamble); Dubbel of Niks attack idea (29 Nov), made simpler.*

- **Bluf** (C): 10. Look at your opponent's hand.
- **Dubbel of Niks** (C any): 30. Roll 1 die. 4+: discard 1 Energy from your opponent's Active.

### Ming, The Natural · NEW
Creative · 90 HP · weak to Digital (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/Ming The Natural.png`.*
*Was: Mosje ability (draw, extra Piecie use); Zwoele Ming Power Piecie.*

- **Natuurtalent** (C): 20
- **Zwoele Ming Power** (C any any): 50+. If you played a Place this turn: +20.

### Tuk, The Healing Spirit · NEW
Creative · 120 HP · weak to Digital (+20) · retreat free · ★ Rare · draft, not in the deck
*Was: Mosje ability (pay Energy, gain MP); Kattenknuffel attack idea (29 Nov).*

- **Ability, Kattenknuffel:** Once during your turn: pick one of your Mosjes and roll 1 die. 1–3: remove 10 damage. 4+: remove 30 damage.
- **Kattenkrab** (C any): 30.

### DJ 80/20, The Lucky Mixer · NEW
Creative · 90 HP · weak to Digital (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Art: `assets/mosje-art/dj8020 the lucky mixer.png`.*
*Was: Mosje ability (reroll).*

- **Ability:** Once per turn, after you roll dice: you can roll 1 of them again.
- **Drop de Beat** (C any any): 10/90. Roll 3 dice: if 2 or more are 4+, 90 damage. Otherwise 10.

### Jeffrey, The Maple · NEW
Digital · 130 HP *(balance 2 Dec, was 110)* · weak to Physical (+20) · retreat 2 · ★ Rare · draft, not in the deck
*Art: none yet. New 1 Dec: Jeffrey plays MapleStory.*

- **Scroll Gokken** (D): 20. Roll 1 die. 4+: this Mosje's attacks do +30 during your next turn. *(20 damage added 24 Dec: it did none, and he lost fights for his deck)*
- **Bossen** (D any any): 80. Discard 1 Energy from this Mosje. *(balance 2 Dec, was 60; discard 20 Dec)*

### Cless, The Grinder · NEW
Digital · 110 HP *(balance 2 Dec, was 90)* · weak to Physical (+20) · retreat 2 · ★ Rare · draft, not in the deck
*Art: none yet. New 1 Dec: Cless is the highest level of the group in MapleStory.*

- **Grinden** (D): 20. Attach 1 Basic Energy from your discard pile to this Mosje. *(was 30, 20 Dec)*
- **Hoogste Level** (D any any): 90. Discard 1 Energy from this Mosje. *(balance 2 Dec, was 70 and Grinden 10; discard 20 Dec)*

### Chris, The Beatmaker · NEW
Creative · 100 HP *(balance 2 Dec, was 80)* · weak to Digital (+20) · retreat 1 · ★ Rare · draft, not in the deck
*Art: none yet. New 1 Dec: Chris makes beats on the piano and wrote lots of ITG stepcharts.*

- **Beatje Maken** (C): Draw 2.
- **Stepchart** (C any any): 20×. Roll 3 dice: 20 damage for each 4+.

## Energy

### Physical Energy
Basic Energy · ● Common · 3× in deck

Pays the Physical part or the any part of a cost.

### Digital Energy
Basic Energy · ● Common · 3× in deck

Pays the Digital part or the any part of a cost.

### Creative Energy
Basic Energy · ● Common · 2× in deck

Pays the Creative part or the any part of a cost.

### Kannetje Melk
Special Energy · deck max 4 · ● Common · 1× in deck

Favourite of: Everyone.
When you attach this: remove 10 damage from that Mosje.

### Ronald Kip
Special Energy · deck max 2 · ◆ Uncommon · 1× in deck

Favourite of: Everyone (Ronald cooks).
When you attach this: remove 20 damage from that Mosje.

### Dikke Jonko
Piecie · Substance · cost 2 · deck max 2 · ● Common (20 Dec 2026: Doorroken, stage 1 of 3)

Remove 40 damage from one of your Mosjes. Search your deck for an Affoe and put it in your hand. Shuffle your deck.

### Affoe
Piecie · Substance · cost 1 · deck max 2 · ● Common · new 20 Dec 2026, no picture yet (stage 2 of 3)

Remove 20 damage from one of your Mosjes. Search your deck for a Straffoe and put it in your hand. Shuffle your deck.

### Straffoe
Piecie · Substance · cost 0 · deck max 2 · ● Common · changed 20 Dec 2026 (stage 3 of 3)

Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 10 damage from one of your Mosjes.

### Varkenspootjes
Special Energy · deck max 2 · ◆ Uncommon · 1× in deck

Favourite of: Binti.
When you attach this to a Binti: remove 30 damage from that Mosje.

### Coert's Bong · NEW
Special Energy · deck max 2 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Coerts Bong.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*
*Was: Bench Variant Proposal draft (27 Nov).*

Favourite of: Coert.
While this is attached to a Coert: that Mosje takes 20 less damage from attacks.

### Ronald's Fles Fireman · NEW
Special Energy · deck max 2 · ◆ Uncommon · draft, not in the deck
*Was: Bench Variant Proposal draft (27 Nov).*

Favourite of: Ronald.
When you attach this to a Ronald: that Mosje's attacks do +20 this turn.

## Piecies (play from hand, then discard; Tools stay attached)

### Te Hard Gaan
Attack · Substance · cost 0 · ◆ Uncommon · 1× in deck

Put 10 damage on your Active. Its attacks do +20 this turn.

### Kleine Taks
Attack · cost 1 · ● Common · 1× in deck

Target 1 opponent Benched Mosje. Put 20 damage on it.

### Rebouleh
Substance · cost 0 · ● Common · 1× in deck

This turn, your Active Mosje may attack twice. During your next turn, it can't attack. (Changed 5 Dec 2026: Red Bull makes you hyper.)

### Kan het?!
Substance · cost 0 · ● Common · 1× in deck

Roll 1 die for one of your Mosjes. 1–4: put 10 damage on it. 5–6: remove 40 damage from it.
*...KAN HET?!*

### Bowie & Stormey
Tool · Pet · cost 1 · ◆ Uncommon · 1× in deck

**Attach:** this Mosje takes 10 less damage from attacks. A Gandoe or Michelle takes 20 less instead.

### Protein Shake · NEW
Food · cost 0 · ● Common · draft, not in the deck
*Art: `assets/piecie-art/Protein Shake.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

Remove 30 damage from one of your Physical Mosjes.

### Texas Pizza · NEW
Food · cost 0 · ● Common · draft, not in the deck
*Art: `assets/piecie-art/Texas Pizza.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

Remove 20 damage from one of your Mosjes. A Coert has 40 removed instead.
*Salami pizza from the freezer: Coert's favourite.*

### Mouse · NEW
Gear · cost 0 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Mouse.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

Draw 1. Search your deck for a Keyboard, show it and put it into your hand. Shuffle your deck.

### Super Saiyan Mos · NEW
Attack · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Super Saiyan Mos.png` (Perchance, picked 1 Dec; 512×768, upscale before print; check the red cans for brand-like lettering).*

Your Active's attacks do +30 this turn.

### Harde Didde · NEW
Attack · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Harde Didde.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

Target 1 opponent Mosje with 30 HP or less left. It is Knocked Out.

### Laat me chillen! · NEW
Trick · cost 0 · ● Common · draft, not in the deck

Your Active takes 20 less damage from attacks during your opponent's next turn.

### Stookerino · NEW
Trick · cost 0 · ● Common · draft, not in the deck

Your opponent chooses 1 card from their hand. They discard it.

### Shhh, popo komt! · NEW
Trick · cost 0 · ● Common · draft, not in the deck

Players can't play Places, and the Place in play can't be destroyed, until the end of your next turn.
*Iedereen rustig blijven zitten.*

### TemPiecie · NEW
Trick · cost 0 · ● Common · draft, not in the deck

Put 1 Piecie other than TemPiecie from your discard pile into your hand.

### Jantje Jantje... · NEW
Trick · cost 1 · ◆ Uncommon · draft, not in the deck

Look at your opponent's hand and choose 1 Piecie or Snelle there. They discard it.

### Koksmes · NEW
Tool · Gear · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Koksmes.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

**Attach:** this Mosje's attacks do +10. A Ronald's attacks do +20 instead.

### Hawaiishirt · NEW
Tool · Gear · cost 0 · ● Common · draft, not in the deck

**Attach:** this Mosje's retreat costs 1 less. A Coert's retreat costs 0 instead.

### Dumbbells · NEW
Tool · Gear · cost 1 · ◆ Uncommon · draft, not in the deck

**Attach:** this Mosje gets +20 HP.

### ViannaPoes · NEW
Tool · Pet · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: none yet.*

**Attach:** this Mosje takes 10 less damage from attacks. A Cless takes 20 less instead.

### Katten & Vogels · NEW
Tool · Pet · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Katje Gang.jpeg` (cats and little birds). Was: Gekke Vogels (Jisca) and KatjeGang (Alyssa) in Core.*

**Attach:** this Mosje takes 10 less damage from attacks. A Jisca or Alyssa takes 20 less instead.

### Ming's Daggoe · NEW
Tool · Pet · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: none yet. Was: Ming's Hond (placeholder name) in Core.*

**Attach:** this Mosje takes 10 less damage from attacks. A Ming takes 20 less instead.

### Tony · NEW
Tool · Pet · cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/piecie-art/Piecie Animal Tony.jpg`.*

**Attach:** this Mosje takes 10 less damage from attacks. A Coert or Binti takes 20 less instead.
*Niet van ons, maar hij woont hier.*

### Bong Hit Demolition · NEW
Substance · cost 1 · ● Common · draft, not in the deck
*Art: `assets/piecie-art/Bong Hit Demolition.jpeg`.*

Target 1 opponent Mosje. Destroy 1 tool attached to it.

### Slecht Gezet · NEW
Trick · cost 0 · ● Common · draft, not in the deck

Destroy the Place in play.

### De Belt · NEW
Trick · cost 2 · ◆ Uncommon · draft, not in the deck

Target 1 opponent Mosje. Move 1 tool attached to it to one of your Mosjes.

## Snelle (reactions on the opponent's turn)

### The Protector
cost 1 · deck max 1 · ◆ Uncommon · 1× in deck

When one of your Mosjes would take damage from an attack: it takes 30 less.

### Ff Haaltje Nemen
cost 0 · ◆ Uncommon · 1× in deck

When your Active is Knocked Out: draw 1.

### Jensen! · NEW
cost 1 · deck max 2 · ◆ Uncommon · draft, not in the deck
*Art: `assets/snelle-art/Jensen.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

When your opponent plays a Piecie: cancel it.

### Aansteker · NEW
cost 0 · ● Common · draft, not in the deck
*Art: `assets/snelle-art/Aansteker.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

After your Active takes damage from an attack: put 20 damage on the attacking Mosje.

### Bodyguard · NEW
cost 1 · ◆ Uncommon · draft, not in the deck
*Art: `assets/snelle-art/Bodyguard.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

When an opponent's Mosje attacks: switch your Active with one of your Benched Mosjes. The new Active takes the attack.

### Nog Niet Klaar · NEW
cost 2 · deck max 1 · ◆ Uncommon · draft, not in the deck

When your Active would be Knocked Out by an attack: it stays in play with 10 HP left.

### Je Weet Niet · NEW
cost 0 · ● Common · draft, not in the deck

When your opponent rolls dice: they roll all of them again.

### Jammertje Gepakt! · NEW
cost 1 · ◆ Uncommon · draft, not in the deck

When your opponent attaches a tool: cancel it. Put it on the bottom of their deck.

## Places (shared, affect both players)

### Gym
◆ Uncommon · 1× in deck

Attacks by Physical Mosjes do +10.
*Alleen de sterksten overleven.*

### Arcade
◆ Uncommon · 1× in deck

Once per turn, each player can retreat a Digital Mosje for free.

### Bank Chilling
◆ Uncommon · 1× in deck

At the end of each turn, remove 10 damage from every Benched Mosje.
*Gewoon lekker chillen met z'n allen.*

### #Woonkamer · NEW
◆ Uncommon · draft, not in the deck
*Art: `assets/place-art/place-Woonkamer.png` (Perchance, picked 1 Dec; 512×768, upscale before print).*

Attacks by Digital Mosjes do +10.

### Het Podium · NEW
◆ Uncommon · draft, not in the deck

Attacks by Creative Mosjes do +10.

### Ronnie's Kitchen · NEW
◆ Uncommon · draft, not in the deck

When a player attaches a Special Energy that removes damage: it removes 10 more.

### Dooie Boel · NEW
◆ Uncommon · draft, not in the deck

Players can't play Snelle.

### Zo is Natuur · NEW
◆ Uncommon · draft, not in the deck
*Art: `assets/place-art/place-Zo is Natuur.jpeg`.*

Damage can't be put on Benched Mosjes.

## Rule words the NEW cards need
- **Switch:** swap an Active with a Benched Mosje. It is not a retreat: no Energy is paid and it doesn't use up your retreat. Damage, Energy and tools stay. A Mosje switched up this turn counts as "moved from your Bench to Active" (Youri).
- **Pets:** a Mosje can have only 1 Pet tool attached (Gandalf, 1 Dec). Stops two pets stacking into a wall.
- **Moving a tool (De Belt):** the tool limit and the 1-Pet limit still count. A Mosje that is full can't take it.
- **Lasting Piecie (Shhh, popo komt!):** a Piecie with a duration stays face-up next to the board until it ends, then goes to the discard pile.
- **HP left:** a Mosje's HP minus the damage on it (Harde Didde, Nog Niet Klaar).
- **Cancel (Jensen!):** the Piecie does nothing and goes to its owner's discard pile; its cost stays paid.
- **Roll again (DJ 80/20, Je Weet Niet):** the new result always counts.
- **Wording:** every Bench text follows the *Bench Wording List (1 Dec)* in the Project, the Pokémon-side version of the Effect Library's Yu-Gi-Oh phrases.
- **Extra HP (Dumbbells):** a Mosje is Knocked Out when its damage ≥ printed HP + 20.
- **"Can't use [attack] during your next turn" (Gandoe, The Destroyer):** only that attack; Prikje still works, and retreating or switching clears it.

## What the current cards already use (so new ones can add something different)
- **Healing:** almost every Special Energy (10–30), Kan het?!, Bank Chilling.
- **Extra damage:** Te Hard Gaan (+20, costs 10 self-damage), Gym (+10 Physical), Alyssa (+20 at 50+ damage), Weakness.
- **Less damage:** Michelle (−10), Bowie & Stormey (−10 / −20), The Protector (−30).
- **Bench damage:** Kleine Taks (20 to a benched Mosje), Binti Brandt's attack (5).
- **Cards and Energy:** Youri draws 1 from the Bench, Ff Haaltje Nemen draws 1 on a KO, Coert attaches Energy back from the discard pile.
- **Moving:** retreat (paid in Energy), Arcade (free retreat for Digital), Youri's bonus for moving up this turn, Ronald's "can't retreat" lock.
- **Luck:** Kan het?! and Hocus Pocus roll a die.
- **Friend links:** Special Energies that favour named friends (Varkenspootjes; Dikke Jonko is a Piecie for anyone since 20 Dec 2026), Bowie & Stormey extra for Gandoe or Michelle.
- Not in the game yet: status effects like sleep or poison (the only lock is Ronald's can't-retreat), discard or hand disruption, searching the deck, switching the opponent's Active, evolutions or levels, more than one Place effect at a time.

## What the 46 NEW cards add
- **Switching:** Parkour West's Muurtje Over, Bodyguard. (No card switches the opponent's Active: that is the strongest effect in Pokémon and not needed yet.)
- **Hand disruption and reading:** Jantje Jantje... (you pick the discard), Stookerino (they pick), Jeffrey's Bluf (look).
- **Finisher:** Harde Didde (Knock Out a Mosje with 30 HP or less left).
- **Searching the deck:** Mouse (Keyboard), Keyboard (Digital Mosje), Ronald's Even Prepjes (Energy).
- **Counters:** Jensen! (cancel a Piecie), Aansteker (hit back), Nog Niet Klaar (survive at 10 HP), Je Weet Niet (roll again), Dooie Boel (no Snelle), Shhh, popo komt! (lock the Place), Slecht Gezet (destroy the Place), Zo is Natuur (no Bench damage).
- **Type support:** #Woonkamer and Het Podium give Digital and Creative their own Gym; Protein Shake, Mouse and the friend links (Coert, Ronald) lean on types and names.
- **Pets:** ViannaPoes, Katten & Vogels, Ming's Daggoe and Tony join Bowie & Stormey: same text, each favours other friends. With Koksmes, Hawaiishirt and Dumbbells that makes 8 tools.
- **Removing tools:** Bong Hit Demolition (destroy 1), De Belt (steal 1), Jammertje Gepakt! (cancel one as it's attached).
- **Bigger bodies:** Gandoe, The Destroyer (130 HP, no ability) and Dumbbells (+20 HP).
- Still not in the game: status effects (sleep, poison), evolutions or levels, more than one Place at a time.

## Limits for new cards
- Same card kinds and frame (MOSJES Design System). Numbers in steps of 10.
- Every effect has to work on a printed card (it becomes a physical card game).
- Names and flavour come from the friend group (Dutch in-jokes welcome).
- New cards are proposals: Gandalf decides; the rules and these cards don't change without his go.
