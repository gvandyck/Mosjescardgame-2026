// Bot-vs-bot soak run in Node: node tools/soak.cjs [games] [deckA] [deckB]
// Plays the games with the real engine + bot, counts crashes, wins per deck and how often each card was played.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const FILES = ['js/deck.js', 'js/engine/core.js', 'js/engine/effects-lib.js', 'js/engine/setup.js', 'js/engine/random-deck.js', 'js/engine/costs.js', 'js/engine/damage.js', 'js/engine/legal.js',
  'js/engine/actions.js', 'js/engine/react.js', 'js/engine/attack.js', 'js/engine/attack-2.js', 'js/engine/piecies.js', 'js/engine/piecies-2.js', 'js/engine/piecies-3.js', 'js/engine/piecies-4.js', 'js/engine/substance-ticks.js', 'js/engine/sets.js', 'js/engine/sets-snelle.js', 'js/engine/sets-attacks.js', 'js/engine/sets-piecies.js', 'js/engine/sets-abilities.js', 'js/engine/mosje-abilities.js', 'js/engine/bank-abilities.js', 'js/engine/effects.js',
  'js/bot-value.js', 'js/bot-boosts.js', 'js/bot-bank.js', 'js/bot-tools.js', 'js/bot.js', 'js/bot-answers.js', 'js/bot-piecies.js'];
const ctx = vm.createContext({ console, Date, Math, JSON });
ctx.globalThis = ctx;
FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
const E = ctx.MosjesEngine, B = ctx.MosjesBot;
E.setDeck(ctx.MOSJES_DECK);

let games = +(process.argv[2] || 200), A = process.argv[3] || 'sterke-jongens', Bd = process.argv[4] || 'gamekamer';
/* 'random': two random 30-card decks per game from all 71 cards (8 Mosjes, 12 Basic Energy, 10 other), so booster cards get played too. */
const RANDOM = A === 'random';
function randomDeck(id, seed) {
  let r = seed;
  const rnd = () => { r = (r * 1103515245 + 12345) % 2147483648; return r / 2147483648; };
  const pick = (list, n) => { const out = {}; for (let i = 0; i < n; i++) { const c = list[Math.floor(rnd() * list.length)]; out[c.id] = (out[c.id] || 0) + 1; } return out; };
  const cards = ctx.MOSJES_DECK.cards;
  const mos = cards.filter((c) => c.kind === 'mosje'), basic = cards.filter((c) => c.energy === 'basic');
  const rest = cards.filter((c) => c.kind !== 'mosje' && c.energy !== 'basic');
  const list = Object.assign(pick(mos, 8), pick(basic, 12));
  Object.entries(pick(rest, 10)).forEach(([k, n]) => { list[k] = (list[k] || 0) + n; });
  const deck = ctx.MOSJES_DECK.decks.find((d) => d.id === id) || (ctx.MOSJES_DECK.decks.push({ id, cards: {} }), ctx.MOSJES_DECK.decks.slice(-1)[0]);
  deck.cards = list;
}
if (RANDOM) { A = 'rand-a'; Bd = 'rand-b'; }
const wins = { [A]: 0, [Bd]: 0, draw: 0 }, plays = {}, crashes = [];
let turns = 0;
for (let g = 0; g < games; g++) {
  const decks = g % 2 ? [Bd, A] : [A, Bd];
  if (RANDOM) { randomDeck(A, g * 7 + 1); randomDeck(Bd, g * 13 + 5); }
  let s = E.newGame({ seed: 'soak' + g, decks, turnLimit: 40 });
  try {
    for (let i = 0; i < 6000 && s.phase !== 'over'; i++) {
      const a = B.next(s, E.actor(s));
      if (a.type === 'play') { const id = E.handCard(s.players[E.actor(s)], a.uid).id; plays[id] = (plays[id] || 0) + 1; }
      if (a.type === 'respond' && a.use) plays[a.use] = (plays[a.use] || 0) + 1;
      const k = a.type === 'attack' ? 'atk:' + E.def(s.players[s.current].active).attacks[a.index].name
        : a.type === 'ability' ? 'ability:' + (a.uid ? E.findMos(s, a.uid).mos.id : 'youri') : a.type === 'reroll' && a.die !== null ? 'dj-reroll'
        : a.type === 'double' ? (a.roll ? 'double-roll' : 'double-stop')
        : a.type === 'place' ? 'place:' + E.handCard(s.players[E.actor(s)], a.uid).id : a.type === 'attach' ? 'attach:' + E.handCard(s.players[E.actor(s)], a.uid).id : null;
      if (k && (k.indexOf('attach:energy-') < 0)) plays[k] = (plays[k] || 0) + 1;
      s = E.apply(s, a);
    }
    if (s.phase !== 'over') throw new Error('did not finish');
    if (s.winner === null) wins.draw++; else wins[decks[s.winner]]++;
    turns += s.turn;
  } catch (e) { crashes.push('soak' + g + ': ' + e.message + ' @ turn ' + s.turn + ' flow ' + JSON.stringify(s.flow && { k: s.flow.kind, st: s.flow.stage })); }
}
console.log(JSON.stringify({ games, wins, avgTurns: +(turns / Math.max(1, games - crashes.length)).toFixed(1), crashes: crashes.length }, null, 0));
crashes.slice(0, 8).forEach((c) => console.log('  ' + c));
console.log('played: ' + Object.keys(plays).sort().map((k) => k + ' ' + plays[k]).join(', '));
