// The move to mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md), from the flat copy for /MCG/ (before its version stamp):
//   site(game, out, d):  the copy for mosjes.nl: the same game at the top, arrive.js first in the page, its own .htaccess.
//   handOver(game, d):   the /MCG/ copy gets move.js first in its page (only when domain.json says "move": true).
// The scripts go in js/move/, a folder the game itself does not use.
'use strict';
const fs = require('fs'), path = require('path');
const htaccess = require('./htaccess.cjs');
const SRC = path.join(__dirname, 'domain');
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function put(game, files, tag) {
  fs.mkdirSync(path.join(game, 'js/move'), { recursive: true });
  for (const f of files) fs.copyFileSync(path.join(SRC, f), path.join(game, 'js/move', f));
  const page = path.join(game, 'index.html'), text = fs.readFileSync(page, 'utf8');
  if (!text.includes('<meta charset="utf-8">')) throw new Error('index.html has no <meta charset="utf-8"> to put the move scripts after.');
  fs.writeFileSync(page, text.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script src="js/move/move-data.js"></script>' + tag));
}

function site(game, out) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(game, out, { recursive: true });
  put(out, ['move-data.js', 'arrive.js'], '<script src="js/move/arrive.js"></script>');
  fs.writeFileSync(path.join(out, '.htaccess'), htaccess.site());
}

function handOver(game, d) {
  put(game, ['move-data.js', 'move.js'], '<script src="js/move/move.js" data-from="' + attr(d.from) + '" data-to="' + attr(d.to) + '" data-base="/MCG/"></script>');
}

module.exports = { site, handOver };
