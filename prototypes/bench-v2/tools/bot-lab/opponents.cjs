/* Bot lab: how strong each Auto battle bot deck is (js/app/bot-decks.js), against the other bot decks and against the two starter decks.
   node prototypes/bench-v2/tools/bot-lab/opponents.cjs [seeds per pairing] ; every seed is played in both seats. */
const path = require('path'), { fork } = require('child_process'), os = require('os');
const SEEDS = +(process.argv[2] || 40);
require('../../js/app/bot-decks.js');
const bots = globalThis.MosjesBotDecks, ids = bots.map((d) => d.id).concat('sterke-jongens', 'gamekamer');
const jobs = [];
bots.forEach((a, i) => ids.forEach((b, j) => { if (j > i) jobs.push([a.id, b]); }));

if (process.send) {
  const { E, now } = require('./load.cjs')('HEAD'), play = require('./play.cjs');
  const list = (id) => bots.find((d) => d.id === id) || { id, cards: E.deckList(id).cards };
  process.on('message', (job) => {
    if (!job) process.exit();
    const [a, b] = job;
    let w = 0;
    for (let i = 0; i < SEEDS; i++) [0, 1].forEach((seat) => {
      const s = play(E, [now, now], a + b + i, seat ? [list(b), list(a)] : [list(a), list(b)]);
      w += s.winner === null ? 0.5 : s.winner === seat ? 1 : 0;
    });
    process.send([a, b, w / SEEDS / 2]);
  });
  process.send(null);
} else {
  const r = {};
  let open = 0;
  const done = () => ids.forEach((a) => {
    const av = (l) => Math.round(100 * l.reduce((s, b) => s + r[a + b], 0) / l.length) + '%';
    const other = bots.map((d) => d.id).filter((b) => b !== a);
    console.log(a.padEnd(18), 'bot decks', av(other).padStart(4), ' starters', bots.some((d) => d.id === a) ? av(['sterke-jongens', 'gamekamer']) : '');
  });
  for (let i = 0; i < Math.max(1, os.cpus().length); i++) {
    const c = fork(path.resolve(__filename), [String(SEEDS)]);
    open++;
    c.on('message', (m) => { if (m) { r[m[0] + m[1]] = m[2]; r[m[1] + m[0]] = 1 - m[2]; } c.send(jobs.shift() || null); });
    c.on('exit', () => { if (!--open) done(); });
  }
}
