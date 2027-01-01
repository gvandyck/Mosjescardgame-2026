/* The combo guide to read, from the list the bot plays by (js/bot-combos.js): node prototypes/bench-v2/tools/bot-lab/guide.cjs
   writes docs/proto-bench-v2/COMBO-GUIDE.md. Run it after every change to that list. */
const fs = require('fs'), path = require('path');
const { E, now } = require('./load.cjs')('HEAD');
const name = (id) => { const d = E.def(id); return d.epithet ? d.name + ' (' + d.epithet + ')' : d.name; };
const rows = now.COMBOS.map((c) => '| ' + c.name + ' | ' + c.cards.map(name).join(', ') + ' | ' + c.how + ' |');
const text = ['# Combo guide', '', 'Made from `prototypes/bench-v2/js/bot-combos.js` by `tools/bot-lab/guide.cjs`; change that list, not this page.',
  'The bot knows these ' + rows.length + ' combos. Each turn it plays the ones it can start out in its head and picks one when it wins most.', '',
  '| Combo | Cards | How to play it |', '| --- | --- | --- |', ...rows, ''].join('\n');
const out = path.resolve(__dirname, '../../../../docs/proto-bench-v2/COMBO-GUIDE.md');
fs.writeFileSync(out, text);
console.log(text);
