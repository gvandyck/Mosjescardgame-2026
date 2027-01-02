/* League try-out: is a season fun and fair? node prototypes/league/tools/check.cjs [seasons] [only this mode] [first season number] */
const fs = require('fs'), path = require('path'), vm = require('vm'), B = path.resolve(__dirname, '../../bench-v2'), P = path.resolve(__dirname, '..');
const ctx = vm.createContext({ console, Date, Math, JSON }); ctx.globalThis = ctx;
const run = (f) => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
[...fs.readFileSync(path.join(B, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:deck|bot[^"\/]*|engine\/[^"]+|app\/bot-decks)\.js)"/g)].map((m) => m[1]).forEach((f) => run(path.join(B, f)));
ctx.MosjesEngine.setDeck(ctx.MOSJES_DECK);
['bonus', 'style', 'fight', 'clubs', 'swap', 'season', 'news'].forEach((f) => run(path.join(P, 'rules', f + '.js')));
const L = ctx.League, N = +(process.argv[2] || 40), t0 = Date.now();
const FROM = +(process.argv[4] || 0);
for (const mode of process.argv[3] ? [process.argv[3]] : ['random', 'best', 'none']) {
  let dry = 0, pts = 0, pl = 0, champs = {}, open = 0, half = 0, n = 0, tp = 0;
  for (let k = FROM; k < FROM + N; k++) {
    const S = L.start('t' + k, 0);
    while (S.night < L.NIGHTS) {
      const o = L.pair(S), d = mode === 'random' || mode === 'none' ? L.YOURS[L.roll(k + 'x' + S.night, 3)] : L.YOURS.slice().sort((a, b) => { const x = L.matchUp(a, L.CLUBS[o].decks[0]), y = L.matchUp(b, L.CLUBS[o].decks[0]); return y.hit / y.all - x.hit / x.all; })[0];
      if (S.night === L.NIGHTS - 1) { const t = L.table(S); open += t[0].pts - t[1].pts <= 3; }
      if (S.night === 4) { const t = L.table(S); half += t[0].pts - t[1].pts <= 3; }
      const r = L.playNight(S, d); n++; dry += r.gifts.length < 3;
      if (mode !== 'none') L.take(S, 0, r.gifts[L.roll(k + 'g' + S.night, r.gifts.length)]);
      if (k === 0 && mode === 'best') console.log(JSON.stringify(L.news(S, r)));
    }
    const t = L.table(S); pts += S.clubs[0].w; pl += L.place(S, 0); tp += t[0].pts; champs[t[0].name] = (champs[t[0].name] || 0) + 1;
  }
  console.log(mode, 'your wins', pts / N, 'place', pl / N, 'champion points', tp / N, 'evenings with fewer than 3 rewards', dry / N, 'open last evening', open / N, 'after four evenings', half / N, champs);
}
console.log((Date.now() - t0) / 1000 + ' s');
