/* Bench v2 bot: one action at a time from a fixed priority list (handoff PROMPT.md; 24 Dec 2026: it finishes its turn before it attacks).
   MosjesBot.next(state, p) → an action object, or null when it has nothing to do. What things are worth: bot-value.js (loads first). Queue answers: bot-answers.js, Piecies: bot-piecies.js. */
(function (B, E) {
  'use strict';

  const hpLeft = (m) => E.hpLeft(m);
  const isMosje = (c) => E.def(c).kind === 'mosje', isEnergy = (c) => E.def(c).kind === 'energy';
  const top = B.top, energyValue = B.energyValue;   // bot-value.js

  const HEALS = { 'kannetje-melk': 30, 'ronald-kip': 60, 'varkenspootjes': 90 };
  /* Elites on the Active: how much more its best attack does this turn (a Knock Out counts as 60 damage more). */
  function elitesGain(s, p, c) {
    const pl = s.players[p], def = s.players[E.other(p)].active, act = Object.assign({}, pl.active, { energy: pl.active.energy.concat([Object.assign({}, c, { all: true })]) });
    const best = (t) => E.attackInfo(t, p).reduce((n, x) => { if (!x.ok || x.calc.noDamage) return n; const o = B.outlook(t, p, t.players[p].active, def, x.index); return Math.max(n, o.dmg + 60 * o.ko); }, 0);
    return best(Object.assign({}, s, { players: s.players.map((x, i) => (i === p ? Object.assign({}, x, { active: act }) : x)) })) - best(s);
  }
  /* The best Energy to attach now, and to whom. A healing Energy waits until it heals or pays for something. */
  function attachPlan(s, p) {
    const pl = s.players[p], moves = [];
    const doomed = pl.active && pl.bench.length && B.inDanger(s, p, pl.active);
    E.mosjesOf(pl).filter((m) => !m.energyAttached).forEach((m) => pl.hand.filter((c) => isEnergy(c) && E.friendFits(m, c)).forEach((c) => {
      const more = energyValue(m, m.energy.concat([c])) - energyValue(m, m.energy), act = m === pl.active;
      let v = more * (act ? 1.3 : 1);
      if (act && doomed && B.power(s, p, m, m.energy.concat([c])) <= B.power(s, p, m)) v *= 0.3;   // it would be lost with him
      const heals = c.id === 'varkenspootjes' && !E.isFriend(m, ['Binti']) ? 0 : HEALS[c.id];
      if (heals) v += Math.min(heals, m.damage) / 2;
      if (heals && m.damage < 20) v -= 3;   // a Basic Energy does the same: keep the healing one
      if (c.id === 'late-night-clicks') v += pl.discard.some((x) => E.def(x).energy === 'basic') ? 15 : -30;   // it brings a Basic Energy back: better later than for nothing
      if (c.id === 'perfect-shot') v += E.shotTargets(s, p).length ? 15 + (E.shotTargets(s, p).some((t) => hpLeft(t) <= E.SHOT_N) ? 60 : 0) : -30;   // it waits for a target
      if (c.id === 'airdrop') v += pl.deck.some(E.isTool) ? 15 : 0;   // it brings a tool
      if (c.id === 'hart-van-goud') { const off = Math.min(E.HART_N, m.damage); v += off / 2 + (m.energy.some((e) => e.id === c.id) ? 0 : act ? E.HART_CUT : E.HART_CUT / 2); if (off < 20 && more <= 0) return; }   // better on a hurt Michelle
      if (c.id === 'elites') { if (!act || !s.players[E.other(p)].active || elitesGain(s, p, c) < 60) return; v += 200; }   // it works for one turn only: it waits until that matters
      if (c.id === 'fles-fireman' && E.isFriend(m, ['Ronald'])) v += act && B.power(s, p, m, m.energy.concat([c])) > 0 ? 40 : 0;
      const waits = (HEALS[c.id] && !(heals && m.damage >= Math.min(heals, 40))) || c.id === 'fles-fireman';
      if (waits && more <= 0 && v < 20) return;
      moves.push({ v: v + (E.def(c).onlyFriend ? 20 : 0) + (act ? 0 : 0.5), a: { type: 'attach', uid: c.uid, target: m.uid } });
    }));
    const best = top(moves, (x) => x.v);
    return best ? best.a : null;
  }

  /* ---- De Bank ---- */
  /* How good a Mosje is as the Active: what it can do, and whether it lives through their next turn. */
  B.asActive = (s, p, m) => B.power(s, p, m) + (B.inDanger(s, p, m) ? 0 : 25) + hpLeft(m) / 10;
  function retreatPlan(s, p) {
    const pl = s.players[p], ri = E.retreatInfo(s, p);
    if (!ri.ok || !s.players[E.other(p)].active) return null;
    /* Free switches (Circuit Zandvoort) don't run out, so the bot stops after 3 in one turn. */
    const price = (m) => (ri.free.indexOf(m.uid) >= 0 ? 0 : ri.cost);
    const ts = pl.bench.filter((m) => ri.targets.indexOf(m.uid) >= 0 && !(ri.free.indexOf(m.uid) >= 0 && pl.switches >= 3));
    if (!ts.length) return null;
    const worth = (m) => B.asActive(s, p, m) - 12 * price(m), t = top(ts, worth);
    return worth(t) - B.asActive(s, p, pl.active) > 15 ? { type: 'retreat', target: t.uid, pay: B.pickPayment(s, p, price(t), 'active') } : null;
  }
  /* Minimap: the same choice, free, so it comes before a retreat you pay for. */
  function mapPlan(s, p) {
    const pl = s.players[p], ab = E.abilities(s, p).find((x) => x.key === 'minimap' && x.ok);
    if (!ab || !s.players[E.other(p)].active) return null;
    const t = top(pl.bench, (m) => B.asActive(s, p, m));
    return B.asActive(s, p, t) - B.asActive(s, p, pl.active) > 15 ? { type: 'ability', uid: ab.uid, key: 'minimap', target: t.uid } : null;
  }
  /* The Mosje in hand to put down first: one whose type the Energy at hand can pay, then the most HP. */
  B.benchValue = function (s, p, c) {
    const pl = s.players[p], sym = { Physical: 'P', Digital: 'D', Creative: 'C' }[E.def(c).type];
    return E.def(c).hp / 10 + (pl.hand.some((e) => isEnergy(e) && E.energySym(e) === sym) ? 6 : 0);
  };

  B.next = function (s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    const ans = B.answer(s, p);
    if (ans) return ans;
    if (!E.inMain(s, p)) return null;
    // 1. An attack that wins the game
    const att = B.bestAttack(s, p);
    if (att && att.calc.ko && (pl.ko.length >= 2 || !opp.bench.length)) return attackAction(s, p, att);
    // 2. Bench Mosjes, then Energy
    const m = top(pl.hand.filter((c) => isMosje(c) && E.playInfo(s, p, c).ok), (c) => B.benchValue(s, p, c));
    if (m) return { type: 'bench', uid: m.uid };
    const ap = attachPlan(s, p);
    if (ap) return ap;
    // 3. A better Active
    const rp = mapPlan(s, p) || retreatPlan(s, p);
    if (rp) return rp;
    // 4. A Place that helps
    const place = top(pl.hand.filter((c) => E.def(c).kind === 'place' && E.playInfo(s, p, c).ok), (c) => B.placeGain(s, p, c));
    if (place && B.placeGain(s, p, place) > 0) return { type: 'place', uid: place.uid };
    // 5. Piecies and abilities
    const pm = B.piecieMove(s, p);
    if (pm) return pm;
    for (const ab of E.abilities(s, p)) {
      if (!ab.ok) continue;
      if (ab.id === 'youri-speedrunner' && pl.deck.length > 6) return { type: 'ability', uid: ab.uid };
      if (ab.key === 'minimap') continue;   // mapPlan above
      if (ab.key === 'place-from-deck') { const pay = B.placeFetch(s, p, ab); if (pay) return { type: 'ability', uid: ab.uid, key: ab.key, pay }; continue; }
      if (B.BANK[ab.key]) { const a = B.bankMove(s, p, ab, att); if (a) return a; continue; }
      if (ab.key && B.useAbility(s, p, ab)) return { type: 'ability', uid: ab.uid, key: ab.key };
      if (ab.id === 'tuk-healing-spirit') return { type: 'ability', uid: ab.uid, target: top(ab.targets, (u) => E.findMos(s, u).mos.damage) };
    }
    // 6. Attack, else end the turn
    if (att && B.attackValue(s, p, att) > -50) return attackAction(s, p, att);
    return { type: 'endTurn' };
  };

  /* Gandoe, The Cloude Wizard: the Energy to discard for a Place from the deck, or null when no Place there is worth it:
     it must gain 20 over the one in play (an Energy is worth about that), and the Active keeps the attack it can pay for. */
  B.placeFetch = function (s, p, ab) {
    const pl = s.players[p], m = E.findMos(s, ab.uid).mos, en = m.energy[E.worstEnergy(m)];
    const best = Math.max.apply(null, pl.deck.filter((c) => E.def(c).kind === 'place').map((c) => B.placeGain(s, p, c)).concat(-1));
    if (best < 20) return null;
    const left = m.energy.filter((e) => e !== en), att = m === pl.active && B.bestAttack(s, p);
    return att && !E.canPayAttack(left, att.atk.cost) ? null : [en.uid];
  };

  function attackAction(s, p, x) {
    const opp = s.players[E.other(p)], pl = s.players[p];
    const a = { type: 'attack', index: x.index };
    if (x.needs === 'oppBench' && opp.bench.length) a.target = top(opp.bench, (m) => -hpLeft(m)).uid;
    if (x.needs === 'ownBench' && pl.bench.length) a.target = top(pl.bench, (m) => (B.wantsPay(s, p, m) ? 200 : 0) + hpLeft(m)).uid;
    if (x.needs === 'ownAny') a.target = E.mostHurtFirst(pl)[0].uid;
    return a;
  }

  const TYPE_PLACE = { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative' };
  /* 9 Dec set buttons (sets-abilities.js): when the bot presses them. */
  B.useAbility = function (s, p, ab) {
    const pl = s.players[p];
    if (['dancepad', 'dikke-beat-maken'].indexOf(ab.key) >= 0) return pl.deck.length > 6;
    if (ab.key === 'cless-teacher' || ab.key === 'punto-banco') return pl.hand.length >= 4 && pl.deck.length > 6;
    return true;   // Homeschool: free
  };
  /* What a Place does for one player, in damage. */
  function placeFor(s, pl, id) {
    const all = E.mosjesOf(pl), a = pl.active;
    const per = (test, n) => all.reduce((v, m) => v + (test(m) ? (m === a ? n : n / 5) : 0), 0);
    const fp = E.FRIEND_PLACE[id];
    if (TYPE_PLACE[id]) return per((m) => E.def(m).type === TYPE_PLACE[id], E.TYPE_PLACE_N);
    if (id === 'terras-aad') return all.reduce((v, m) => v + (E.isFriend(m, ['Aad']) ? 20 * Math.max(1, m.tools.length) * (m === a ? 1 : 0.2) : 0), 0);
    if (E.RAID.maps[id]) return E.canRaid(a, id) && hpLeft(a) > E.RAID.damage ? 30 : 0;
    /* De Box also saves a Gandoe an Energy a turn, as Autoclicker. */
    if (fp) return per((m) => E.isFriend(m, fp.who), fp.n) + (id === 'de-box' ? per((m) => E.isFriend(m, ['Gandoe']) && E.dropsEnergy(m), 35) : 0);
    if (E.GUARD_PLACE[id]) return per((m) => E.isFriend(m, E.GUARD_PLACE[id]), E.GUARD_N);
    if (E.PLACE_FRIENDS[id]) return all.some((m) => E.isFriend(m, E.PLACE_FRIENDS[id])) ? 12 : 0;
    if (id === 'bank-chilling') return pl.bench.reduce((v, m) => v + Math.min(30, m.damage) * 0.6, 0);
    if (id === 'perron') return a ? Math.min(30, a.damage) * 0.7 : 0;
    if (id === 'arcade') return a && E.def(a).type === 'Digital' ? 8 : 0;
    return 0;
  }
  /* What playing Place c gains over the Place in play: the good it does you, minus the good it does them. */
  B.placeGain = function (s, p, c) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    const net = (id) => placeFor(s, pl, id) - placeFor(s, opp, id);
    let v = net(c.id) - (s.place ? net(s.place.id) : 0);
    if (c.id === 'dooie-boel' && opp.hand.length >= 4 && !pl.hand.some((x) => E.def(x).kind === 'snelle')) v += 5;
    if (!pl.placed && pl.active && pl.active.id === 'ming-natural' && E.canPayAttack(pl.active.energy, E.def(pl.active).attacks[1].cost)) v += 40;   // Zwoele Ming Power
    E.mosjesOf(pl).forEach((m) => { if (m.id === 'alyssa-fissa-fissa') v += Math.min(30, m.damage) * 0.7; });   // Fissa Fissa!
    return v;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
