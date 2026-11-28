/* Bench v2 bot: one action at a time from a fixed priority list (handoff PROMPT.md).
   MosjesBot.next(state, p) → an action object, or null when it has nothing to do. */
(function (B, E) {
  'use strict';

  const hpLeft = (m) => E.def(m).hp - m.damage;
  const bestAttack = (s, p) => E.attackInfo(s, p).filter((x) => x.ok)
    .sort((a, b) => avg(b) - avg(a))[0];
  const avg = (x) => (x.calc.total === null ? (x.calc.range[0] + x.calc.range[1]) / 2 : x.calc.total);

  /* Which Energy to discard for a cost: prefer Bench Mosjes, Special before Basic, never below what the Active needs. */
  B.pickPayment = function (s, p, n, scope) {
    if (!n) return [];
    const opts = E.payOptions(s, p, scope);
    const activeUid = s.players[p].active && s.players[p].active.uid;
    opts.sort((a, b) => (a.mosUid === activeUid) - (b.mosUid === activeUid) || (b.sym === 'S') - (a.sym === 'S'));
    return opts.slice(0, n).map((o) => o.uid);
  };

  /* Energy plan: the card + target that gets the Active (else a Bench Mosje) closest to its best attack. */
  function attachPlan(s, p) {
    const pl = s.players[p];
    const energies = pl.hand.filter((c) => E.def(c).kind === 'energy');
    if (!energies.length || pl.attached) return null;
    for (const m of E.mosjesOf(pl)) {
      const atks = E.def(m).attacks.slice().reverse();
      for (const atk of atks) {
        if (E.canPayAttack(m.energy, atk.cost)) continue;
        const pick = energies.find((e) => E.canPayAttack(m.energy.concat([e]), atk.cost))
          || energies.find((e) => atk.cost.indexOf(E.energySym(e)) >= 0)
          || energies.find((e) => atk.cost.indexOf('*') >= 0 && E.energySym(e) === 'S');
        if (pick) return { type: 'attach', uid: pick.uid, target: m.uid };
      }
    }
    return { type: 'attach', uid: energies[0].uid, target: (pl.active || pl.bench[0]).uid };
  }

  function piecieMove(s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    const att = bestAttack(s, p);
    for (const c of pl.hand) {
      const d = E.def(c);
      if (d.kind !== 'piecie') continue;
      const info = E.playInfo(s, p, c);
      if (!info.ok) continue;
      const pay = B.pickPayment(s, p, info.cost, 'all');
      // keep the Energy the Active needs for its attack
      if (info.cost && att) {
        const left = pl.active.energy.filter((e) => pay.indexOf(e.uid) < 0);
        if (!E.canPayAttack(left, att.atk.cost)) continue;
      }
      const act = { type: 'play', uid: c.uid, pay };
      if (d.id === 'te-hard-gaan') { if (!att || hpLeft(pl.active) <= 20 || att.calc.ko) continue; return act; }
      if (d.id === 'kleine-taks') { act.target = opp.bench.slice().sort((a, b) => hpLeft(a) - hpLeft(b))[0].uid; return act; }
      if (d.id === 'bowie-stormey') { act.target = info.targets.indexOf(pl.active.uid) >= 0 ? pl.active.uid : info.targets[0]; return act; }
      if (d.id === 'rebouleh') {
        const t = pl.bench.find((m) => hpLeft(m) > 20);
        if (!t) continue;
        act.target = t.uid; act.energyUid = info.energyFromHand[0]; return act;
      }
      if (d.id === 'kan-het') {
        const hurt = E.mosjesOf(pl).filter((m) => m.damage >= 40 && hpLeft(m) > 10)[0];
        if (!hurt) continue;
        act.target = hurt.uid; return act;
      }
    }
    return null;
  }

  B.next = function (s, p) {
    const q = s.queue[0];
    const pl = s.players[p], opp = s.players[E.other(p)];
    if (q && q.player === p) {
      if (q.type === 'chooseActive') {
        const ms = pl.hand.filter((c) => E.def(c).kind === 'mosje').sort((a, b) => E.def(b).hp - E.def(a).hp);
        return { type: 'chooseActive', uid: ms[0].uid };
      }
      if (q.type === 'promote') return { type: 'promote', uid: pl.bench.slice().sort((a, b) => hpLeft(b) - hpLeft(a))[0].uid };
      if (q.type === 'react') {
        const r = E.reactInfo(s);
        if (r.kind === 'haaltje') return { type: 'respond', use: true, pay: [] };
        // The Protector: only when the attack would Knock Out our Active and 30 less saves it
        const att = s.players[s.current].active, def = pl.active;
        const calc = E.calcAttack(s, att, def, s.pendingAttack.index);
        const lethal = calc.total === null ? calc.canKo : calc.ko;
        const saved = !E.calcAttack(s, att, def, s.pendingAttack.index, { protector: true, diceHits: calc.total === null ? 1 : undefined }).ko;
        return lethal && saved ? { type: 'respond', use: true, pay: B.pickPayment(s, p, r.cost, 'all') } : { type: 'respond', use: false };
      }
    }
    if (!E.inMain(s, p)) return null;
    // 1. A Knock Out attack
    const att = bestAttack(s, p);
    if (att && att.calc.ko) return attackAction(s, p, att);
    // 2. Energy for the best attack
    const ap = attachPlan(s, p);
    if (ap) return ap;
    // 3. Bench Mosjes
    const m = pl.hand.find((c) => E.def(c).kind === 'mosje' && E.playInfo(s, p, c).ok);
    if (m) return { type: 'bench', uid: m.uid };
    // 4. A Place that helps the Active
    const place = pl.hand.find((c) => E.def(c).kind === 'place' && E.playInfo(s, p, c).ok && placeHelps(s, p, c));
    if (place) return { type: 'place', uid: place.uid };
    // 5. Piecies and Youri
    const pm = piecieMove(s, p);
    if (pm) return pm;
    const ab = E.abilityInfo(s, p);
    if (ab && ab.ok && pl.deck.length > 6) return { type: 'ability' };
    // 6. Retreat a Mosje about to be Knocked Out
    const ri = E.retreatInfo(s, p);
    if (ri.ok && pl.active && opp.active && hpLeft(pl.active) <= 30) {
      const t = pl.bench.slice().sort((a, b) => hpLeft(b) - hpLeft(a))[0];
      if (hpLeft(t) > hpLeft(pl.active)) return { type: 'retreat', target: t.uid, pay: B.pickPayment(s, p, ri.cost, 'active') };
    }
    // 7. Attack, else end the turn
    const best = bestAttack(s, p);
    if (best) return attackAction(s, p, best);
    return { type: 'endTurn' };
  };

  function attackAction(s, p, x) {
    const opp = s.players[E.other(p)], pl = s.players[p];
    const a = { type: 'attack', index: x.index };
    if (x.needs === 'oppBench' && opp.bench.length) a.target = opp.bench.slice().sort((m, n) => hpLeft(m) - hpLeft(n))[0].uid;
    if (x.needs === 'ownBench' && pl.bench.length) a.target = pl.bench[0].uid;
    return a;
  }

  function placeHelps(s, p, c) {
    const pl = s.players[p];
    if (!pl.active) return false;
    const t = E.def(pl.active).type;
    if (c.id === 'gym') return t === 'Physical';
    if (c.id === 'arcade') return t === 'Digital' || !s.place;
    return !s.place || pl.bench.some((m) => m.damage > 0);
  }
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
