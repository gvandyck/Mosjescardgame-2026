// The owner's Changelist (Gandalf, 26 Dec 2026: "to each new change ... time stamp + what changed in a scroll list", in
// "plain english and using game card names"): made from the commits at every build, so no release can be forgotten.
// The text of a commit: texts.json (id → text, "" = hidden), else its "Changelist: ..." line ("none" = hidden), else the
// tidied title of a feat/fix/card/revert commit, which the build warns about. How to write a line: prototypes/bench-v2/README.md.
//   make(root) → [{ at, text }], newest first. entries(commits, texts) and parse(log) are pure, for the test.
'use strict';
const { execFileSync } = require('child_process');
const FROM = Date.parse('2026-12-23T23:00:00Z');   // 24 Dec 2026, Dutch time: where the written texts start
const GAME = /^(?:feat|fix|card|revert)\(bench(?:-v2)?\)!?:\s*/;

function parse(log) {
  return log.split('\x1e').map((r) => r.trim()).filter(Boolean).map((r) => {
    const [id, at, parents, subject, body] = r.split('\x1f');
    return { id, at, merge: parents.includes(' '), subject, body: (body || '').trim() };
  });
}

function tidy(subject) {
  const t = subject.replace(GAME, '').replace(/\s*\((?:Gandalf|NOT )[^)]*\)/g, '').trim();
  return t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');
}

function entries(commits, texts) {
  const list = [], untold = [];
  for (const c of commits) {
    const written = texts[c.id.slice(0, 8)], line = (/^Changelist:[ \t]*(.+)$/im.exec(c.body) || [])[1];
    let text = '';
    if (written !== undefined) text = written;
    else if (line) text = /^none\.?$/i.test(line.trim()) ? '' : line.trim();
    else if (!c.merge && GAME.test(c.subject)) { text = tidy(c.subject); untold.push(c.id.slice(0, 8) + ' ' + c.subject); }
    if (text) list.push({ at: new Date(c.at).toISOString(), text });
  }
  return { list: list.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)), untold };
}

module.exports = function make(root) {
  const log = execFileSync('git', ['log', '--format=%H%x1f%cI%x1f%P%x1f%s%x1f%b%x1e'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const { list, untold } = entries(parse(log).filter((c) => Date.parse(c.at) >= FROM), require('./texts.json'));
  untold.forEach((u) => console.warn('::warning::No "Changelist:" line in ' + u));
  console.log('Changelist: ' + list.length + ' changes');
  return list;
};
Object.assign(module.exports, { parse, entries });
