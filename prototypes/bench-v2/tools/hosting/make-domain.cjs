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

/* The small /MCG/ (Gandalf, 22 Dec 2026: no game copy there any more): only what hands over. version.json lets a tab still open
   on the old game see a new version and reload into the hand-over; sw.js keeps phone messages of old subscriptions working. */
function handOverOnly(game, out, d) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'js/move'), { recursive: true });
  for (const f of ['move-data.js', 'move.js']) fs.copyFileSync(path.join(SRC, f), path.join(out, 'js/move', f));
  for (const f of ['version.json', 'sw.js', 'robots.txt']) fs.copyFileSync(path.join(game, f), path.join(out, f));
  const to = attr(d.to.replace(/\/$/, '') + '/');
  fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Mosjes Card Game</title>\n' +
    '<script src="js/move/move-data.js"></script>\n<script src="js/move/move.js" data-from="' + attr(d.from) + '" data-to="' + attr(d.to) +
    '" data-base="/MCG/" data-wait="no"></script>\n<p>The game moved to <a href="' + to + '">mosjes.nl</a>.</p>\n');
  fs.writeFileSync(path.join(out, '.htaccess'), htaccess.handOver());
}

module.exports = { site, handOver, handOverOnly };
