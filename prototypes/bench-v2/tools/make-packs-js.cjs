// Regenerates js/packs-data.js from data/packs.json (works from file://, like make-deck-js.cjs).
// Checks: every card in deck.json has a price group ("rarity", never shown), every group id exists, slot finishes are sane.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const json = fs.readFileSync(path.join(root, 'data/packs.json'), 'utf8');
const data = JSON.parse(json), deck = JSON.parse(fs.readFileSync(path.join(root, 'data/deck.json'), 'utf8')), alts = require('./with-alts.cjs')(deck).cards.filter((c) => c.altOf);
const ids = new Set(data.rarities.map((r) => r.id));
for (const c of deck.cards) if (!ids.has(data.rarity[c.id])) throw new Error('No rarity for ' + c.id);
for (const id of Object.keys(data.rarity)) if (!deck.cards.some((c) => c.id === id)) throw new Error('Not in deck.json: ' + id);
for (const p of data.packs) for (const s of p.slots) {
  if (s.odds) throw new Error(p.id + ': a slot has no odds of its own any more (every card can sit in any slot, 7 Dec)');
  if (s.holo !== undefined && !(s.holo >= 0 && s.holo <= 100)) throw new Error(p.id + ': slot holo must be 0-100');
  if (s.confetti !== undefined && !(s.confetti >= 0 && s.confetti <= 100)) throw new Error(p.id + ': slot confetti must be 0-100');
  for (const k of ['woozy', 'grinna']) if (s[k] !== undefined && !(s.alt && s[k] >= 0 && s[k] <= 100)) throw new Error(p.id + ': slot ' + k + ' must be 0-100, on an Alt Art slot only');
  if ((s.holo || 0) + (s.confetti || 0) + (s.woozy || 0) + (s.grinna || 0) > 100) throw new Error(p.id + ': slot holo + confetti over 100');
}
for (const p of data.packs) if (p.box && !(p.box.count > 0 && p.box.price > 0 && ['holo', 'confetti', 'wavey'].includes(p.box.gift) && p.box.waveyPct >= 0 && p.box.waveyPct <= 100)) throw new Error(p.id + ': box needs a count, a price, a gift finish and a waveyPct of 0-100');
for (const p of data.packs) for (const k of ['shinyMosjePct', 'shinyMosjeTenPct']) if (p[k] !== undefined && !(p[k] >= 0 && p[k] <= 100)) throw new Error(p.id + ': ' + k + ' must be 0-100');
if (!(data.dubbelPct >= 0 && data.dubbelPct <= data.waveyPct)) throw new Error('dubbelPct must be 0 or more and no more than waveyPct (Dubbel zien is rarer than Wavey)');
if (!deck.cards.some((c) => c.substance && c.art && !c.foilOnly)) throw new Error('Dubbel zien needs at least one substance card with art');
/* Pack pools (9 Dec 2026, PACKS-SPLIT-9-dec-2026.md): a pack with a "cards" list holds only those; every card (but Basic
   Energy and foil-only cards) is in exactly one list, so a new card can't end up in no pack. */
const lists = data.packs.filter((p) => p.cards);
for (const p of lists) for (const id of p.cards) if (!deck.cards.some((c) => c.id === id)) throw new Error(p.id + ': not in deck.json: ' + id);
for (const c of deck.cards) {
  if (c.foilOnly || c.energy === 'basic') continue;
  const n = lists.filter((p) => p.cards.indexOf(c.id) >= 0).length;
  if (lists.length && n !== 1) throw new Error(c.id + ' is in ' + n + ' pack lists; it must be in exactly 1 (Gandalf picks the pack)');
}
/* An Alt Art has the price group of its card. A pack with Alt Art slots: they come last, and extraAltPct is the chance of one more. */
const rarity = {};
for (const c of alts) rarity[c.id] = data.rarity[c.altOf];
for (const p of data.packs) {
  const at = p.slots.map((s) => !!s.alt), first = at.indexOf(true);
  if (first >= 0 && (!alts.length || at.slice(first).includes(false))) throw new Error(p.id + ': Alt Art slots come last, and need Alt Arts in deck.json');
  if (p.extraAltPct !== undefined && !(p.extraAltPct >= 0 && p.extraAltPct <= 100 && first > 0 && p.slots[first].holo)) throw new Error(p.id + ': extraAltPct is 0-100, with a normal slot and a shiny Alt Art slot');
}
for (const p of data.packs) if (p.free && !data.packs.some((x) => x.id === p.gives && !x.free)) throw new Error(p.id + ': gives must be the id of a booster');
const booster = data.packs.find((p) => !p.free);
if (!data.booster || booster.slots.length !== data.booster.cards) throw new Error('booster.cards (' + (data.booster && data.booster.cards) + ') must match the ' + booster.slots.length + ' slots of ' + booster.id);
for (const k of Object.keys(data.booster.hintGlow || {})) if (k !== 'mosje' && k !== 'holo' && k !== 'confetti' && k !== 'wavey' && k !== 'dubbel' && k !== 'woozy' && k !== 'grinna' && k !== 'coderegen') throw new Error('hintGlow: unknown key ' + k);
fs.writeFileSync(path.join(root, 'js/packs-data.js'), '/* Generated from data/packs.json — edit that file, then run: node tools/make-packs-js.cjs */\nglobalThis.MOSJES_PACKS = ' + json.trim() + ';\n' +
  '/* Alt Arts: the price group of their card. */\nObject.assign(globalThis.MOSJES_PACKS.rarity, ' + JSON.stringify(rarity) + ');\n');
console.log('js/packs-data.js written');
