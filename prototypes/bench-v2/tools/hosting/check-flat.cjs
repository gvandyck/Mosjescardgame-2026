// Is the flat copy for /MCG/ whole? → a list of problems in plain words (empty = fine). The build stops on any of them.
// Looks at: paths that still climb out of the folder, files a page / stylesheet / script / card list names that are not there.
// Names are compared letter for letter, also on Windows: the web server cares about capitals.
// A name that is only put together while the game runs can't be seen here.
'use strict';
const fs = require('fs'), path = require('path');
const filesIn = require('./files-in.cjs');

const plain = (text) => text.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?:^|\s)\/\/\s.*$/gm, (c) => c.replace(/[^\n]/g, ' '));   // comments out, lines kept
const EXT = '(?:png|jpe?g|webp|avif|gif|svg|ico|woff2?|mp3|ogg|wav|m4a|mp4|webm|js|css|json|webmanifest)';

module.exports = function checkFlat(dir) {
  const files = filesIn(dir), have = new Set(files), problems = [];
  for (const file of files) {
    if (!/\.(js|css|html|json|webmanifest)$/.test(file) || file.startsWith('assets/')) continue;
    const text = plain(fs.readFileSync(path.join(dir, file), 'utf8'));
    const at = (i) => file + ':' + text.slice(0, i).split('\n').length;
    /* from: the folder a path counts from. In a script that is the page, so the top. */
    const need = (ref, from, i) => {
      const clean = decodeURI(ref.replace(/[?#].*$/, ''));
      if (!clean || /^(?:[a-z]+:|\/\/)/i.test(ref)) return;
      const to = clean.startsWith('/') ? clean : path.posix.normalize(path.posix.join(from, clean));
      if (to.startsWith('/') || to.startsWith('..')) problems.push(at(i) + ' points outside /MCG/: ' + ref);
      else if (!have.has(to)) problems.push(at(i) + ' names a file that is not there: ' + ref);
    };
    if (file.endsWith('.css')) {
      const css = text.replace(/url\((['"])data:(?:(?!\1).)*\1\)/g, (c) => ' '.repeat(c.length));   // a drawing inside the stylesheet
      for (const m of css.matchAll(/url\(\s*(['"]?)(?!data:|#)([^'")]+)\1\s*\)/g)) need(m[2], path.posix.dirname(file), m.index);
      continue;
    }
    for (const m of text.matchAll(/(?:\.\.\/)+/g)) problems.push(at(m.index) + ' still has ' + m[0] + ' (write \'../../\' + path, or \'../../assets/…\': the build takes that off)');
    if (file.endsWith('.html')) for (const m of text.matchAll(/\s(?:src|href)="([^"#][^"]*)"/g)) need(m[1], '.', m.index);
    for (const m of text.matchAll(new RegExp('([\'"`])((?:assets|img|audio|data|js|css)/(?:(?!\\1)[^$\\\\\\n])+?\\.' + EXT + ')\\1', 'gi'))) {
      if (!/['"]\s*\+/.test(m[2])) need(m[2], '.', m.index);   // a name put together from parts
    }
  }
  return Array.from(new Set(problems));
};
