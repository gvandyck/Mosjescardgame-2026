// Writes js/market/card-values.js: a strength score, a drop weight and a base price (p6 / p10) per card (Gandalf, 6 Dec 2026:
// "a base price for each card based on how strong it is … a very strong Mosje has a lower drop rate than an Energy").
//   node tools/make-card-values.cjs     (run again after changing data/deck.json, data/packs.json or the market config)
// To change one card by hand, don't edit the generated file: put it in js/market/config.js → priceOverride (that wins),
// or its weight in config.dropWeightOverride.
//
// The formula:
//   strength  Mosje: HP/10 + best damage per Energy/2 + top damage/10 + 8 for an ability + 4 per attack with extra text
//                    + 2 per retreat under 2. "20×" (3 dice) counts as 30, "50+" as 60.
//             Basic Energy 3. Special Energy: 4 + half the biggest number in its text (less if only some Mosjes are fans).
//             Piecie 8, Snelle 12, Place 14; +3 if it costs 0, −3 per cost above 1; + half the biggest number in its text
//             (halved again for a dice roll); + 4 per card it draws; +8 if it Knocks Out or cancels.
//   weight    How often a pack pulls the card. Gandalf, 7 Dec 2026: only strength decides it (stronger = rarer), one pool
//             for every card, no rarity labels. weight ∝ strength^−k, and k is solved so a booster holds MOSJES_PER_BOOSTER
//             Mosjes on average (0.5 = about 1 in 2 packs, as before). The average weight is 1000.
//   keep      A card already in js/market/card-values.js keeps its strength, price and comment (some were set by hand:
//             "prices stay as they are", 7 Dec); only its weight is worked out again. New cards get all of them.
//             `node tools/make-card-values.cjs --reprice` throws the old numbers away.
//   price     Unchanged by the 7 Dec pull rule ("prices stay as they are"): it still uses the price group of the card
//             (data/packs.json "rarity", never shown to a player) and the pull chance that group had before:
//             worth = strength × √(0.2 ÷ that chance); the group's p6/p10 (config.basePrice) × worth ÷ the group's
//             average worth (kept between ×0.4 and ×2.5). So each group's average stays at Gandalf's numbers.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const deck = JSON.parse(fs.readFileSync(path.join(root, 'data/deck.json'), 'utf8'));
const P = JSON.parse(fs.readFileSync(path.join(root, 'data/packs.json'), 'utf8'));
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/market/config.js'), 'utf8'), box);
const C = box.window.MosjesMarketConfig;

const dmg = (a) => {
  if (typeof a.damage === 'number') return a.damage;
  const n = parseInt(a.damage, 10) || 0;
  return /×/.test(String(a.damage)) ? n * 1.5 : /\+/.test(String(a.damage)) ? n + 10 : n;
};
const nums = (t) => (String(t || '').match(/\d+/g) || []).map(Number);
function strength(c) {
  if (c.kind === 'mosje') {
    const at = c.attacks || [];
    const eff = Math.max(0, ...at.map((a) => dmg(a) / Math.max(1, a.cost.length)));
    const top = Math.max(0, ...at.map(dmg));
    return c.hp / 10 + eff / 2 + top / 10 + (c.ability ? 8 : 0) + at.filter((a) => a.text).length * 4 + (2 - (c.retreat || 0)) * 2;
  }
  if (c.kind === 'energy') {
    if (c.energy === 'basic') return 3;
    const fans = /^Everyone/.test(c.fans || '') ? 1 : Math.min(1, (c.fans || '').split(',').length * 0.15 + 0.25);
    return 4 + Math.max(0, ...nums(c.text)) / 2 * fans;
  }
  const t = String(c.text || '');
  let n = Math.max(0, ...nums(t).filter((x) => x >= 10));
  if (/roll/i.test(t)) n /= 2;
  const draw = +((t.match(/draw (\d+)/i) || [])[1] || 0);
  const cost = c.cost || 0;
  return ({ piecie: 8, snelle: 12, place: 14 }[c.kind] || 8) + (cost === 0 ? 3 : -3 * Math.max(0, cost - 1)) + n / 2 + draw * 4 +
    (/Knocked Out\.|cancel it/i.test(t) ? 8 : 0);
}

const MOSJES_PER_BOOSTER = 0.5;
const PRICE_CARDS_PER_BOOSTER = { common: 3.5, uncommon: 1, rare: 0.5 };   // what each group got before 7 Dec: only for prices

/* What the file holds now: the numbers to keep, and the hand-written comment behind a line. */
const file = path.join(root, 'js/market/card-values.js');
const kept = {}, note = {};
if (!process.argv.includes('--reprice') && fs.existsSync(file)) {
  const old = fs.readFileSync(file, 'utf8'), was = { window: {} };
  vm.runInNewContext(old, was);
  Object.assign(kept, was.window.MosjesCardValues);
  old.split(/\r?\n/).forEach((line) => { const m = line.match(/^\s*"([^"]+)":.*\},?\s*(\/\/.*)$/); if (m) note[m[1]] = m[2]; });
}

const round1 = (x) => Math.round(x * 10) / 10;
const S = {}, tiers = {};
deck.cards.forEach((c) => { S[c.id] = kept[c.id] ? kept[c.id].strength : round1(strength(c)); (tiers[P.rarity[c.id]] = tiers[P.rarity[c.id]] || []).push(c.id); });

/* ---------- pull weights: one pool, strength only ---------- */
const booster = P.packs.find((p) => !p.free);
/* A card sits in a pack at most once, so its chance is not simply slots × share. Rosén's approximation (very close):
   chance = 1 − e^(−weight × t), with t chosen so that the chances add up to the number of slots. */
const chances = (w, n) => {
  let a = 0, b = 1;
  const sum = (t) => w.reduce((s, x) => s + 1 - Math.exp(-x * t), 0);
  while (sum(b) < n) b *= 2;
  for (let i = 0; i < 80; i++) { const t = (a + b) / 2; if (sum(t) < n) a = t; else b = t; }
  return w.map((x) => 1 - Math.exp(-x * a));
};
const mosjesPerPack = (k) => chances(deck.cards.map((c) => Math.pow(S[c.id], -k)), booster.slots.length)
  .reduce((s, p, i) => s + (deck.cards[i].kind === 'mosje' ? p : 0), 0);
let lo = 0, hi = 4;
for (let i = 0; i < 60; i++) { const k = (lo + hi) / 2; if (mosjesPerPack(k) > MOSJES_PER_BOOSTER) lo = k; else hi = k; }
const K = lo, raw = {}, wOver = C.dropWeightOverride || {};
deck.cards.forEach((c) => { raw[c.id] = Math.pow(S[c.id], -K); });
const mean = deck.cards.reduce((s, c) => s + raw[c.id], 0) / deck.cards.length;
const W = {};
deck.cards.forEach((c) => { W[c.id] = wOver[c.id] || Math.max(1, Math.round(1000 * raw[c.id] / mean)); });
const perPack = chances(deck.cards.map((c) => W[c.id]), booster.slots.length);
const chance = (id) => perPack[deck.cards.findIndex((c) => c.id === id)];   // copies per booster

/* ---------- prices: the same as before 7 Dec ---------- */
const priceChance = {};
Object.keys(tiers).forEach((t) => {
  const avg = tiers[t].reduce((s, id) => s + S[id], 0) / tiers[t].length;
  const w = {};
  tiers[t].forEach((id) => { w[id] = Math.round(100 * Math.sqrt(avg / S[id])); });
  const sum = tiers[t].reduce((s, id) => s + w[id], 0);
  tiers[t].forEach((id) => { priceChance[id] = PRICE_CARDS_PER_BOOSTER[t] * w[id] / sum; });
});
const worth = {};
deck.cards.forEach((c) => { worth[c.id] = S[c.id] * Math.sqrt(0.2 / Math.max(priceChance[c.id], 1e-6)); });
const out = {};
Object.keys(tiers).forEach((t) => {
  const avg = tiers[t].reduce((s, id) => s + worth[id], 0) / tiers[t].length;
  const base = C.basePrice[C.dropLevelOf[t] || 'common'];
  tiers[t].forEach((id) => {
    const k = Math.min(2.5, Math.max(0.4, worth[id] / avg));
    const old = kept[id];
    /* A new card's price stays between the kept prices of its group: never above a stronger card, never below a weaker one. */
    const fit = (key, n) => {
      const near = (ok) => tiers[t].filter((x) => kept[x] && ok(S[x])).map((x) => kept[x][key]);
      return Math.min(Math.max(n, ...near((s) => s <= S[id])), ...near((s) => s >= S[id]));
    };
    out[id] = { strength: S[id], weight: W[id], p6: old ? old.p6 : fit('p6', Math.max(5, Math.round(base.p6 * k / 5) * 5)), p10: old ? old.p10 : fit('p10', Math.max(50, Math.round(base.p10 * k / 10) * 10)) };
  });
});

/* Alt Arts (29 Dec 2026): as strong as their card, twice its price, ten times as rare. They only sit in Alt Art slots, so they
   take no part in the sums above and no other card's weight or price moves. The three Basic Energies have a fixed weight
   (30 Dec 2026): by their card's own weight they would be over a third of all Alt Arts pulled. */
const ALT_PRICE = 2, ALT_MOSJE_PRICE = 1.3, ALT_RARER = 10, ALT_BASIC = 100;   // a Mosje's Alt Art: 1.3 times, so The Protector stays the dearest card in every version
const alts = require('./with-alts.cjs')(deck).cards.filter((c) => c.altOf);
alts.forEach((a) => { const b = out[a.altOf], x = a.kind === 'mosje' ? ALT_MOSJE_PRICE : ALT_PRICE; out[a.id] = { strength: b.strength, weight: a.energy === 'basic' ? ALT_BASIC : Math.max(1, Math.round(b.weight / ALT_RARER)), p6: Math.round(b.p6 * x), p10: Math.round(b.p10 * x) }; });
const lines = deck.cards.concat(alts);

const pad = Math.max(...lines.map((c) => c.id.length)) + 3;
const js = '/* GENERATED by tools/make-card-values.cjs — don\'t edit by hand: run  node tools/make-card-values.cjs  again.\n' +
  '   Per card (Gandalf, 6 Dec 2026): strength (from the formula in that tool), weight (pack roll: inside its rarity a\n' +
  '   higher weight is pulled more often) and p6 / p10 (its market price at grade 6 and 10, Normal finish).\n' +
  '   A card in js/market/config.js → priceOverride keeps its own price; dropWeightOverride wins over the weight. */\n' +
  '(function (global) {\n  \'use strict\';\n  const V = global.MosjesCardValues = {\n' +
  lines.map((c, i) => '    ' + (JSON.stringify(c.id) + ':').padEnd(pad) + ' ' + JSON.stringify(out[c.id]).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ') +
    (i < lines.length - 1 ? ',' : '') + (note[c.id] ? '   ' + note[c.id] : '')).join('\n') +
  '\n  };\n' +
  '  /* Fill the market config (js/market/prices.js reads priceOverride); a hand-set entry there wins. */\n' +
  '  const C = global.MosjesMarketConfig;\n' +
  '  if (C) Object.keys(V).forEach((id) => { if (!C.priceOverride[id]) C.priceOverride[id] = { p6: V[id].p6, p10: V[id].p10 }; });\n' +
  '})(window);\n';
fs.writeFileSync(file, js);
console.log('js/market/card-values.js: ' + deck.cards.length + ' cards, k ' + K.toFixed(3) + ', Mosjes per booster ' + deck.cards.filter((c) => c.kind === 'mosje').reduce((s, c) => s + chance(c.id), 0).toFixed(3));
deck.cards.slice().sort((a, b) => out[a.id].p6 - out[b.id].p6).forEach((c) =>
  console.log(('  ' + c.kind).padEnd(12) + c.id.padEnd(pad) + 'str ' + String(S[c.id]).padEnd(6) + 'w ' + String(W[c.id]).padEnd(5) +
    'per pack ' + (chance(c.id) * 100).toFixed(1).padStart(5) + '%   p6 ' + String(out[c.id].p6).padEnd(5) + 'p10 ' + out[c.id].p10));
