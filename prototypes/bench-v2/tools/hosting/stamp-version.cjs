// The game's version, in the page and in version.json: an open game compares the two and offers a reload
// (js/app/new-version.js). Made from what is in the build, not from the clock: a push that changes nothing asks nobody.
// Also a build stamp on every script/style in index.html, which gets phones past copies they already hold.
// root: the folder that is uploaded; game: the game's folder in it.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

module.exports = function stampVersion(root, game) {
  const hash = crypto.createHash('sha1');
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else hash.update(path.relative(root, p).split(path.sep).join('/')).update(fs.readFileSync(p));
    }
  })(root);
  const version = hash.digest('hex').slice(0, 12), page = path.join(game, 'index.html');
  fs.writeFileSync(path.join(game, 'version.json'), JSON.stringify({ v: version }));
  const stamped = fs.readFileSync(page, 'utf8').replace(/((?:src|href)="(?!https?:|\/\/)[^"?#]+\.(?:js|css))"/g, '$1?v=' + Date.now().toString(36) + '"');
  fs.writeFileSync(page, stamped.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="build" content="' + version + '">'));
};
