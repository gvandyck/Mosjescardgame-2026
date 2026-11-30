/* Generated from data/deck.json — edit that file, then run: node tools/make-deck-js.cjs */
globalThis.MOSJES_DECK = {
  "meta": {
    "name": "Obby Crew (Bench v2 test deck)",
    "version": "proto-1 · 28 Nov 2026",
    "status": "EXPLORATION, not FINAL. All numbers are placeholders for playtesting.",
    "size": 30,
    "costSymbols": {
      "P": "1 Physical Energy (Basic only)",
      "D": "1 Digital Energy (Basic only)",
      "C": "1 Creative Energy (Basic only)",
      "*": "1 Energy of any kind (Basic or Special)"
    },
    "weakness": "Physical beats Digital, Digital beats Creative, Creative beats Physical. +20 damage."
  },
  "cards": [
    {
      "id": "jeffrey-strongman", "number": 1, "kind": "mosje", "type": "Physical", "copies": 1,
      "name": "Jeffrey", "epithet": "The Strongman",
      "hp": 120, "weakness": "Creative", "retreat": 2,
      "ability": "Jeffrey can hold 3 tools.",
      "attacks": [
        { "name": "Opdrukken", "cost": ["P"], "damage": 20 },
        { "name": "Deadlift", "cost": ["P", "*", "*"], "damage": 60 }
      ],
      "art": "assets/mosje-art/Jeffrey-The-Strongman.JPG", "artPos": "50% 22%"
    },
    {
      "id": "michelle-iron-tuk", "number": 2, "kind": "mosje", "type": "Physical", "copies": 1,
      "name": "Michelle", "epithet": "Iron Tuk",
      "hp": 110, "weakness": "Creative", "retreat": 2,
      "ability": "Michelle takes 10 less damage from attacks.",
      "attacks": [
        { "name": "Ironman", "cost": ["P", "*"], "damage": 40 }
      ],
      "art": "assets/mosje-art/Michelle-Iron-Tuk.jpeg", "artPos": "50% 20%"
    },
    {
      "id": "alyssa-bulldozer", "number": 3, "kind": "mosje", "type": "Physical", "copies": 1,
      "name": "Alyssa", "epithet": "The Bulldozer",
      "hp": 100, "weakness": "Creative", "retreat": 1,
      "ability": "While Alyssa has 50 or more damage on her, Charge! does +20.",
      "attacks": [
        { "name": "Charge!", "cost": ["P", "*"], "damage": 50, "text": "Put 10 damage on Alyssa." }
      ],
      "art": "assets/mosje-art/Alyssa The Bulldozer.png", "artPos": "50% 18%"
    },
    {
      "id": "gandoe-cloude-wizard", "number": 4, "kind": "mosje", "type": "Digital", "copies": 1,
      "name": "Gandoe", "epithet": "The Cloude Wizard",
      "hp": 90, "weakness": "Physical", "retreat": 1,
      "attacks": [
        { "name": "Vibe Coded", "cost": ["D", "*"], "damage": 40 },
        { "name": "Hocus Pocus", "cost": ["D", "*", "*"], "damage": "20×", "text": "Roll 3 dice. 20 damage for each 4+." }
      ],
      "art": "assets/mosje-art/Gandoe The Unpredictable Wizard.jpeg", "artPos": "50% 20%"
    },
    {
      "id": "youri-speedrunner", "number": 5, "kind": "mosje", "type": "Digital", "copies": 1,
      "name": "Youri", "epithet": "The Speedrunner",
      "hp": 70, "weakness": "Physical", "retreat": 0,
      "ability": "Once during your turn, while Youri is on your Bench: draw 1.",
      "attacks": [
        { "name": "World Record Run", "cost": ["D"], "damage": 20, "text": "If Youri moved from your Bench to Active this turn: +30." }
      ],
      "art": "assets/mosje-art/Youri The Speedrunner.jpg", "artPos": "50% 20%"
    },
    {
      "id": "coert-tech-savant", "number": 6, "kind": "mosje", "type": "Digital", "copies": 1,
      "name": "Coert", "epithet": "The Hawaiian Tech Savant",
      "hp": 90, "weakness": "Physical", "retreat": 1,
      "attacks": [
        { "name": "Aloha Tech Support", "cost": ["D", "*"], "damage": 30, "text": "Attach 1 Basic Energy from your discard pile to one of your Benched Mosjes." }
      ],
      "art": "assets/mosje-art/coert-hawaiian-tech-savant.jpg", "artPos": "50% 20%"
    },
    {
      "id": "ronald-dr-phill-osoof", "number": 7, "kind": "mosje", "type": "Creative", "copies": 1,
      "name": "Ronald", "epithet": "Dr. Phill-osoof",
      "hp": 100, "weakness": "Digital", "retreat": 1,
      "attacks": [
        { "name": "Nog Eén Shotje", "cost": ["C"], "damage": 20 },
        { "name": "Ongevraagd Advies", "cost": ["C", "*", "*"], "damage": 50, "text": "The Defending Mosje can't retreat during your opponent's next turn." }
      ],
      "art": "assets/mosje-art/Ronald The Master Mind.jpeg", "artPos": "50% 20%"
    },
    {
      "id": "binti-sharp-tongue", "number": 8, "kind": "mosje", "type": "Creative", "copies": 1,
      "name": "Binti", "epithet": "The Sharp Tongue",
      "hp": 80, "weakness": "Digital", "retreat": 1,
      "attacks": [
        { "name": "Binti Brandt", "cost": ["C", "*"], "damage": 20, "text": "Also put 20 damage on one of your opponent's Benched Mosjes." }
      ],
      "art": "assets/mosje-art/binti-the-sharp-tongue.jpg", "artPos": "50% 20%"
    },

    { "id": "energy-physical", "number": 9, "kind": "energy", "energy": "basic", "type": "Physical", "copies": 3, "name": "Physical Energy", "art": null },
    { "id": "energy-digital", "number": 10, "kind": "energy", "energy": "basic", "type": "Digital", "copies": 3, "name": "Digital Energy", "art": null },
    { "id": "energy-creative", "number": 11, "kind": "energy", "energy": "basic", "type": "Creative", "copies": 2, "name": "Creative Energy", "art": null },
    {
      "id": "kannetje-melk", "number": 12, "kind": "energy", "energy": "special", "copies": 1, "limit": 4,
      "name": "Kannetje Melk", "fans": "Everyone",
      "text": "When you attach this: remove 10 damage from that Mosje.",
      "art": "assets/piecie-art/kannetje-melk.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "ronald-kip", "number": 13, "kind": "energy", "energy": "special", "copies": 1, "limit": 2,
      "name": "Ronald Kip", "fans": "Everyone (Ronald cooks)",
      "text": "When you attach this: remove 20 damage from that Mosje.",
      "art": "assets/piecie-art/Ronald Kip.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "dikke-jonko", "number": 14, "kind": "energy", "energy": "special", "copies": 1, "limit": 2,
      "name": "Dikke Jonko", "fans": "Gandoe, West, Michelle, Chris, Cless",
      "text": "When you attach this to a Gandoe, West, Michelle, Chris or Cless: remove 20 damage from it.",
      "art": "assets/piecie-art/Dikke Jonko.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "varkenspootjes", "number": 15, "kind": "energy", "energy": "special", "copies": 1, "limit": 2,
      "name": "Varkenspootjes", "fans": "Binti",
      "text": "When you attach this to a Binti: remove 30 damage from her.",
      "art": "assets/piecie-art/varkenspootjes.jpeg", "artPos": "50% 40%"
    },

    {
      "id": "te-hard-gaan", "number": 16, "kind": "piecie", "subtype": "Attack", "copies": 1, "cost": 0,
      "name": "Te Hard Gaan",
      "text": "Your Active's attacks do +20 this turn. Put 10 damage on it.",
      "art": "assets/piecie-art/Te hard gaan.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "kleine-taks", "number": 17, "kind": "piecie", "subtype": "Attack", "copies": 1, "cost": 1,
      "name": "Kleine Taks",
      "text": "Put 20 damage on one of your opponent's Benched Mosjes.",
      "art": "assets/piecie-art/Kleine Taks.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "rebouleh", "number": 18, "kind": "piecie", "subtype": "Substance", "copies": 1, "cost": 0,
      "name": "Rebouleh",
      "text": "Attach 1 Basic Energy from your hand to one of your Benched Mosjes. Put 10 damage on that Mosje.",
      "art": "assets/piecie-art/Redbull.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "kan-het", "number": 19, "kind": "piecie", "subtype": "Substance", "copies": 1, "cost": 0,
      "name": "Kan het?!",
      "text": "Roll 1 die for one of your Mosjes. 1–4: it takes 10 damage. 5–6: remove 40 damage from it.",
      "flavour": "...KAN HET?!",
      "art": "assets/piecie-art/Kan het.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "bowie-stormey", "number": 20, "kind": "piecie", "subtype": "Tool · Pet", "copies": 1, "cost": 1,
      "name": "Bowie & Stormey",
      "text": "Attach to one of your Mosjes. It takes 10 less damage from attacks. A Gandoe or Michelle takes 20 less instead.",
      "art": "assets/piecie-art/Piecie Animal Bowie.jpg", "artPos": "50% 40%"
    },
    {
      "id": "the-protector", "number": 21, "kind": "snelle", "copies": 1, "cost": 1, "limit": 1,
      "name": "The Protector",
      "text": "Your opponent's turn, when one of your Mosjes would take damage from an attack: it takes 30 less.",
      "art": "assets/piecie-art/The Protector.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "ff-haaltje-nemen", "number": 22, "kind": "snelle", "copies": 1, "cost": 0,
      "name": "Ff Haaltje Nemen",
      "text": "Your opponent's turn, when your Active is Knocked Out: draw 2.",
      "art": "assets/piecie-art/FF Haaltje Nemen.jpeg", "artPos": "50% 40%"
    },

    {
      "id": "gym", "number": 23, "kind": "place", "copies": 1,
      "name": "Gym",
      "text": "Attacks by Physical Mosjes do +10.",
      "flavour": "Alleen de sterksten overleven.",
      "art": "assets/place-art/Place The Gym.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "arcade", "number": 24, "kind": "place", "copies": 1,
      "name": "Arcade",
      "text": "Once during each player's turn, they may retreat a Digital Mosje for free.",
      "art": "assets/place-art/Place-Arcade.jpeg", "artPos": "50% 40%"
    },
    {
      "id": "bank-chilling", "number": 25, "kind": "place", "copies": 1,
      "name": "Bank Chilling",
      "text": "At the end of each turn, remove 10 damage from every Benched Mosje.",
      "flavour": "Gewoon lekker chillen met z'n allen.",
      "art": "assets/place-art/place-bank.jpeg", "artPos": "50% 40%"
    }
  ]
};
