/* Bot lab: what the new bot adds as the pilot of one deck. Same seeds, same opponent (the old bot):
   new bot with deck A against old bot, minus old bot with deck A against old bot. node pilot.cjs <old ref> <seeds> <deck ids...> */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const LAB = __dirname + '/';
if (!isMainThread) {
  const { E, now, old } = require(LAB + 'load.cjs')(workerData.ref), play = require(LAB + 'play.cjs');
  const decks = require(LAB + 'decks.cjs').all(E), A = decks.find((d) => d.id === workerData.deck), out = [];
  decks.forEach((B) => { if (B === A) return;
    for (let i = workerData.from; i < workerData.to; i++) for (const seat of [0, 1]) {
      const r = [now, old].map((pilot) => { const s = play(E, seat ? [old, pilot] : [pilot, old], 'pilot|' + A.id + '|' + B.id + '|' + i, seat ? [B, A] : [A, B]); return s.winner === null ? 0.5 : s.winner === seat ? 1 : 0; });
      out.push(r);
    } });
  parentPort.postMessage(out);
} else {
  const [ref, seeds, ...ids] = process.argv.slice(2), N = 4;
  (async () => { let tot = [];
    for (const deck of ids) {
      const parts = await Promise.all(Array.from({ length: N }, (_, w) => new Promise((res, rej) => new Worker(__filename, { workerData: { ref, deck, from: Math.floor(+seeds * w / N), to: Math.floor(+seeds * (w + 1) / N) } }).on('message', res).on('error', rej))));
      const all = parts.flat(); tot = tot.concat(all);
      const show = (name, rows) => { const n = rows.length, mean = (f) => rows.reduce((s, r) => s + f(r), 0) / n, d = mean((r) => r[0] - r[1]), sd = Math.sqrt(mean((r) => Math.pow(r[0] - r[1] - d, 2)) / n);
        console.log(name.padEnd(16), 'old pilot', (100 * mean((r) => r[1])).toFixed(1) + '%', ' new pilot', (100 * mean((r) => r[0])).toFixed(1) + '%', ' gain', (100 * d >= 0 ? '+' : '') + (100 * d).toFixed(1), '±' + (196 * sd).toFixed(1), ' fights', n); };
      show(deck, all); if (deck === ids[ids.length - 1] && ids.length > 1) show('ALL', tot);
    } })();
}
