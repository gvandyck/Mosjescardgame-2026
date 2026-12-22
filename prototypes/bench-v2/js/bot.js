/* Bench v2 bot: one action at a time from a fixed priority list (handoff PROMPT.md).
   MosjesBot.next(state, p) → an action object, or null when it has nothing to do. Queue answers: bot-answers.js, Piecies: bot-piecies.js. */
(function (B, E) {
  'use strict';

  const hpLeft = (m) => E.hpLeft(m);
  /* What an attack is worth: its damage (dice attacks: the middle), plus a guess for attacks that draw, search or hit the Bench. */
  const EXTRA = { 'Checklist': 25, 'Beatje Maken': 25, 'Even Prepjes': 20, 'Scroll Gokken': 15, 'Headshot': 30, 'Grinden': 10, 'Bluf': 5,
    'Sleuteltje Bijmaken': 20, 'Op Slot': 10, 'Stepchart (Widestance)': 10, 'Overhoren': 12, 'Pakje Openen': 25, 'Flank': 10, '¡Olé!': 15 };
  B.attackValue = (s, p, x) => {
    const c = x.calc, dmg = c.total === null ? (c.range[0] + c.range[1]) / 2 : c.total;
    let v = dmg + (EXTRA[E.attackKey(E.def(s.players[p].active), x.atk)] || 0);
    if (x.atk.name === 'Headshot') v += s.players[E.other(p)].bench.length ? E.headshotN(s, p) - 30 : -30;   // 50 with a West in play
    if ((x.atk.name === 'Checklist' || x.atk.name === 'Beatje Maken' || x.atk.name === 'Pakje Openen') && s.players[p].hand.length > 6) v -= 20;
    if (x.atk.name === 'Siësta') v += Math.min(20, s.players[p].active.damage);
    return v;
  };
  B.bestAttack = (s, p) => E.attackInfo(s, p).filter((x) => x.ok).sort((a, b) => B.attackValue(s, p, b) - B.attackValue(s, p, a))[0];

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
    const all = pl.hand.filter((c) => E.def(c).kind === 'energy');
    if (!all.length) return null;
    for (const m of E.mosjesOf(pl).filter((x) => !x.energyAttached)) {
      const energies = all.filter((e) => E.friendFits(m, e));   // 9 Dec: some Special Energy go only onto their friend
      const atks = E.def(m).attacks.slice().reverse();
      for (const atk of atks) {
        if (E.canPayAttack(m.energy, atk.cost)) continue;
        const pick = energies.find((e) => E.canPayAttack(m.energy.concat([e]), atk.cost))
          || energies.find((e) => atk.cost.indexOf(E.energySym(e)) >= 0)
          || energies.find((e) => atk.cost.indexOf('*') >= 0 && E.energySym(e) === 'S');
        if (pick) return { type: 'attach', uid: pick.uid, target: m.uid };
      }
    }
    for (const m of E.mosjesOf(pl).filter((x) => !x.energyAttached)) { const e = all.find((x) => E.friendFits(m, x)); if (e) return { type: 'attach', uid: e.uid, target: m.uid }; }
    return null;
  }

  B.next = function (s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    const ans = B.answer(s, p);
    if (ans) return ans;
    if (!E.inMain(s, p)) return null;
    // 1. A Knock Out attack
    const att = B.bestAttack(s, p);
    if (att && att.calc.ko) return attackAction(s, p, att);
    // 2. Energy for the best attack
    const ap = attachPlan(s, p);
    if (ap) return ap;
    // 3. Bench Mosjes
    const m = pl.hand.find((c) => E.def(c).kind === 'mosje' && E.playInfo(s, p, c).ok);
    if (m) return { type: 'bench', uid: m.uid };
    // 4. A Place that helps
    const place = pl.hand.find((c) => E.def(c).kind === 'place' && E.playInfo(s, p, c).ok && placeHelps(s, p, c));
    if (place) return { type: 'place', uid: place.uid };
    // 5. Piecies and abilities
    const pm = B.piecieMove(s, p);
    if (pm) return pm;
    for (const ab of E.abilities(s, p)) {
      if (!ab.ok) continue;
      if (ab.id === 'youri-speedrunner' && pl.deck.length > 6) return { type: 'ability', uid: ab.uid };
      if (ab.key && B.useAbility(s, p, ab)) return { type: 'ability', uid: ab.uid, key: ab.key };
      if (ab.id === 'tuk-healing-spirit') {
        const t = ab.targets.map((u) => E.findMos(s, u).mos).sort((a, b) => b.damage - a.damage)[0];
        return { type: 'ability', uid: ab.uid, target: t.uid };
      }
    }
    // 6. Retreat a Mosje about to be Knocked Out
    const ri = E.retreatInfo(s, p);
    if (ri.ok && pl.active && opp.active && hpLeft(pl.active) <= 30) {
      const t = pl.bench.slice().sort((a, b) => hpLeft(b) - hpLeft(a))[0];
      if (hpLeft(t) > hpLeft(pl.active)) return { type: 'retreat', target: t.uid, pay: B.pickPayment(s, p, ri.cost, 'active') };
    }
    // 7. Attack, else end the turn
    const best = B.bestAttack(s, p);
    if (best) return attackAction(s, p, best);
    return { type: 'endTurn' };
  };

  function attackAction(s, p, x) {
    const opp = s.players[E.other(p)], pl = s.players[p];
    const a = { type: 'attack', index: x.index };
    if (x.needs === 'oppBench' && opp.bench.length) a.target = opp.bench.slice().sort((m, n) => hpLeft(m) - hpLeft(n))[0].uid;
    if (x.needs === 'ownBench' && pl.bench.length) a.target = pl.bench.slice().sort((m, n) => hpLeft(n) - hpLeft(m))[0].uid;
    if (x.needs === 'ownAny') a.target = E.mostHurtFirst(pl)[0].uid;
    return a;
  }

  const TYPE_PLACE = { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative' };
  /* 9 Dec set buttons (sets-abilities.js): when the bot presses them. */
  B.useAbility = function (s, p, ab) {
    const pl = s.players[p];
    if (ab.key === 'dancepad') return pl.deck.length > 6;
    if (ab.key === 'cless-teacher' || ab.key === 'punto-banco') return pl.hand.length >= 4 && pl.deck.length > 6;
    return true;   // Tezloezoe, Lucky Pull, Homeschool: free
  };
  function placeHelps(s, p, c) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    if (!pl.active) return false;
    const t = E.def(pl.active).type;
    if (pl.active.id === 'ming-natural' && !pl.placed) return true;   // Zwoele Ming Power +20
    if (TYPE_PLACE[c.id]) return TYPE_PLACE[c.id] === t;
    if (E.FRIEND_PLACE[c.id]) return E.isFriend(pl.active, E.FRIEND_PLACE[c.id].who);
    const fr = E.GUARD_PLACE[c.id] || E.PLACE_FRIENDS[c.id];   // 9 Dec: Places for a friend
    if (fr) return E.mosjesOf(pl).some((m) => E.isFriend(m, fr));
    if (c.id === 'perron') return pl.active.damage > 0 || !s.place;
    if (c.id === 'arcade') return t === 'Digital' || !s.place;
    if (c.id === 'dooie-boel') return opp.hand.length >= 4 && !s.place;
    if (c.id === 'zo-is-natuur') return pl.bench.some((m) => m.damage > 0) || !s.place;
    return !s.place || pl.bench.some((m) => m.damage > 0);
  }
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
