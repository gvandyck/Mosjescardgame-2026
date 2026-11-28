// Regenerates js/deck.js from data/deck.json (the page loads deck.js so it also works from file://).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const json = fs.readFileSync(path.join(root, 'data/deck.json'), 'utf8');
JSON.parse(json);
fs.writeFileSync(path.join(root, 'js/deck.js'), '/* Generated from data/deck.json — edit that file, then run: node tools/make-deck-js.cjs */\nglobalThis.MOSJES_DECK = ' + json.trim() + ';\n');
console.log('js/deck.js written');
