// Regenerates js/deck.js from data/deck.json (the page loads deck.js so it also works from file://).
const fs = require('fs'), path = require('path');
const withAlts = require('./with-alts.cjs');
const root = path.join(__dirname, '..');
const json = fs.readFileSync(path.join(root, 'data/deck.json'), 'utf8');
const deck = withAlts(JSON.parse(json));
/* One line per card, as in deck.json. */
const list = (l) => '[\n    ' + l.map((x) => JSON.stringify(x)).join(',\n    ') + '\n  ]';
const layout = (d) => '{\n  ' + Object.keys(d).map((k) => JSON.stringify(k) + ': ' + (Array.isArray(d[k]) ? list(d[k]) : JSON.stringify(d[k], null, 2).replace(/\n/g, '\n  '))).join(',\n  ') + '\n}';
fs.writeFileSync(path.join(root, 'js/deck.js'), '/* Generated from data/deck.json — edit that file, then run: node tools/make-deck-js.cjs */\nglobalThis.MOSJES_DECK = ' + layout(deck) + ';\n');
console.log('js/deck.js written');
