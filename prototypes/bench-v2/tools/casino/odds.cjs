/* Measures what each mini game gives back per coin you put in. Run: node prototypes/bench-v2/tools/casino/odds.cjs */
['pick', 'seeded', 'reels', 'bout', 'tumble', 'pusher', 'ranks', 'roulette', 'blackjack', 'hilo', 'punto', 'stud'].forEach((f) => require('../../js/casino/rules/' + f + '.js'));
const R = globalThis.MGR;

function many(n, play) {
  let sum = 0, any = 0, over = 0, best = 0;
  for (let i = 0; i < n; i++) { const p = play(); sum += p; any += p > 0; over += p > 1; best = Math.max(best, p); }
  return { back: sum / n, any: any / n, over: over / n, best };
}
/* Three cards out of five at random = three average cards. */
const reels = (n, rng) => {
  let packs = 0, cards = 0;
  const r = many(n, () => { const s = R.reels.spin(rng); packs += !!s.pack; cards += s.cards.length; return s.pay + (s.pack ? s.pack[0] + s.pack[1] + s.pack[2] : 0); });
  return { ...r, packs: packs / n, cards: cards / n };
};
const tumble = (n, rng) => { let long = 0; const r = many(n, () => { const s = R.tumble.spin(rng); long += s.steps.length > 3; return s.pay; }); return { ...r, long: long / n }; };

/* Knock Out exactly, for somebody who always makes the better choice (take the pot or fight on). */
function bout(fighter) {
  const B = R.bout, reel = B.FIGHTERS[fighter].reel, all = reel.reduce((n, x) => n + x[1], 0), rolls = new Map();
  for (const [a, p] of reel) for (const [b, q] of reel) for (const [c, r] of reel) {
    const e = B.effect([a, b, c]), k = [e.damage, e.heal, e.block].join(), w = p * q * r / all ** 3;
    rolls.set(k, { ...e, w: (rolls.has(k) ? rolls.get(k).w : 0) + w });
  }
  const T = 10, H = B.HP / T;
  let after = null; const table = [];
  for (let f = B.FOES.length - 1; f >= 0; f--) {
    const foe = B.FOES[f], hitAll = foe.hits.reduce((n, x) => n + x[1], 0), pot = B.potOf(fighter, f);
    const worth = (hp) => Math.max(pot, after ? after[hp] : 0);
    const V = Array.from({ length: foe.hp / T + 1 }, () => Array(H + 1).fill(0));
    const win = Array.from({ length: foe.hp / T + 1 }, () => Array(H + 1).fill(0));
    for (let pass = 0; pass < 300; pass++) for (let fh = 1; fh <= foe.hp / T; fh++) for (let hp = 1; hp <= H; hp++) {
      let v = 0, w = 0;
      for (const e of rolls.values()) {
        const nf = fh - e.damage / T, h = Math.min(H, hp + e.heal / T);
        if (nf <= 0) { v += e.w * worth(Math.min(H, h + 2)); w += e.w; continue; }
        for (const [d, q] of foe.hits) { const nh = h - Math.max(0, d - e.block) / T; if (nh > 0) { v += e.w * q / hitAll * V[nf][nh]; w += e.w * q / hitAll * win[nf][nh]; } }
      }
      V[fh][hp] = v; win[fh][hp] = w;
    }
    after = V[foe.hp / T];
    table.unshift({ foe: foe.id, pot, winFull: win[foe.hp / T][H], goOnFrom: after.findIndex((v, i) => f > 0 && v > B.potOf(fighter, f - 1)) * T });
  }
  return { back: after[H], table };
}
function pusher(drops, rng) {
  const s = R.pusher.create(rng); let won = 0, lost = 0, n = 0, warm = 300;
  for (let i = 0; i < drops + warm; i++) {
    R.pusher.drop(s, 15 + rng() * 70, rng);
    for (let k = 0; k < 45; k++) for (const f of R.pusher.step(s)) if (i >= warm) (f.won ? (won += R.pusher.VALUE[f.body.kind]) : lost++);
    if (i >= warm) n++;
  }
  return { back: won / n, lostSide: lost / n, onDeck: s.bodies.length };
}
/* The tables. Roulette: every chip, exactly. */
const roulette = () => { const W = R.roulette, n = W.WHEEL.length, back = (id) => W.WHEEL.reduce((s, _, i) => s + W.pay({ [id]: 1 }, i), 0) / n; return [...W.TYPES, ...W.WHEEL].map(back); };
/* Blackjack: a simple good player, who goes for five cards with four. */
const blackjack = (n, rng) => {
  const B = R.blackjack; let put = 0, got = 0;
  for (let i = 0; i < n; i++) {
    let s = B.deal(rng); const up = Math.min(10, s.dealer[0]);
    const pair = s.you[0] === s.you[1] ? Math.min(10, s.you[0]) : 0;             // split aces and 8s, and the others against a weak card
    if (B.canSplit(s) && (pair === 1 || pair === 8 || (pair === 9 && up !== 7 && up !== 10 && up !== 1) || ([2, 3, 7].includes(pair) && up > 1 && up < 8) || (pair === 6 && up > 1 && up < 7))) s = B.split(s, rng);
    while (s.state === 'play') {
      const you = s.hands ? s.hands[s.at].you : s.you, t = B.total(you), weak = up >= 2 && up <= 6;
      if (you.length === 2 && !t.soft && ((t.n === 11 && up > 1) || (t.n === 10 && up > 1 && up < 10) || (t.n === 9 && up > 2 && up < 7))) s = B.double(s, rng);
      else if (you.length === 4 && (t.soft || t.n <= 16)) s = B.hit(s, rng);
      else if (t.soft ? t.n >= 19 || (t.n === 18 && up > 1 && up < 9) : t.n >= 17 || (t.n >= 13 && weak) || (t.n === 12 && up >= 4 && up <= 6)) s = B.stand(s, rng);
      else s = B.hit(s, rng);
    }
    put += B.bets(s); got += s.pay;
  }
  return { back: got / put, perBet: (got - put) / n };
};
/* Higher or lower: always the likely side (or always the brave one), taking the pot after so many right guesses. */
const hilo = (n, rng, stop, brave) => many(n, () => {
  let s = R.hilo.start(rng);
  while (s.state === 'play' && s.right < stop) { let d = s.card <= 7 ? 1 : -1; if (brave && R.hilo.step(s.card, -d)) d = -d; s = R.hilo.guess(s, d, rng); }
  return s.pot;
});
const punto = (n, rng) => { const sum = { punto: 0, tie: 0, banco: 0 }; for (let i = 0; i < n; i++) { const w = R.punto.round(rng).winner; for (const k in sum) sum[k] += R.punto.pay(k, w); } for (const k in sum) sum[k] /= n; return sum; };
/* Caribbean Stud: raise with a pair or better, or with an ace, a king and a queen or jack. back: of all coins put in; perBet: of one first bet. */
const stud = (n, rng) => {
  const S = R.stud; let put = 0, got = 0;
  for (let i = 0; i < n; i++) { const { dealer, hands } = S.deal(1, rng), h = S.read(hands[0]), raise = h.kind > 0 || (S.plays(h) && h.order[2] >= 11); put += raise ? 3 : 1; got += S.result(hands[0], dealer, raise).pay; }
  return { back: got / put, perBet: (got - put) / n };
};
module.exports = { reels, tumble, bout, pusher, roulette, blackjack, hilo, punto, stud };
if (require.main === module) {
  const rng = R.seeded(7);
  console.log('Obby Reels', reels(2e6, rng));
  console.log('Tumble', tumble(4e5, rng));
  for (const f of Object.keys(R.bout.FIGHTERS)) { const b = bout(f); console.log('Knock Out', f, b.back); console.table(b.table); }
  console.log('Roulette', new Set(roulette())); console.log('Blackjack', blackjack(1e6, rng)); console.log('Punto Banco', punto(1e6, rng)); console.log('Caribbean Stud', stud(1e6, rng));
  for (const stop of [1, 3, 6]) console.log('Higher or lower, take after', stop, hilo(3e5, rng, stop).back, 'brave', hilo(3e5, rng, stop, true).back);
  console.log('De Schuif', [1, 2, 3].map((k) => pusher(1500, R.seeded(k))));
}
