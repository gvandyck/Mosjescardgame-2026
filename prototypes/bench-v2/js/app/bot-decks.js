/* Bench v2 Auto battle: the bot's own decks (Gandalf, 31 Dec 2026: "make sure the bot decks are updated and are all different from eachother").
   Data only. Each deck is built around its own Mosjes: no Mosje is in two bot decks, and none is a starter deck, because
   friends often still play those. The starter decks stay what new players pick (deck.json "decks").
   A card changed or added? Look here too. Tests: bot-decks.test.ts. How strong each is: tools/bot-lab/opponents.cjs. */
(function (G) {
  'use strict';
  const P = 'energy-physical', D = 'energy-digital', C = 'energy-creative';
  G.MosjesBotDecks = [
    { id: 'gandoe-michelle', name: 'Gandoe & Michelle', cards: { 'gandoe-destroyer': 2, 'michelle-iron-tuk': 2, 'jeffrey-strongman': 2, [P]: 11,
      'shadowboxen': 2, 'boxing-gloves': 2, 'bowie-stormey': 2, 'knijpkat': 1, 'magicprompt': 1, 'texas-pizza': 2, 'thuiszorg': 1, 'de-box': 1, 'gym': 1 } },
    { id: 'coert-west', name: 'Coert & West', cards: { 'fps-coert': 2, 'fps-west': 2, 'coert-tech-savant': 2, [D]: 12,
      'yoke-pedals': 2, 'racestuur': 2, 'minimap': 1, 'kleine-taks': 1, 'super-saiyan-mos': 2, 'texas-pizza': 1, 'blaze-grenade': 1, 'woonkamer': 2 } },
    { id: 'youri-chris', name: 'Youri & Chris', cards: { 'youri-speedrunner': 2, 'chris-widestance': 2, 'chris-beatmaker': 1, [P]: 7, [D]: 5, [C]: 1,
      'blikje-monsteros': 2, 'dancepad': 1, 'boxing-gloves': 2, 'te-hard-gaan': 2, 'sleutelpuntje': 2, 'bodyguard': 1, 'silverstone': 2 } },
    { id: 'cless-binti', name: 'Cless & Binti', cards: { 'cless-teacher': 2, 'binti-sharp-tongue': 2, 'cless-grinder': 1, [C]: 10, [D]: 2,
      'late-night-clicks': 2, 'varkenspootjes': 2, 'koksmes': 2, 'chestpress': 1, 'roast-boekje': 1, 'super-saiyan-mos': 1, 'kanji-flashcards': 2, 'het-podium': 2 } },
    { id: 'jisca-alyssa', name: 'Jisca & Alyssa', cards: { 'jisca-maestro': 2, 'alyssa-bulldozer': 2, 'alyssa-fissa-fissa': 2, [P]: 8, [C]: 4,
      'katten-vogels': 1, 'rugbybal': 1, 'protein-shake': 2, 'te-hard-gaan': 1, 'sleutelpuntje': 2, 'a-mili': 2, 'protector': 1, 'gym': 1, 'rugby-training': 1 } },
    { id: 'ronald-ming', name: 'Ronald & Ming', cards: { 'ronald-dr-phill-osoof': 2, 'ming-natural': 2, 'ronald-master-chef': 1, [C]: 11, [P]: 1,
      'fles-fireman': 2, 'ronald-kip': 2, 'koksmes': 2, 'zwoele-ming-power': 1, 'mings-daggoe': 1, 'chefs-special': 2, 'ronnies-kitchen': 1, 'perron': 1, 'obby-keuken': 1 } },
    { id: 'jeffrey-martin', name: 'Jeffrey & Martin', cards: { 'jeffrey-maple': 2, 'martin-precision-driver': 2, 'gandoe-cloude-wizard': 1, [D]: 12,
      'jeffreys-plates': 1, 'autoclicker': 2, 'firewall': 1, 'keyboard': 2, 'a-mili': 2, 'lucky-coin': 1, 'jensen': 2, 'arcade': 1, 'woonkamer': 1 } },
    { id: 'aad-tuk', name: 'Aad & Tuk', cards: { 'aad-master-key': 2, 'tuk-healing-spirit': 2, 'dj-8020': 1, [C]: 11,
      'turblow': 2, 'malibu-cola': 1, 'viannapoes': 2, 'dubbele-dosis': 1, 'pot-of-weed': 2, 'larry-zegeltje': 1, 'laat-me-chillen': 1, 'bijna-welloe': 2, 'terras-aad': 1, 'het-podium': 1 } },
    { id: 'martin-west', name: 'Señor West & Parkour West', cards: { 'martin-senor-west': 2, 'parkour-west': 2, 'coert-kasteluck': 2, [P]: 12,
      'senor-wests-sombrero': 2, 'racestuur': 2, 'boosterpackkie': 1, 'te-hard-gaan': 1, 'sleutelpuntje': 2, 'protector': 1, 'gym': 1, 'de-daken': 2 } }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
