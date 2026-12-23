window.CARDS={
 "chris-beatmaker": {
  "id": "chris-beatmaker",
  "number": 29,
  "kind": "mosje",
  "type": "Creative",
  "name": "Chris",
  "epithet": "The Beatmaker",
  "hp": 100,
  "weakness": "Digital",
  "retreat": 1,
  "attacks": [
   {
    "name": "Beatje Maken",
    "cost": [
     "C"
    ],
    "text": "Draw 2."
   },
   {
    "name": "Stepchart",
    "cost": [
     "C",
     "*",
     "*"
    ],
    "damage": "20×",
    "text": "Roll 3 dice. 20 damage for each 4+."
   }
  ],
  "art": "art/chris-beatmaker.jpg"
 },
 "coert-tech-savant": {
  "id": "coert-tech-savant",
  "number": 35,
  "kind": "mosje",
  "type": "Digital",
  "name": "Coert",
  "epithet": "The Hawaiian Tech Savant",
  "hp": 110,
  "weakness": "Physical",
  "retreat": 1,
  "attacks": [
   {
    "name": "Aloha Tech Support",
    "cost": [
     "D",
     "*"
    ],
    "damage": 50,
    "text": "Attach 1 Basic Energy from your discard pile to one of your Mosjes on de Bank."
   }
  ],
  "art": "art/coert-tech-savant.jpg",
  "artPos": "50% 20%"
 },
 "cless-grinder": {
  "id": "cless-grinder",
  "number": 33,
  "kind": "mosje",
  "type": "Digital",
  "name": "Cless",
  "epithet": "The Grinder",
  "hp": 110,
  "weakness": "Physical",
  "retreat": 2,
  "attacks": [
   {
    "name": "Grinden",
    "cost": [
     "D"
    ],
    "damage": 20,
    "text": "Attach 1 Basic Energy from your discard pile to this Mosje."
   },
   {
    "name": "Hoogste Level",
    "cost": [
     "D",
     "*",
     "*"
    ],
    "damage": 90,
    "text": "Discard 1 Energy from this Mosje."
   }
  ],
  "art": "art/cless-grinder.jpg",
  "artPos": "50% 30%"
 },
 "jisca-maestro": {
  "id": "jisca-maestro",
  "number": 94,
  "kind": "mosje",
  "type": "Creative",
  "name": "Jisca",
  "epithet": "The Maestro",
  "friend": "Jisca",
  "hp": 90,
  "weakness": "Digital",
  "retreat": 1,
  "ability": "Once during your turn, after you play a Piecie: roll 1 die. 5–6: draw 1.",
  "attacks": [
   {
    "name": "Dirigeren",
    "cost": [
     "C",
     "*"
    ],
    "damage": 30
   },
   {
    "name": "Crescendo",
    "cost": [
     "C",
     "*",
     "*"
    ],
    "damage": "30+",
    "text": "+10 for each Piecie you played this turn (max +40)."
   }
  ],
  "art": "art/jisca-maestro.jpg",
  "artPos": "50% 30%"
 },
 "parkour-west": {
  "id": "parkour-west",
  "number": 65,
  "kind": "mosje",
  "type": "Physical",
  "name": "Parkour West",
  "epithet": "The Flow Fighter",
  "hp": 90,
  "weakness": "Creative",
  "retreat": 1,
  "friend": "West",
  "attacks": [
   {
    "name": "Muurtje Over",
    "cost": [
     "P"
    ],
    "damage": 10,
    "text": "Switch this Mosje with one of your Mosjes on de Bank."
   },
   {
    "name": "Over Alle Daken",
    "cost": [
     "P",
     "*"
    ],
    "damage": 30,
    "text": "Roll 1 die. 4+: prevent all damage from attacks done to this Mosje during your opponent's next turn."
   }
  ],
  "art": "art/parkour-west.jpg",
  "artPos": "50% 35%",
  "tileZoom": 1.4,
  "tileUp": 18
 },
 "viannapoes": {
  "id": "viannapoes",
  "number": 78,
  "kind": "piecie",
  "subtype": "Tool · Pet",
  "cost": 1,
  "name": "ViannaPoes",
  "text": "Attach: this Mosje takes 20 less damage from attacks. A Cless takes 30 less instead.",
  "art": "art/viannapoes.jpg"
 },
 "dikke-jonko": {
  "id": "dikke-jonko",
  "number": 150,
  "kind": "piecie",
  "subtype": "Substance",
  "cost": 2,
  "limit": 2,
  "substance": true,
  "name": "Dikke Jonko",
  "text": "Remove 40 damage from one of your Mosjes. Search your deck for an Affoe and put it in your hand. Shuffle your deck.",
  "art": "art/dikke-jonko.jpg",
  "artPos": "50% 40%"
 },
 "tikker": {
  "id": "tikker",
  "number": 124,
  "kind": "piecie",
  "subtype": "Substance",
  "cost": 0,
  "substance": true,
  "name": "Tikker",
  "text": "Remove 120 damage from one of your Mosjes. It can't attack during your next turn.",
  "art": "art/tikker.jpg",
  "artPos": "50% 40%"
 },
 "malibu-cola": {
  "id": "malibu-cola",
  "number": 112,
  "kind": "piecie",
  "subtype": "Tool · Food · Substance",
  "cost": 1,
  "substance": true,
  "name": "Malibu Cola",
  "text": "Attach. During your next 3 turns, if this Mosje has damage on it, its attacks do +30. Then discard this.",
  "art": "art/malibu-cola.jpg"
 },
 "pot-of-weed": {
  "id": "pot-of-weed",
  "number": 122,
  "kind": "piecie",
  "subtype": "Substance",
  "cost": 1,
  "substance": true,
  "name": "Pot of Weed",
  "text": "Draw 2.",
  "art": "art/pot-of-weed.jpg",
  "artPos": "50% 40%"
 },
 "coerts-bong": {
  "id": "coerts-bong",
  "number": 37,
  "kind": "energy",
  "energy": "special",
  "limit": 2,
  "fans": "Coert",
  "substance": true,
  "name": "Coert's Bong",
  "text": "While this is attached to a Coert: that Mosje takes 40 less damage from attacks.",
  "art": "art/coerts-bong.jpg",
  "artPos": "50% 40%"
 },
 "grammetje-pieter": {
  "id": "grammetje-pieter",
  "number": 125,
  "kind": "piecie",
  "subtype": "Substance",
  "cost": 0,
  "substance": true,
  "name": "Grammetje Pieter",
  "text": "Put this on one of your Mosjes. At the start of your next 3 turns, roll 1 die for it. 1–3: put 10 damage on it. 4–6: remove 40 damage from it. Then discard this.",
  "art": "art/grammetje-pieter.jpg",
  "artPos": "50% 40%"
 }
};
