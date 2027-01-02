/* Bench v2 bot: what things are worth (24 Dec 2026). An attack (damage to expect, the chance of a Knock Out), a Mosje as the
   Active, the danger it is in, and the Energy on it. bot.js, bot-answers.js and bot-piecies.js decide with these.
   The bot only reads what a player can see: never the other hand, never the order of a deck. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  const top = (list, fn) => list.reduce((best, x) => (best === undefined || fn(x) > fn(best) ? x : best), undefined);   // first one wins a tie
  B.top = top;

  /* ---- What an attack is worth ---- */
  /* On top of its damage: a guess for attacks that draw, search or do something else. */
  const EXTRA = { 'Scroll Gokken': 15, 'Grinden': 10, 'Bluf': 5,
    'Op Slot': 10, 'Overhoren': 12, 'Aloha Tech Support': 15 };
  const SELF = { 'Charge!': 10, 'Tot De Ochtend': 10 };
  const COSTLY = ['Vol Gas', 'Lichten Uit', 'Hoogste Level', 'Bossen'];   // these discard 1 Energy
  const FACT = [1, 1, 2, 6, 24, 120];
  /* The chance that 1 die is a hit, with Shady Dice (a 3 counts as a 4). */
  const hitChance = (s, p, need) => Math.min(1, (7 - need + (need === 4 && E.shadyDice(s, p) ? 1 : 0)) / 6);
  /* The chance of exactly h hits, for h = 0..n. Full Combo rolls on until a miss. */
  function hitChances(s, p, m, atk) {
    const d = E.diceOf(m, atk);
    if (d.combo) { const g = hitChance(s, p, 4); return [0, 1, 2, 3, 4, 5].map((h) => Math.pow(g, h) * (h < 5 ? 1 - g : 1)); }
    const q = hitChance(s, p, d.need);
    const out = Array(d.n + 1).fill(0), six = E.sixes(s, m, d);   // six: dice that count as a 6 (Draaitafels, Dubbele Dosis)
    out.forEach((_, h) => { out[Math.min(d.n, h + six)] += FACT[d.n] / FACT[h] / FACT[d.n - h] * Math.pow(q, h) * Math.pow(1 - q, d.n - h); });
    return out;
  }
  /* { dmg: the damage to expect (no more than the HP left), ko: the chance of a Knock Out } */
  function outlook(s, p, att, def, index) {
    const atk = E.def(att).attacks[index], c = E.calcAttack(s, att, def, index), left = hpLeft(def);
    if (c.total !== null) return { dmg: Math.min(left, c.total), ko: c.ko ? 1 : 0 };
    if (E.diceOf(att, atk).double) return gamble(s, p, att, def, index, 0).best;
    return hitChances(s, p, att, atk).reduce((o, q, h) => {
      const r = E.calcAttack(s, att, def, index, { hits: h });
      return { dmg: o.dmg + q * Math.min(left, r.total), ko: o.ko + (r.ko ? q : 0) };
    }, { dmg: 0, ko: 0 });
  }
  B.outlook = outlook;
  /* Dubbel of Niks after `done` hits: { stop, roll, best }, each { dmg, ko }. roll is null when there is nothing left to roll.
     The next roll counts Dubbele Dosis, and the second chance of DJ 80/20 or your own Lucky Cóin. */
  function gamble(s, p, att, def, index, done, later) {
    const d = E.diceOf(att, E.def(att).attacks[index]), left = hpLeft(def), pl = s.players[p], f = s.flow || {};
    const c = E.calcAttack(s, att, def, index, { doubled: done, minus: f.minus, protector: f.protector }), stop = { dmg: Math.min(left, c.total), ko: c.ko ? 1 : 0 };
    if (done >= d.double) return { stop, roll: null, best: stop };
    const again = later ? 0 : (E.mosjesOf(pl).some((m) => m.id === 'dj-8020' && m.abilityOn !== s.turn) ? 1 : 0) + (pl.hand.some((x) => x.id === 'lucky-coin') ? 1 : 0);
    const q = !later && E.sixes(s, att, d) ? 1 : 1 - Math.pow(1 - hitChance(s, p, d.need), 1 + again);
    const next = gamble(s, p, att, def, index, done + 1, true).best, roll = { dmg: q * next.dmg, ko: q * next.ko };
    return { stop, roll, best: gain(roll) > gain(stop) ? roll : stop };
  }
  const gain = (o) => o.dmg + KO * o.ko;
  /* Roll (again) for double or nothing? */
  B.rollDouble = function (s, p) {
    const f = s.flow, g = gamble(s, p, s.players[p].active, s.players[E.other(p)].active, f.index, f.doubled);
    return !!g.roll && gain(g.roll) > gain(g.stop);
  };
  /* ¡Olé!: their Active can't attack next turn. Worth the damage that saves; half when they can switch to a Mosje that attacks. */
  function oleSaves(s, p, m) {
    const opp = s.players[E.other(p)], a = opp.active;
    const out = a.energy.length >= E.retreatCost(a) && opp.bench.some((b) => E.def(b).attacks.some((x) => E.canPayAttack(b.energy, x.cost)));
    return Math.min(hpLeft(m), B.threat(s, p, m)) * (out ? 0.5 : 1);
  }
  B.lockSaves = oleSaves;   // Warm Kannetje Melk (bot-piecies.js)
  /* Can't attack in its owner's turn `when`: Redbouleh's crash, Tikker, Jeffrey's Plates, and as the Active also ¡Olé!. */
  const blocked = (m, when, active) => m.crashOn === when || m.tiredOn === when || m.pizzaOn === when || m.platesOn === when || (active && m.oleOn === when);
  /* Lichten Aan!: nobody of player p can attack in turn `when`. */
  B.lit = (s, p, when) => (s.lasting || []).some((l) => l.id === 'lichten-aan' && l.owner !== p && l.until >= when);
  const KO = 60;   // a Knock Out is worth this much damage on top
  function worth(s, p, m, index) {
    const pl = s.players[p], opp = s.players[E.other(p)], atk = E.def(m).attacks[index], o = outlook(s, p, m, opp.active, index);
    let v = o.dmg + KO * o.ko + (EXTRA[E.attackKey(E.def(m), atk)] || 0);
    if (E.BENCH_HIT[atk.name] && opp.bench.some((b) => !E.bankSafe(s, b, p))) {
      const n = E.BENCH_HIT[atk.name](s, p, m);
      v += n + (opp.bench.some((b) => hpLeft(b) <= n) ? KO : 0);
    }
    if (COSTLY.indexOf(atk.name) >= 0 && !E.keepsEnergy(s, m)) v -= 8;
    if (SELF[atk.name]) v -= hpLeft(m) <= SELF[atk.name] ? 150 : 5;   // never Knock Out your own Mosje for a hit
    return v;
  }
  B.attackValue = (s, p, x) => worth(s, p, s.players[p].active, x.index);
  B.bestAttack = (s, p) => top(E.attackInfo(s, p).filter((x) => x.ok), (x) => B.attackValue(s, p, x));
  /* The best a Mosje could do as Active, with the Energy on it (energy = other Energy to count with). 0 = nothing. */
  B.power = function (s, p, m, energy) {
    if (!s.players[E.other(p)].active) return 0;
    const act = m === s.players[p].active, when = s.current === p ? s.turn : s.turn + 1;   // in their turn: our next one
    if (blocked(m, when, act) || B.lit(s, p, when)) return 0;
    const up = act ? m : Object.assign({}, m, { movedUp: true });
    const free = (a) => !(m.lock && m.lock.name === a.name && m.lock.turn === when);
    return E.def(m).attacks.reduce((n, a, i) => (free(a) && E.canPayAttack(energy || m.energy, a.cost) ? Math.max(n, worth(s, p, up, i)) : n), 0);
  };
  /* The most damage their Active may do to Mosje m next turn, if they attach 1 more Energy. */
  B.threat = function (s, p, m) {
    const q = E.other(p), a = s.players[q].active, next = s.turn + 1;
    if (!a || B.lit(s, q, next) || a.crashOn === next || a.tiredOn === next || a.oleOn === next) return 0;
    return E.def(a).attacks.reduce((n, atk, i) => {
      const pays = ['energy-physical', 'energy-digital', 'energy-creative'].some((id) => E.canPayAttack(a.energy.concat([{ id }]), atk.cost));
      return pays && !(a.lock && a.lock.name === atk.name && a.lock.turn === next) ? Math.max(n, outlook(s, q, a, m, i).dmg) : n;
    }, 0);
  };
  B.inDanger = (s, p, m) => B.threat(s, p, m) >= hpLeft(m);

  /* ---- Energy ---- */
  /* How many Energy an attack still misses. */
  function missing(energy, cost) {
    let short = 0, wild = E.wildEnergy(energy);
    if (energy.some((e) => e.all)) return 0;
    cost = E.attackCost(energy, cost);
    const left = E.energySyms(energy);
    cost.filter((c) => c !== '*').forEach((c) => { const i = left.indexOf(c); if (i >= 0) left.splice(i, 1); else if (wild-- > 0) left.splice(left.indexOf('S'), 1); else short++; });
    return short + Math.max(0, cost.filter((c) => c === '*').length - left.length);
  }
  const printed = (a) => parseInt(a.damage, 10) || 10;
  /* What a Mosje's Energy is good for: the best attack it pays, and how close it is to its big one. */
  const energyValue = B.energyValue = function (m, energy) {
    const atks = E.def(m).attacks, big = top(atks, printed);
    return atks.reduce((n, a) => (E.canPayAttack(energy, a.cost) ? Math.max(n, printed(a) + E.extraEnergy(a, energy)) : n), 0) - 15 * missing(energy, big.cost);
  };
  /* How much its Mosje misses one attached Energy (0 = it needs it for nothing). gone: the Energy already picked to pay. */
  function need(s, p, o, gone) {
    const m = E.findMos(s, o.mosUid).mos, now = m.energy.filter((e) => gone.indexOf(e.uid) < 0);
    return (energyValue(m, now) - energyValue(m, now.filter((e) => e.uid !== o.uid))) * (m === s.players[p].active ? 2 : 1);
  }
  /* How much their Mosjes miss the Energy of this payment, in all. 0 = every one of them is needed for nothing (spare). */
  B.missed = function (s, p, uids) {
    const opts = E.payOptions(s, p, 'all'), gone = [];
    return uids.reduce((n, u) => { const v = need(s, p, opts.find((o) => o.uid === u), gone); gone.push(u); return n + Math.max(0, v); }, 0);
  };
  B.spare = (s, p, uids) => B.missed(s, p, uids) <= 0;

  /* Which Energy to discard for a cost: the ones their Mosje misses least (the Active counts double). spare: a Mosje whose
     Energy stays if another can pay (the one a tool goes on). */
  B.pickPayment = function (s, p, n, scope, spare) {
    const act = s.players[p].active, gone = [], opts = n ? E.payOptions(s, p, scope) : [];
    const loss = (o) => { const v = need(s, p, o, gone); return v + (o.sym === 'S' ? 0 : 1) + (act && o.mosUid === act.uid ? 0.5 : 0) + (v > 0 && o.mosUid === spare ? 1000 : 0); };
    const paid = (list) => opts.filter((o) => list.indexOf(o.uid) >= 0).reduce((k, o) => k + o.n, 0);
    while (paid(gone) < n && gone.length < opts.length) gone.push(top(opts.filter((o) => gone.indexOf(o.uid) < 0), (o) => -loss(o)).uid);
    /* A Turblow (2) can make an earlier card needless. */
    return gone.reduce((keep, u) => { const rest = keep.filter((x) => x !== u); return paid(rest) >= n ? rest : keep; }, gone);
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
