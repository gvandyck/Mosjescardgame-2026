/* Bot lab: load the engine with two bots side by side: the one in this folder and the one of an older commit (git ref). */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const BENCH = path.resolve(__dirname, '../..'), REL = 'prototypes/bench-v2/';
const scripts = (html) => [...html.matchAll(/<script src="(js\/(?:deck|bot[^"\/]*|engine\/[^"]+)\.js)"/g)].map((m) => m[1]);
const show = (ref, file) => execFileSync('git', ['show', ref + ':' + REL + file], { cwd: BENCH, encoding: 'utf8', maxBuffer: 1 << 26 });

module.exports = function load(ref) {
  const ctx = vm.createContext({ console, Date, Math, JSON });
  ctx.globalThis = ctx;
  const all = scripts(fs.readFileSync(path.join(BENCH, 'index.html'), 'utf8')), bots = all.filter((f) => /^js\/bot/.test(f));
  all.filter((f) => bots.indexOf(f) < 0).concat(bots).forEach((f) => vm.runInContext(fs.readFileSync(path.join(BENCH, f), 'utf8'), ctx, { filename: f }));
  const now = ctx.MosjesBot;
  ctx.MosjesBot = {};
  scripts(show(ref, 'index.html')).filter((f) => /^js\/bot/.test(f)).forEach((f) => vm.runInContext(show(ref, f), ctx, { filename: ref + ':' + f }));
  ctx.MosjesEngine.setDeck(ctx.MOSJES_DECK);
  return { E: ctx.MosjesEngine, now, old: ctx.MosjesBot };
};
