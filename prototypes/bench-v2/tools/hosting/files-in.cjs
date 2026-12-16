// Every file in a folder, as paths from that folder with forward slashes, sorted.
'use strict';
const fs = require('fs'), path = require('path');

module.exports = function filesIn(dir, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const p = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...filesIn(dir, p)); else out.push(p);
  }
  return out.sort();
};
