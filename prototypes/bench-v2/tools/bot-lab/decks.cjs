/* Bot lab: the decks the bots fight with. The two starters, six decks by play style, and random decks (seeded, both sides differ). */
const P = 'energy-physical', D = 'energy-digital', C = 'energy-creative';
const list = (id, cards) => ({ id, cards });
const STYLES = [
  list('big-hit', { 'gandoe-destroyer': 2, 'michelle-iron-tuk': 2, 'alyssa-bulldozer': 2, [P]: 12, 'boxing-gloves': 2, 'koksmes': 1, 'super-saiyan-mos': 2, 'te-hard-gaan': 2, 'sleutelpuntje': 1, 'gym': 2, 'de-box': 1, 'aansteker': 1 }),
  list('tank', { 'michelle-iron-tuk': 2, 'alyssa-bulldozer': 2, 'jeffrey-strongman': 2, [P]: 10, 'kannetje-melk': 2, 'ronald-kip': 1, 'bowie-stormey': 2, 'katten-vogels': 2, 'dumbbells': 1, 'protein-shake': 2, 'laat-me-chillen': 1, 'bank-chilling': 1, 'gym': 1, 'nog-niet-klaar': 1 }),
  list('dice', { 'dj-8020': 2, 'chris-beatmaker': 2, 'gandoe-cloude-wizard': 1, 'jeffrey-silent-gambler': 1, 'tuk-healing-spirit': 1, [C]: 11, [D]: 2, 'kan-het': 1, 'a-mili': 2, 'dubbele-dosis': 2, 'grammetje-pieter': 1, 'het-podium': 2, 'je-weet-niet': 1, 'super-saiyan-mos': 1 }),
  list('sniper', { 'fps-coert': 2, 'fps-west': 2, 'coert-tech-savant': 2, [D]: 12, 'kleine-taks': 2, 'harde-didde': 2, 'dikke-taks': 1, 'texas-pizza': 1, 'mouse': 1, 'yoke-pedals': 2, 'woonkamer': 2, 'blaze-grenade': 1 }),
  list('chain', { 'aad-master-key': 2, 'ming-natural': 2, 'jisca-maestro': 2, [C]: 11, 'turblow': 2, 'zwoele-ming-power': 2, 'koksmes': 1, 'malibu-cola': 1, 'mings-daggoe': 1, 'pot-of-weed': 1, 'terras-aad': 1, 'het-podium': 2, 'perron': 1, 'tempiecie': 1 }),
  list('control', { 'martin-senor-west': 2, 'jeffrey-silent-gambler': 2, 'ronald-dr-phill-osoof': 2, [P]: 5, [C]: 7, 'warm-kannetje-melk': 1, 'stookerino': 2, 'jantje-jantje': 1, 'bong-hit-demolition': 1, 'slecht-gezet': 1, 'jensen': 2, 'protector': 1, 'je-weet-niet': 1, 'bodyguard': 1, 'perron': 1 })
];
/* A second Dice deck (the Physical dice Mosjes, DJ 80/20 on de Bank for his reroll): only in styles.cjs, so compare.cjs keeps its fights. */
const MORE = [
  list('dice-physical', { 'azn-cless-wild-card': 2, 'chris-widestance': 2, 'dj-8020': 1, 'gandoe-destroyer': 1, [P]: 12, 'dubbele-dosis': 2, 'a-mili': 2, 'kan-het': 1, 'grammetje-pieter': 1, 'larry-zegeltje': 1, 'boxing-gloves': 1, 'super-saiyan-mos': 1, 'gym': 2, 'je-weet-niet': 1 })
];
const starters = (E) => ['sterke-jongens', 'gamekamer'].map((id) => list(id, E.deckList(id).cards));
/* Every deck, each a legal 30 cards (max 2 of a card, or the limit printed on it; Basic Energy free). */
exports.all = function (E) {
  const all = starters(E).concat(STYLES, MORE);
  all.forEach((d) => {
    const n = Object.values(d.cards).reduce((a, b) => a + b, 0);
    if (n !== 30) throw new Error(d.id + ' has ' + n + ' cards');
    Object.keys(d.cards).forEach((id) => { const c = E.def(id); if (!c || (c.energy !== 'basic' && d.cards[id] > (c.limit || 2))) throw new Error(d.id + ': ' + id); });
  });
  return all;
};
/* Every pairing we test: [name, deck of seat 0, deck of seat 1]. */
exports.pairs = function (E) {
  const all = starters(E).concat(STYLES), out = [];
  all.forEach((a, i) => all.forEach((b, j) => { if (j >= i) out.push([a.id + ' – ' + b.id, a, b]); }));
  return out;
};
