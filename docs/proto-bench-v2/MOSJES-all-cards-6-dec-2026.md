# MOSJES Bench v2: every card in the game

*Exported 6 Dec 2026 from the live game (eightytwenty.nl/Mosjescardgame), `data/deck.json` on branch `bench-live`. 73 cards. Exploration, not FINAL: every number is a placeholder for playtesting.*

**For Claude Design:** this is the full card pool with the exact texts the game uses, as a base for designing new effects. When you propose a new effect, say which card it replaces or adds, and keep to one job per card (Gandalf prefers simple effects). Mechanics the engine already supports are listed at the end, so reusing them is cheap.

## The rules in short

- **Goal:** Knock Out 3 of your opponent's Mosjes, or Knock Out their Active when they have no Mosje on the Bench to move up.
- **Board:** 1 Active Mosje (only it attacks and gets attacked, unless a card says Bench), up to 3 on the Bench, one shared **Place** in the middle that affects both players.
- **Deck:** 30 cards, draw 7 to start (no Mosje: show, reshuffle, redraw; the opponent may draw 1 extra). Coin flip for who goes first; the first player can't attack on turn 1.
- **Turn:** draw 1 → attach 1 Energy, bench Mosjes, play Piecies, play 1 Place, retreat once, use Abilities → attack (attacking ends your turn).
- **Energy:** Basic (Physical, Digital, Creative) pays its own type; Special Energy counts as 1 but only pays the ★ (any) part. Nothing is spent when you attack.
- **Paying costs:** a Piecie or Snelle with cost N is paid by discarding N Energy attached to any of your Mosjes.
- **Damage:** in steps of 10. Printed damage → attacker boosts → +20 Weakness → defender reductions → minimum 0. Damage a card *puts on* a Mosje is not an attack (no Weakness, no reductions).
- **Weakness triangle:** Physical beats Digital, Digital beats Creative, Creative beats Physical. +20 damage.
- **Tools:** max 2 per Mosje (Jeffrey 3), of which max 1 Pet. They stay through retreat.
- **Snelle:** reactions played on the opponent's turn when the card says; one per trigger, no chains.
- **Cost pips:** P / D / C = 1 Basic Energy of that type; ★ = any Energy.

## Count

| Kind | Cards |
| --- | --- |
| Mosjes | 23 |
| Energy | 9 |
| Piecies | 25 |
| Snelle | 8 |
| Places | 8 |

Rarity in boosters: 18 Common, 32 Uncommon, 23 Rare. Starter decks: Sterke Jongens, Gamekamer.

## Mosjes

### DJ 80/20, The Lucky Mixer

*#1 · Rare · in starter: —*

- **Creative** · 90 HP · weak to Digital (+20) · retreat 1
- **Ability:** Once during your turn, after you roll dice: you can roll 1 of them again.
- **Drop de Beat** [C ★ ★]: 10/90. Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10.

### Michelle, Iron Tuk

*#2 · Rare · in starter: Sterke Jongens ×1*

- **Physical** · 110 HP · weak to Creative (+20) · retreat 2
- **Ability:** Michelle and your Gandoes take 10 less damage from attacks.
- **Ironman** [P ★]: 30+ — If you have a Gandoe in play: +30.

### Jeffrey, The Strongman

*#3 · Rare · in starter: —*

- **Physical** · 120 HP · weak to Creative (+20) · retreat 2
- **Ability:** Jeffrey can hold 3 tools.
- **Opdrukken** [P]: 20
- **Deadlift** [P ★ ★]: 60

### Alyssa, The Bulldozer

*#4 · Rare · in starter: Sterke Jongens ×2*

- **Physical** · 100 HP · weak to Creative (+20) · retreat 1
- **Ability:** While Alyssa has 50 or more damage on her, Charge! does +20.
- **Charge!** [P ★]: 40. Put 10 damage on Alyssa.

### Youri, The Speedrunner

*#5 · Rare · in starter: —*

- **Digital** · 70 HP · weak to Physical (+20) · retreat 0
- **Ability:** Once during your turn, while Youri is on de Bank: draw 1.
- **World Record Run** [D]: 20. If Youri moved from de Bank to Active this turn: +30.

### Coert, The Hawaiian Tech Savant

*#6 · Rare · in starter: Gamekamer ×2*

- **Digital** · 110 HP · weak to Physical (+20) · retreat 1
- **Aloha Tech Support** [D ★]: 50. Attach 1 Basic Energy from your discard pile to one of your Mosjes on de Bank.

### Ronald, Dr. Phill-osoof

*#7 · Rare · in starter: Sterke Jongens ×1*

- **Creative** · 100 HP · weak to Digital (+20) · retreat 1
- **Nog Eén Shotje** [C]: 20
- **Ongevraagd Advies** [C ★ ★]: 50. The Defending Mosje can't retreat during your opponent's next turn.

### Binti, The Sharp Tongue

*#8 · Rare · in starter: Gamekamer ×1*

- **Creative** · 100 HP · weak to Digital (+20) · retreat 1
- **Binti Brandt** [C ★]: 40. Also put 5 damage on one of your opponent's Mosjes on de Bank.

### Parkour West, The Flow Fighter

*#9 · Rare · in starter: —*

- **Physical** · 90 HP · weak to Creative (+20) · retreat 1 · counts as a West (for Special Energy)
- **Muurtje Over** [P]: 10. Switch this Mosje with one of your Mosjes on de Bank.
- **Over Alle Daken** [P ★]: 30. Roll 1 die. 4+: prevent all damage from attacks done to this Mosje during your opponent's next turn.

### Martin, The Precision Driver

*#10 · Rare · in starter: —*

- **Digital** · 100 HP · weak to Physical (+20) · retreat 1
- **Ideale Lijn** [D]: 20
- **Vol Gas** [D ★ ★]: 80. Discard 1 Energy from this Mosje.

### Ming, The Natural

*#11 · Rare · in starter: Sterke Jongens ×1*

- **Creative** · 90 HP · weak to Digital (+20) · retreat 1
- **Natuurtalent** [C]: 20
- **Zwoele Ming Power** [C ★ ★]: 50+. If you played a Place this turn: +20.

### Tuk, The Healing Spirit

*#12 · Rare · in starter: —*

- **Creative** · 70 HP · weak to Digital (+20) · retreat 0
- **Ability:** Once during your turn: remove 10 damage from one of your Mosjes.
- **Kattenknuffel** [C ★]: 20+. Roll 1 die. 4+: +20, and remove 20 damage from one of your Mosjes.

### Cless, The Grinder

*#13 · Rare · in starter: Gamekamer ×1*

- **Digital** · 110 HP · weak to Physical (+20) · retreat 2
- **Grinden** [D]: 20. Attach 1 Basic Energy from your discard pile to this Mosje.
- **Hoogste Level** [D ★ ★]: 90. Discard 1 Energy from this Mosje.

### Chris, The Beatmaker

*#14 · Rare · in starter: Gamekamer ×1 · no art yet*

- **Creative** · 100 HP · weak to Digital (+20) · retreat 1
- **Beatje Maken** [C]. Draw 2.
- **Stepchart** [C ★ ★]: 20×. Roll 3 dice. 20 damage for each 4+.

### Gandoe, The Cloude Wizard

*#15 · Rare · in starter: —*

- **Digital** · 90 HP · weak to Physical (+20) · retreat 1
- **Vibe Coded** [D ★]: 40
- **Hocus Pocus** [D ★ ★]: 20×. Roll 3 dice. 20 damage for each 4+.

### Ronald, The Master Chef

*#16 · Rare · in starter: —*

- **Physical** · 100 HP · weak to Creative (+20) · retreat 2
- **Even Prepjes** [P]. Search your deck for a Ronald Kip or Kannetje Melk and attach it to this Mosje. Shuffle your deck.
- **Koekenpan Klap** [P ★ ★]: 60

### Gandoe, The Destroyer

*#17 · Rare · in starter: Sterke Jongens ×1*

- **Physical** · 110 HP · weak to Creative (+20) · retreat 3
- **Prikje** [P]: 20
- **Lichten Uit** [P P ★]: 90. Discard 1 Energy from this Mosje.

### FPS Coert

*#18 · Rare · in starter: —*

- **Digital** · 80 HP · weak to Physical (+20) · retreat 1 · counts as a Coert (for Special Energy)
- **Ability:** While a West is in play: Headshot puts 50 damage instead of 30. (19 Dec 2026)
- **Headshot** [D ★]. Put 30 damage on 1 of your opponent's Mosjes on de Bank.
- **Rush B** [D ★ ★]: 60

### Flightsim Coert

*#19 · Rare · in starter: —*

- **Digital** · 100 HP · weak to Physical (+20) · retreat 2 · counts as a Coert (for Special Energy)
- **Checklist** [D]. Draw 2.
- **Butter Landing** [D ★ ★]: 40. Remove 20 damage from one of your Mosjes.

### Jeffrey, The Silent Gambler

*#20 · Rare · in starter: —*

- **Creative** · 80 HP · weak to Digital (+20) · retreat 1
- **Bluf** [C]: 10. Look at your opponent's hand.
- **Dubbel of Niks** [C ★]: 30. Roll 1 die. 4+: discard 1 Energy from your opponent's Active.

### Jeffrey, The Maple

*#21 · Rare · in starter: Gamekamer ×1*

- **Digital** · 130 HP · weak to Physical (+20) · retreat 2
- **Scroll Gokken** [D]. Roll 1 die. 4+: this Mosje's attacks do +30 during your next turn.
- **Bossen** [D ★ ★]: 80. Discard 1 Energy from this Mosje.

### Aad, The Master Key

*#72 · Rare · in starter: —*

- **Creative** · 120 HP · weak to Digital (+20) · retreat 2
- **Sleuteltje Bijmaken** [C]. Search your deck for a tool and attach it to one of your Mosjes. Shuffle your deck.
- **Op Slot** [C ★ ★]: 50+. Your opponent can't play Snelle until the end of your next turn. If you have a Gandoe in play: +20.

### Chris, Widestance

*#73 · Rare · in starter: —*

- **Physical** · 90 HP · weak to Creative (+20) · retreat 1
- **Stepchart** [P]. Look at the top 3 cards of your deck. Put them back in any order.
- **Full Combo** [P ★]: 20+. Roll 1 die up to 5 times; stop at the first 3 or lower. +20 for each 4+.

## Energy

### Physical Energy

*#22 · Common · in starter: Sterke Jongens ×8*

- **Basic Physical Energy**, no deck limit

### Digital Energy

*#23 · Common · in starter: Gamekamer ×8*

- **Basic Digital Energy**, no deck limit

### Creative Energy

*#24 · Common · in starter: Sterke Jongens ×3, Gamekamer ×3*

- **Basic Creative Energy**, no deck limit

### Kannetje Melk

*#25 · Common · in starter: Sterke Jongens ×1*

- **Special Energy** (max 4 per deck) · friends: Everyone
- When you attach this: remove 10 damage from that Mosje.

### Ronald Kip

*#26 · Uncommon · in starter: —*

- **Special Energy** (max 2 per deck) · friends: Everyone (Ronald cooks)
- When you attach this: remove 20 damage from that Mosje.

### Dikke Jonko

*#152 · Common · in starter: — (20 Dec 2026: "Doorroken", Dikke Jonko → Affoe → Straffoe)*

- **Piecie · Substance** · cost 2 (max 2 per deck) · anyone can play it
- Remove 40 damage from one of your Mosjes. Search your deck for an Affoe and put it in your hand. Shuffle your deck.

### Affoe

*#153 · Common · new 20 Dec 2026 · no picture yet*

- **Piecie · Substance** · cost 1 (max 2 per deck)
- Remove 20 damage from one of your Mosjes. Search your deck for a Straffoe and put it in your hand. Shuffle your deck.

### Straffoe

*#154 · Common · changed 20 Dec 2026*

- **Piecie · Substance** · cost 0 (max 2 per deck)
- Roll 1 die. 1–3: put 10 damage on your Active. 4–6: remove 10 damage from one of your Mosjes.

### Varkenspootjes

*#28 · Uncommon · in starter: Gamekamer ×1*

- **Special Energy** (max 2 per deck) · friends: Binti
- When you attach this to a Binti: remove 30 damage from her.

### Coert's Bong

*#39 · Uncommon · in starter: Gamekamer ×1*

- **Special Energy** (max 2 per deck) · friends: Coert
- While this is attached to a Coert: that Mosje takes 20 less damage from attacks.

### Ronald's Fles Fireman

*#40 · Uncommon · in starter: — · no art yet*

- **Special Energy** (max 2 per deck) · friends: Ronald
- When you attach this to a Ronald: that Mosje's attacks do +20 this turn.

## Piecies

### Te Hard Gaan

*#29 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Attack · Substance** · cost 0
- Your Active's attacks do +20 this turn. Put 10 damage on it.

### Kleine Taks

*#30 · Common · in starter: Gamekamer ×1*

- **Piecie · Attack** · cost 1
- Put 20 damage on one of your opponent's Mosjes on de Bank.

### Rebouleh

*#31 · Common · in starter: —*

- **Piecie · Substance** · cost 0
- This turn, your Active Mosje may attack twice. During your next turn, it can't attack.

### Kan het?!

*#32 · Common · in starter: —*

- **Piecie · Substance** · cost 0
- Roll 1 die for one of your Mosjes. 1–4: it takes 10 damage. 5–6: remove 40 damage from it.
- *“...KAN HET?!”*

### Bowie & Stormey

*#33 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Tool · Pet** · cost 1
- Attach to one of your Mosjes. It takes 10 less damage from attacks. A Gandoe or Michelle takes 20 less instead.

### Protein Shake

*#41 · Common · in starter: Sterke Jongens ×1*

- **Piecie · Food** · cost 0
- Remove 30 damage from one of your Physical Mosjes.

### Texas Pizza

*#42 · Common · in starter: Gamekamer ×1*

- **Piecie · Food** · cost 0
- Remove 20 damage from one of your Mosjes. A Coert has 40 removed instead.
- *“Salami pizza from the freezer: Coert's favourite.”*

### Mouse

*#43 · Uncommon · in starter: Gamekamer ×1*

- **Piecie · Gear** · cost 0
- Search your deck for a Digital Mosje, show it and put it into your hand. Shuffle your deck.

### Super Saiyan Mos

*#44 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Attack** · cost 1
- Your Active's attacks do +30 this turn.

### Harde Didde

*#45 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Attack** · cost 1
- Target 1 opponent Mosje with 30 HP or less left. It is Knocked Out.

### Laat me chillen!

*#46 · Common · in starter: —*

- **Piecie · Trick** · cost 0
- Your Active takes 20 less damage from attacks during your opponent's next turn.

### Stookerino

*#47 · Common · in starter: — · no art yet*

- **Piecie · Trick** · cost 0
- Your opponent chooses 1 card from their hand. They discard it.

### Shhh, popo komt!

*#48 · Common · in starter: —*

- **Piecie · Trick** · cost 0
- Players can't play Places, and the Place in play can't be destroyed, until the end of your next turn.
- *“Iedereen rustig blijven zitten.”*

### TemPiecie

*#49 · Common · in starter: — · no art yet*

- **Piecie · Trick** · cost 0
- Put 1 Piecie other than TemPiecie from your discard pile into your hand.

### Jantje Jantje...

*#50 · Uncommon · in starter: Gamekamer ×1 · no art yet*

- **Piecie · Trick** · cost 1
- Look at your opponent's hand and choose 1 Piecie or Snelle there. They discard it.

### Koksmes

*#51 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Tool · Gear** · cost 1
- Attach: this Mosje's attacks do +10. A Ronald's attacks do +20 instead.

### Hawaiishirt

*#52 · Common · in starter: Gamekamer ×1*

- **Piecie · Tool · Gear** · cost 0
- Attach: this Mosje's retreat costs 1 less. A Coert's retreat costs 0 instead.

### Dumbbells

*#53 · Uncommon · in starter: —*

- **Piecie · Tool · Gear** · cost 1
- Attach: this Mosje gets +20 HP.

### ViannaPoes

*#54 · Uncommon · in starter: — · no art yet*

- **Piecie · Tool · Pet** · cost 1
- Attach: this Mosje takes 10 less damage from attacks. A Cless takes 20 less instead.

### Katten & Vogels

*#55 · Uncommon · in starter: Sterke Jongens ×1*

- **Piecie · Tool · Pet** · cost 1
- Attach: this Mosje takes 10 less damage from attacks. A Jisca or Alyssa takes 20 less instead.

### Ming's Daggoe

*#56 · Uncommon · in starter: — · no art yet*

- **Piecie · Tool · Pet** · cost 1
- Attach: this Mosje takes 10 less damage from attacks. A Ming takes 20 less instead.

### Tony

*#57 · Uncommon · in starter: Gamekamer ×1*

- **Piecie · Tool · Pet** · cost 1
- Attach: this Mosje takes 10 less damage from attacks. A Coert or Binti takes 20 less instead.
- *“Niet van ons, maar hij woont hier.”*

### Bong Hit Demolition

*#58 · Common · in starter: Gamekamer ×1*

- **Piecie · Substance** · cost 1
- Target 1 opponent Mosje. Destroy 1 tool attached to it.

### Slecht Gezet

*#59 · Common · in starter: — · no art yet*

- **Piecie · Trick** · cost 0
- Destroy the Place in play.

### De Belt

*#60 · Uncommon · in starter: — · no art yet*

- **Piecie · Trick** · cost 2
- Target 1 opponent Mosje. Move 1 tool attached to it to one of your Mosjes.

## Snelle (reactions)

### The Protector

*#34 · Uncommon · in starter: —*

- **Snelle** · cost 1 · max 1 per deck
- Your opponent's turn, when one of your Mosjes would take damage from an attack: it takes 30 less.

### Ff Haaltje Nemen

*#35 · Uncommon · in starter: Gamekamer ×1*

- **Snelle** · cost 0
- Your opponent's turn, when your Active is Knocked Out: draw 1.

### Jensen!

*#61 · Uncommon · in starter: Gamekamer ×1*

- **Snelle** · cost 1 · max 2 per deck
- When your opponent plays a Piecie: cancel it.

### Aansteker

*#62 · Common · in starter: Sterke Jongens ×1*

- **Snelle** · cost 0
- After your Active takes damage from an attack: put 20 damage on the attacking Mosje.

### Bodyguard

*#63 · Uncommon · in starter: Sterke Jongens ×1*

- **Snelle** · cost 1
- When an opponent's Mosje attacks: switch your Active with one of your Mosjes on de Bank. The new Active takes the attack.

### Nog Niet Klaar

*#64 · Uncommon · in starter: — · no art yet*

- **Snelle** · cost 2 · max 1 per deck
- When your Active would be Knocked Out by an attack: it stays in play with 10 HP left.

### Je Weet Niet

*#65 · Common · in starter: — · no art yet*

- **Snelle** · cost 0
- When your opponent rolls dice: they roll all of them again.

### Jammertje Gepakt!

*#66 · Uncommon · in starter: — · no art yet*

- **Snelle** · cost 1
- When your opponent attaches a tool: cancel it. Put it on the bottom of their deck.

## Places

### Gym

*#36 · Uncommon · in starter: Sterke Jongens ×1*

- **Place**
- Attacks by Physical Mosjes do +10.
- *“Alleen de sterksten overleven.”*

### Arcade

*#37 · Uncommon · in starter: Gamekamer ×1*

- **Place**
- Once during each player's turn, they may retreat a Digital Mosje for free.

### Bank Chilling

*#38 · Uncommon · in starter: Sterke Jongens ×1*

- **Place**
- At the end of each turn, remove 10 damage from every Mosje on de Bank.
- *“Gewoon lekker chillen met z'n allen.”*

### #Woonkamer

*#67 · Uncommon · in starter: Gamekamer ×1*

- **Place**
- Attacks by Digital Mosjes do +10.

### Het Podium

*#68 · Uncommon · in starter: — · no art yet*

- **Place**
- Attacks by Creative Mosjes do +10.

### Ronnie's Kitchen

*#69 · Uncommon · in starter: — · no art yet*

- **Place**
- When a player attaches a Special Energy that removes damage: it removes 10 more.

### Dooie Boel

*#70 · Uncommon · in starter: — · no art yet*

- **Place**
- Players can't play Snelle.

### Zo is Natuur

*#71 · Uncommon · in starter: —*

- **Place**
- Damage can't be put on Mosjes on de Bank.

## Mechanics the engine already has

Reusing one of these needs little new code:

- Dice: roll N dice, hits on 4+ (or another number); roll-until-fail combos (Full Combo); rerolls (DJ 80/20, Je Weet Niet).
- Search the deck for a card (Sleuteltje Bijmaken), look at the top cards and reorder them (Stepchart), draw cards.
- Damage boosts this turn or next turn, damage reduction, prevent all damage next turn, bench damage, self-damage, healing (remove damage).
- Switch / retreat effects, block the opponent's retreat, attack twice in one turn plus a "can't attack next turn" crash (Rebouleh).
- Block Snelle until the end of your next turn (Op Slot); cancel a Piecie (Jensen, Jammertje Gepakt).
- Energy from the discard pile onto a Mosje, extra Energy attach, Special Energy that heals its friends.
- Tools (max 2, 1 Pet), Places that boost a type or trigger at the end of each turn.
- Synergy: an effect that is stronger when a named Mosje is also in play (e.g. Op Slot +20 with a Gandoe).
