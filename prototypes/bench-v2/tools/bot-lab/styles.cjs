/* Bot lab: how each deck does against the others, and what each card in it is worth.
   node prototypes/bench-v2/tools/bot-lab/styles.cjs [seeds per pairing] [old git ref] [results.json] [energy|blank|both] [only this deck's cards]
   Every deck fights every other deck from both seats, the same bot on both sides: once with the bot in this folder, once with
   the bot of the old git ref. Then, for the bot of now, one copy of each card is swapped (swap.cjs) and the same fights are
   replayed with the same seeds. Swapped for a blank card: the win rate lost is what the card adds. Swapped for a Basic Energy:
   what it is worth over one more Energy. */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os'), fs = require('fs');
const SEEDS = +(process.argv[2] || 150), REF = process.argv[3] || 'origin/bench-live', OUT = process.argv[4];
const INTO = ['energy', 'blank'].filter((x) => x === (process.argv[5] || x) || process.argv[5] === 'both');

if (!isMainThread) {
  const { E, now, old } = require('./load.cjs')(workerData.ref), play = require('./play.cjs'), swap = require('./swap.cjs');
  const decks = require('./decks.cjs').all(E);
  workerData.jobs.forEach((job) => {
    const base = decks[job.deck], mine = job.card ? swap(E, base, job.card, job.into) : base, bot = job.bot === 'old' ? old : now;
    const score = [], end = { empty: 0, turns: 0 };
    decks.forEach((opp, j) => {
      if (j === job.deck) return;
      for (let i = 0; i < workerData.seeds; i++) for (const seat of [0, 1]) {
        const s = play(E, [bot, bot], base.id + '|' + opp.id + '|' + i, seat ? [opp, mine] : [mine, opp]);
        score.push(s.winner === null ? 0.5 : s.winner === seat ? 1 : 0);
        end.turns += s.turn;
        if (s.winner === 1 - seat && /no Mosje left/.test(s.reason)) end.empty++;
      }
    });
    parentPort.postMessage({ job, score, end });
  });
} else {
  const { E } = require('./load.cjs')(REF), decks = require('./decks.cjs').all(E), jobs = [];
  decks.forEach((d, deck) => {
    jobs.push({ deck, bot: 'now' }, { deck, bot: 'old' });
    if (process.argv[6] && d.id !== process.argv[6]) return;
    Object.keys(d.cards).filter((id) => E.def(id).energy !== 'basic').forEach((card) => INTO.forEach((into) => jobs.push({ deck, card, into, bot: 'now' })));
  });
  const n = Math.min(os.cpus().length, jobs.length), done = [];
  let left = n;
  for (let w = 0; w < n; w++) {
    new Worker(__filename, { workerData: { ref: REF, seeds: SEEDS, jobs: jobs.filter((_, i) => i % n === w) } })
      .on('message', (m) => { done.push(m); if (done.length % 20 === 0) console.error(done.length + ' of ' + jobs.length); })
      .on('error', (e) => { throw e; })
      .on('exit', () => { if (!--left) report(E, decks, done); });
  }
}

function report(E, decks, done) {
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, pct = (x) => (100 * x).toFixed(1);
  const find = (deck, bot, card) => done.find((m) => m.job.deck === deck && m.job.bot === bot && m.job.card === card);
  const out = decks.map((d, i) => {
    const now = find(i, 'now'), old = find(i, 'old'), per = 2 * SEEDS, games = now.score.length;
    const others = decks.filter((_, j) => j !== i).map((o, k) => ({ deck: o.id, win: +pct(mean(now.score.slice(k * per, (k + 1) * per))) }));
    /* Each fight is paired with the same fight of the full deck: the mean difference, and its 95% margin. */
    const lost = (m) => {
      const diff = now.score.map((x, k) => x - m.score[k]), mu = mean(diff);
      return [+pct(mu), +(196 * Math.sqrt(diff.reduce((a, x) => a + (x - mu) ** 2, 0) / (diff.length - 1) / diff.length)).toFixed(1)];
    };
    const cards = Object.keys(d.cards).filter((id) => E.def(id).energy !== 'basic').map((id) => {
      const c = { id, name: E.full(id), copies: d.cards[id] };
      done.filter((m) => m.job.deck === i && m.job.card === id).forEach((m) => { c[m.job.into] = lost(m); });
      return c;
    }).sort((a, b) => (b[INTO[0]] || [0])[0] - (a[INTO[0]] || [0])[0]);
    return { deck: d.id, list: d.cards, win: +pct(mean(now.score)), winOld: +pct(mean(old.score)), games, turns: +(now.end.turns / games).toFixed(1),
      lostEmpty: +pct(now.end.empty / games), lostEmptyOld: +pct(old.end.empty / games), others, cards };
  }).sort((a, b) => b.win - a.win);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ seeds: SEEDS, ref: REF, decks: out }, null, 1));
  out.forEach((d) => {
    console.log('\n' + d.deck + ': ' + d.win + '% (old bot ' + d.winOld + '%), ' + d.games + ' fights, ' + d.turns + ' turns, lost with no Mosje left ' + d.lostEmpty + '%');
    console.log('  against: ' + d.others.map((o) => o.deck + ' ' + o.win).join(' · '));
    const show = (v) => (v ? (v[0] > 0 ? '+' : '') + v[0].toFixed(1) + ' ±' + v[1] : '').padStart(11);
    console.log('  ' + INTO.map((x) => ('over ' + x).padStart(11)).join(''));
    d.cards.forEach((c) => console.log('  ' + INTO.map((x) => show(c[x])).join('') + '  ' + c.name + (c.copies > 1 ? ' (' + c.copies + '×)' : '')));
  });
}
