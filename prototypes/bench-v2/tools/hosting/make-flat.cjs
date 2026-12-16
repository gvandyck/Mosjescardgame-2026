// The copy for eightytwenty.nl/MCG/: the game at the top with assets/ beside it, so the address needs nothing behind /MCG/.
// Made from the normal build (before its version stamp): the '../../' the game writes in front of assets/ is taken off.
// Throws, with the file and line, when something is missing or a path still points out of the folder.
'use strict';
const fs = require('fs'), path = require('path');
const filesIn = require('./files-in.cjs'), checkFlat = require('./check-flat.cjs'), htaccess = require('./htaccess.cjs');

const lift = (text) => text.replace(/\.\.\/\.\.\/(?=(?:\.\.\/)*assets\/)/g, '')   // '../../assets/x', and '../../../assets/x' in css/
  .replace(/(['"`])\.\.\/\.\.\/\1/g, '$1$1');                                       // '../../' + path

module.exports = function makeFlat(dist, out) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(dist, 'prototypes/bench-v2'), out, { recursive: true });
  if (fs.existsSync(path.join(out, 'assets'))) throw new Error('prototypes/bench-v2/assets would land on top of the shared assets in /MCG/. Give it another name.');
  fs.cpSync(path.join(dist, 'assets'), path.join(out, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(dist, 'robots.txt'), path.join(out, 'robots.txt'));
  for (const f of filesIn(out)) {
    if (!/\.(js|css|html)$/.test(f) || f.startsWith('assets/')) continue;
    const file = path.join(out, f), text = fs.readFileSync(file, 'utf8'), flat = lift(text);
    if (flat !== text) fs.writeFileSync(file, flat);
  }
  const problems = checkFlat(out);
  if (problems.length) throw new Error('The /MCG/ copy of the game is not complete:\n  ' + problems.join('\n  '));
  fs.writeFileSync(path.join(out, '.htaccess'), htaccess.game());
};
