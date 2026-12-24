/* Bot lab: the new bot against the old one.  node prototypes/bench-v2/tools/bot-lab/compare.cjs [git ref] [seeds per pairing] [random games]
   Fair by design: every deck pairing and seed is played twice, with the bots in swapped seats, so luck and decks cancel out.
   Prints the new bot's win rate (with its 95% margin), how fights end, and how often each bot makes the odd moves of odd.cjs. */
const load = require('./load.cjs'), odd = require('./odd.cjs'), decks = require('./decks.cjs');
const ref = process.argv[2] || 'origin/bench-live', SEEDS = +(process.argv[3] || 20), RANDOM = +(process.argv[4] || 1000);
const { E, now, old } = load(ref);

function fight(seed, pair, bots, tally) {
  let s = E.newGame({ seed, names: ['A', 'B'], decks: pair, turnLimit: 40, tieBreak: 'ko' }), errors = 0;
  for (let i = 0; i < 5000 && s.phase !== 'over'; i++) {
    const p = E.actor(s), t = tally[p];
    const a = bots[p].next(s, p) || { type: 'endTurn' };
    odd(E, s, p, a).forEach((k) => { t.odd[k] = (t.odd[k] || 0) + 1; });
    if (a.type === 'attack' || a.type === 'endTurn') t.turns++;
    s.log = [];
    try { s = E.apply(s, a); } catch (e) { errors++; t.errors[a.type + ': ' + e.message] = (t.errors[a.type + ': ' + e.message] || 0) + 1; s = E.apply(s, { type: 'endTurn' }); }
  }
  return s;
}
const side = () => ({ odd: {}, turns: 0, errors: {}, wins: 0, empty: 0 });
const T = { now: side(), old: side() }, rows = [];
let draws = 0;
function both(name, seed, a, b) {   // one seed, both seatings
  let w = 0, n = 0;
  [['now', 'old'], ['old', 'now']].forEach((who) => {
    const s = fight(seed, [a, b], who.map((k) => (k === 'now' ? now : old)), who.map((k) => T[k]));
    n++;
    if (s.winner === null) { draws++; w += 0.5; return; }
    T[who[s.winner]].wins++;
    if (/no Mosje left/.test(s.reason)) T[who[1 - s.winner]].empty++;
    if (who[s.winner] === 'now') w++;
  });
  return [w, n];
}
const scores = [];
const add = (name, r) => { scores.push(r[0] / r[1]); const row = rows.find((x) => x[0] === name) || (rows.push([name, 0, 0]), rows[rows.length - 1]); row[1] += r[0]; row[2] += r[1]; };
decks.pairs(E).forEach(([name, a, b]) => { for (let i = 0; i < SEEDS; i++) add(name, both(name, name + i, a, b)); });
for (let i = 0; i < RANDOM / 2; i++) add('random decks', both('random', 'random' + i, 'random', 'random'));

const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
const sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / (scores.length - 1));
const pct = (x) => (100 * x).toFixed(1) + '%';
console.log('New bot against ' + ref + ': ' + pct(mean) + ' ± ' + (196 * sd / Math.sqrt(scores.length)).toFixed(1) + ' of ' + scores.length * 2 + ' fights (' + draws + ' draws)');
rows.forEach(([n, w, t]) => console.log('  ' + n.padEnd(34) + pct(w / t)));
console.log('Lost with no Mosje left: new ' + T.now.empty + ', old ' + T.old.empty);
console.log('Odd moves per 100 turns (new / old):');
[...new Set(Object.keys(T.old.odd).concat(Object.keys(T.now.odd)))].map((k) => [k, 100 * (T.now.odd[k] || 0) / T.now.turns, 100 * (T.old.odd[k] || 0) / T.old.turns])
  .sort((a, b) => b[2] - a[2]).forEach(([k, a, b]) => console.log('  ' + a.toFixed(1).padStart(5) + ' / ' + b.toFixed(1).padStart(5) + '  ' + k));
console.log('Illegal moves: new ' + JSON.stringify(T.now.errors) + ', old ' + JSON.stringify(T.old.errors));
