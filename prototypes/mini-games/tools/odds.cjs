/* Measures what each mini game gives back per coin you put in. Run: node prototypes/mini-games/tools/odds.cjs */
['pick', 'seeded', 'reels', 'vault', 'bout', 'tumble', 'pusher'].forEach((f) => require('../js/rules/' + f + '.js'));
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
const vault = (n, rng) => {
  let full = 0, cards = 0, steps = 0;
  const r = many(n, () => { const s = R.vault.run(rng); full += s.full; cards += s.cards; steps += s.steps.length; return s.pay; });
  return { ...r, full: full / n, cards: cards / n, steps: steps / n };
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
module.exports = { reels, vault, tumble, bout, pusher };
if (require.main === module) {
  const rng = R.seeded(7);
  console.log('Obby Reels', reels(2e6, rng));
  console.log('De Kluis', vault(5e5, rng));
  console.log('Tumble', tumble(4e5, rng));
  for (const f of Object.keys(R.bout.FIGHTERS)) { const b = bout(f); console.log('Knock Out', f, b.back); console.table(b.table); }
  console.log('De Schuif', [1, 2, 3].map((k) => pusher(1500, R.seeded(k))));
}
