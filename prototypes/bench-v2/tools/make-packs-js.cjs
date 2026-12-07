// Regenerates js/packs-data.js from data/packs.json (works from file://, like make-deck-js.cjs).
// Checks: every card in deck.json has a rarity, every rarity id exists, every slot's odds add up to 100.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const json = fs.readFileSync(path.join(root, 'data/packs.json'), 'utf8');
const data = JSON.parse(json), deck = JSON.parse(fs.readFileSync(path.join(root, 'data/deck.json'), 'utf8'));
const ids = new Set(data.rarities.map((r) => r.id));
for (const c of deck.cards) if (!ids.has(data.rarity[c.id])) throw new Error('No rarity for ' + c.id);
for (const id of Object.keys(data.rarity)) if (!deck.cards.some((c) => c.id === id)) throw new Error('Not in deck.json: ' + id);
for (const p of data.packs) for (const s of p.slots) {
  const sum = Object.keys(s.odds).reduce((n, k) => { if (!ids.has(k)) throw new Error('Unknown rarity ' + k); return n + s.odds[k]; }, 0);
  if (sum !== 100) throw new Error(p.id + ': slot odds add up to ' + sum);
  if (s.holo !== undefined && !(s.holo >= 0 && s.holo <= 100)) throw new Error(p.id + ': slot holo must be 0-100');
  if (s.confetti !== undefined && !(s.confetti >= 0 && s.confetti <= 100)) throw new Error(p.id + ': slot confetti must be 0-100');
  if ((s.holo || 0) + (s.confetti || 0) > 100) throw new Error(p.id + ': slot holo + confetti over 100');
}
const booster = data.packs.find((p) => !p.free);
if (!data.booster || booster.slots.length !== data.booster.cards) throw new Error('booster.cards (' + (data.booster && data.booster.cards) + ') must match the ' + booster.slots.length + ' slots of ' + booster.id);
for (const k of Object.keys(data.booster.hintGlow || {})) if (!ids.has(k) && k !== 'holo' && k !== 'confetti' && k !== 'vissa') throw new Error('hintGlow: unknown rarity ' + k);
fs.writeFileSync(path.join(root, 'js/packs-data.js'), '/* Generated from data/packs.json — edit that file, then run: node tools/make-packs-js.cjs */\nglobalThis.MOSJES_PACKS = ' + json.trim() + ';\n');
console.log('js/packs-data.js written');
