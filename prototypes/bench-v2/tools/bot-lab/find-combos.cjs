/* Bot lab: which two cards are worth more together than apart? (Gandalf, 1 Jan 2027: "find card combos that worked/did high dmg").
   Boards come from fights between quick bots. On each board the player holds cards A and B, and the same turn is played four ways:
   neither, only A, only B, both. A card not played is taken away (else it is simply played a turn later and the test measures
   only the delay). A card that can't be played alone counts as not played, so "A makes B possible" shows up too. 4 turns on,
   bot-score.js says who is winning.
   together = both - A - B + neither (in points of win chance): the part that only the combination brings. gain = both - neither.
   node find-combos.cjs <samples per pair> <out.json> [in.json: only the pairs listed there] [seed]
   With KNOWS=1 it also counts, on boards where playing both is at least 5 points better than one or none, how often the quick bot
   and the thinking bot play both by themselves that turn (knows: [boards, quick, thinking]). */
const { fork } = require('child_process'), os = require('os'), fs = require('fs');
const [N, OUT, IN, SEED] = [+(process.argv[2] || 60), process.argv[3] || '/tmp/combos.json', process.argv[4] || '-', process.argv[5] || 'a'];
const { E, now: B } = require('./load.cjs')('HEAD');
const ABILITY = Object.keys(E.MOSJE_ABILITY).map((id) => '@' + E.MOSJE_ABILITY[id].key);
const UNITS = Object.keys(E.defs).filter((id) => { const d = E.defs[id]; return d.kind === 'piecie' || d.kind === 'place' || (d.kind === 'energy' && d.energy !== 'basic'); }).concat(ABILITY);

if (!process.send) {
  const jobs = [], out = [];
  if (IN !== '-') JSON.parse(fs.readFileSync(IN)).forEach((x) => jobs.push([x.a, x.b]));
  else UNITS.forEach((a, i) => UNITS.forEach((b, j) => { if (j > i) jobs.push([a, b]); }));
  let open = os.cpus().length;
  const total = jobs.length;
  for (let i = open; i--;) {
    const c = fork(__filename, process.argv.slice(2).concat(i));
    c.on('message', (m) => { if (m.r && m.r.n) out.push(m.r); if (m.r && (total - jobs.length) % 500 === 0) console.log(total - jobs.length + ' of ' + total); const j = jobs.shift(); c.send(j || null); });
    c.on('exit', () => { if (!--open) { fs.writeFileSync(OUT, JSON.stringify(out)); console.log(out.length + ' pairs measured'); } });
  }
} else {
  require('../../js/app/bot-decks.js');
  const decks = require('./decks.cjs').all(E).concat(globalThis.MosjesBotDecks), r = { rng: E.seedFrom(SEED + 'boards' + process.argv[6]) };
  const any = (l) => l[Math.floor(E.rand(r) * l.length)];
  /* 1500 boards at the start of a turn, from turn 3 on. Half the decks are random, so every Mosje gets a turn. */
  const boards = [];
  for (let g = 0; boards.length < 1500; g++) {
    let s = E.newGame({ seed: SEED + process.argv[6] + '-' + g, decks: [0, 1].map(() => (E.rand(r) < 0.5 ? 'random' : any(decks))), turnLimit: 30, tieBreak: 'ko' }), last = 2;
    for (let i = 0; i < 3000 && s.phase !== 'over'; i++) {
      if (s.turn > last && E.inMain(s, s.current)) { last = s.turn; if (E.rand(r) < 0.35) { s.log = []; boards.push(JSON.stringify(s)); } }
      try { s = E.apply(s, B.next(s, E.actor(s)) || { type: 'endTurn' }); } catch (e) { break; }
    }
  }
  const cardStep = (id) => (id[0] === '@' ? { kind: 'ability', ids: [id.slice(1)] } : { kind: 'card', ids: [id] });
  const hp = (s, q) => E.mosjesOf(s.players[q]).reduce((n, m) => n + E.hpLeft(m), 0);
  /* One way to play the turn: `use` in this order, without the rest of `pair`. null = it can't be done. */
  function way(txt, p, pair, use) {
    const s = JSON.parse(txt), start = s.turn, pl = s.players[p], steps = use.map(cardStep), h0 = hp(s, 1 - p), k0 = pl.ko.length;
    pair.filter((id) => use.indexOf(id) < 0).forEach((id) => {
      if (id[0] === '@') E.mosjesOf(pl).forEach((m) => { if (E.MOSJE_ABILITY[m.id] && E.MOSJE_ABILITY[m.id].key === id.slice(1)) m.abilityOn = s.turn; });
      else pl.hand.splice(pl.hand.findIndex((c) => c.id === id), 1);
    });
    let dmg = null, ko = 0;
    for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
      if (s.turn > start && dmg === null) { dmg = h0 - hp(s, 1 - p); ko = pl.ko.length - k0; }
      if (s.turn >= start + 4 && !s.queue.length) break;
      const q = E.actor(s);
      let m = null;
      if (steps.length && q === p && s.turn === start && E.inMain(s, p)) { m = B.stepMove(s, p, steps.shift()); if (!m) return null; }
      E.applyTo(s, m || B.next(s, q) || { type: 'endTurn' }); s.log.length = 0;
    }
    if (steps.length) return null;
    if (dmg === null) { dmg = h0 - hp(s, 1 - p); ko = pl.ko.length - k0; }
    return { v: B.score(s, p), dmg, ko };
  }
  /* Does this bot play both cards this turn by itself? */
  function plays(txt, p, pair, next) {
    const s = JSON.parse(txt), start = s.turn, used = {};
    for (let i = 0; i < 200 && s.phase !== 'over' && s.turn === start; i++) {
      const q = E.actor(s), m = (q === p ? next(s, q) : B.next(s, q)) || { type: 'endTurn' };
      if (q === p) { const c = m.uid && E.handCard(s.players[p], m.uid); used[m.type === 'ability' ? '@' + m.key : c ? c.id : ''] = 1; }
      E.applyTo(s, m);
    }
    return pair.every((id) => used[id]) ? 1 : 0;
  }
  function test([a, b]) {
    const o = { a, b, n: 0, both: 0, gain: 0, tog: 0, tog2: 0, dmg: 0, dmg0: 0, ko: 0, ko0: 0, order: [[0, 0], [0, 0]], by: {}, knows: [0, 0, 0] };
    const from = Math.floor(E.rand(r) * boards.length);
    for (let t = 0; t < boards.length && o.n < N && !(t >= 500 && o.n < 3); t++) {
      const s = JSON.parse(boards[(from + t) % boards.length]), p = s.current, pl = s.players[p];
      if ([a, b].some((id) => id[0] === '@' && !E.mosjesOf(pl).some((m) => E.MOSJE_ABILITY[m.id] && E.MOSJE_ABILITY[m.id].key === id.slice(1)))) continue;
      pl.hand = pl.hand.filter((c) => c.id !== a && c.id !== b);
      [a, b].filter((id) => id[0] !== '@').forEach((id, i) => { const at = pl.hand.findIndex((c) => E.def(c).kind !== 'mosje'); if (at >= 0) pl.hand.splice(at, 1); pl.hand.push({ uid: 'x' + i, id }); });
      const flip = (o.n + t) % 2, pair = flip ? [b, a] : [a, b], w = JSON.stringify(B.world(s, p, SEED + a + b + t)), act = pl.active.id;
      let x;
      try { x = [pair, []].map((u) => way(w, p, pair, u)); if (!x[0] || !x[1]) continue; x = x.concat([way(w, p, pair, [a]), way(w, p, pair, [b])]); } catch (e) { continue; }
      x[2] = x[2] || x[1]; x[3] = x[3] || x[1];
      if (process.env.KNOWS) {
        if (x[0].v - Math.max(x[1].v, x[2].v, x[3].v) < 0.05) continue;
        o.knows[0]++; o.knows[1] += plays(w, p, pair, B.next); o.knows[2] += plays(w, p, pair, B.think);
      }
      const tog = x[0].v - x[2].v - x[3].v + x[1].v;
      o.n++; o.gain += x[0].v - x[1].v; o.tog += tog; o.tog2 += tog * tog; o.dmg += x[0].dmg; o.dmg0 += x[1].dmg; o.ko += x[0].ko; o.ko0 += x[1].ko;
      o.order[flip][0]++; o.order[flip][1] += x[0].v - x[1].v;
      const m = o.by[act] = o.by[act] || [0, 0, 0]; m[0]++; m[1] += x[0].v - x[1].v; m[2] += tog;
    }
    const n = o.n || 1, avg = o.tog / n;
    o.se = Math.sqrt(Math.max(0, o.tog2 / n - avg * avg) / n);
    ['gain', 'tog', 'dmg', 'dmg0', 'ko', 'ko0'].forEach((k) => { o[k] /= n; });
    return o;
  }
  process.on('message', (job) => { if (!job) { process.disconnect(); return; } process.send({ r: test(job) }); });
  process.send({});
}
