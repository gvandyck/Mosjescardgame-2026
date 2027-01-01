/* Bot lab: the bot that thinks ahead (B.think) against the quick bot (B.next).
   node think.cjs [seeds per pairing] [decks: lab | bots | combo | ids] [overrides of B.THINK as JSON] ; each seed is played in both seats, and again with the quick bot as pilot: what counts is the difference. */
const { fork } = require('child_process'), os = require('os');
const SEEDS = +(process.argv[2] || 4), SET = process.argv[3] || 'lab', OVER = JSON.parse(process.argv[4] || '{}');
const { E, now } = require('./load.cjs')('HEAD');
require('../../js/app/bot-decks.js');
/* Seven decks around one combo each (24 Dec 2026). */
const P = 'energy-physical', D = 'energy-digital', C = 'energy-creative', COMBO = {
  'jisca-storm': { 'jisca-maestro': 2, 'chris-beatmaker': 2, 'cless-teacher': 2, [C]: 12, 'te-hard-gaan': 2, 'sleutelpuntje': 2, 'a-mili': 2, 'stookerino': 2, 'tempiecie': 1, 'katten-vogels': 1, 'het-podium': 2 },
  'tool-tower': { 'jeffrey-strongman': 2, 'ronald-master-chef': 2, 'gandoe-destroyer': 1, 'michelle-iron-tuk': 1, [P]: 13, 'jeffreys-plates': 2, 'boxing-gloves': 2, 'koksmes': 2, 'dumbbells': 1, 'magicprompt': 2, 'gym': 2 },
  'ronald-cook': { 'ronald-master-chef': 2, 'alyssa-bulldozer': 2, 'michelle-iron-tuk': 1, 'gandoe-destroyer': 1, [P]: 9, 'ronald-kip': 1, 'kannetje-melk': 2, 'fles-fireman': 2, 'koksmes': 2, 'chefs-special': 2, 'protein-shake': 1, 'te-hard-gaan': 1, 'ronnies-kitchen': 1, 'obby-keuken': 1, 'gym': 2 },
  'youri-pivot': { 'youri-speedrunner': 2, 'coert-tech-savant': 2, 'cless-grinder': 1, 'jeffrey-maple': 1, [D]: 12, 'youris-beta': 2, 'youris-woonkamer': 2, 'arcade': 1, 'blikje-monsteros': 2, 'yoke-pedals': 2, 'mouse': 1, 'keyboard': 1, 'texas-pizza': 1 },
  'alyssa-hurt': { 'alyssa-bulldozer': 2, 'alyssa-fissa-fissa': 2, 'gandoe-destroyer': 1, 'michelle-iron-tuk': 1, [P]: 12, 'rugbybal': 2, 'malibu-cola': 2, 'rugby-training': 2, 'katten-vogels': 2, 'te-hard-gaan': 2, 'gym': 2 },
  'energy-loop': { 'cless-grinder': 2, 'coert-tech-savant': 2, 'flightsim-coert': 1, 'jeffrey-maple': 1, [D]: 12, 'tezloezoe': 2, 'kleine-taks': 2, 'dikke-taks': 2, 'super-saiyan-mos': 1, 'harde-didde': 1, 'yoke-pedals': 2, 'woonkamer': 2 },
  'fortress': { 'coert-tech-savant': 2, 'flightsim-coert': 1, 'fps-coert': 1, 'binti-sharp-tongue': 1, 'cless-grinder': 1, [D]: 12, 'coerts-bong': 1, 'tony': 2, 'de-cockpit': 2, 'toploader': 1, 'texas-pizza': 2, 'hawaiishirt': 1, 'yoke-pedals': 2, 'tezloezoe': 1 } };
const all = { combo: Object.keys(COMBO).map((id) => ({ id, cards: COMBO[id] })), lab: require('./decks.cjs').all(E), bots: globalThis.MosjesBotDecks };
const decks = all[SET] || all.lab.concat(all.bots, all.combo).filter((d) => SET.split(',').indexOf(d.id) >= 0);
const jobs = [];
for (let i = 0; i < SEEDS; i++) decks.forEach((a) => decks.forEach((b) => jobs.push([a.id, b.id, i])));
if (process.send) {
  Object.assign(now.THINK, OVER);
  const errs = {}; now.onThinkError = (e) => { errs[e.message] = (errs[e.message] || 0) + 1; };
  const get = (id) => decks.find((d) => d.id === id);
  let ms = 0, n = 0, worst = 0, changed = 0;
  const smart = { next: (s, p) => { const t = process.hrtime.bigint(), a = now.think(s, p), d = Number(process.hrtime.bigint() - t) / 1e6; ms += d; n++; worst = Math.max(worst, d); return a; } };
  const play = require('./play.cjs');
  process.on('message', (job) => {
    if (!job) { process.send({ stats: { ms, n, worst, errs } }); process.disconnect(); return; }
    const r = [0, 1].map((seat) => { const pair = [get(job[0]), get(job[1])];   // the smart bot plays deck job[0]
      return [smart, now].map((pilot) => { const s = play(E, seat ? [now, pilot] : [pilot, now], 'think' + job.join('|'), seat ? pair.slice().reverse() : pair); return s.winner === null ? 0.5 : s.winner === seat ? 1 : 0; }); });
    process.send({ job, r });
  });
  process.send({});
} else {
  const by = {}, scores = [], st = { ms: 0, n: 0, worst: 0, errs: {} }, t0 = Date.now();
  let open = os.cpus().length;
  for (let i = open; i--;) {
    const c = fork(__filename, process.argv.slice(2));
    c.on('message', (m) => {
      if (m.stats) { st.ms += m.stats.ms; st.n += m.stats.n; st.worst = Math.max(st.worst, m.stats.worst); Object.entries(m.stats.errs).forEach(([k, v]) => { st.errs[k] = (st.errs[k] || 0) + v; }); return; }
      if (m.job) { const v = 0.5 + (m.r[0][0] + m.r[1][0] - m.r[0][1] - m.r[1][1]) / 2; (by[m.job[0]] = by[m.job[0]] || []).push(v); scores.push(v); }
      c.send(jobs.shift() || null);
    });
    c.on('exit', () => { if (--open) return;
      const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, m = mean(scores), sd = Math.sqrt(mean(scores.map((x) => (x - m) ** 2)));
      console.log('Thinking bot against quick bot: ' + (100 * m).toFixed(1) + '% ± ' + (196 * sd / Math.sqrt(scores.length)).toFixed(1) + ' of ' + scores.length * 2 + ' fights; ' + (st.ms / st.n).toFixed(0) + ' ms a decision (worst ' + st.worst.toFixed(0) + '), ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s', JSON.stringify(OVER), JSON.stringify(st.errs));
      console.log('  ' + Object.keys(by).map((k) => k + ' ' + (100 * mean(by[k]) - 50).toFixed(0)).join(', '));
    });
  }
}
