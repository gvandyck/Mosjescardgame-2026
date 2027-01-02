/* Bench v2 engine: what is legal right now. The UI and the bot only ever offer what these return. */
(function (E) {
  'use strict';

  /* Who has to act: the head of the queue (choose Active, promote, react, choose, reroll, double), else the current player. */
  E.actor = (s) => (s.queue.length ? s.queue[0].player : s.current);
  E.inMain = (s, p) => s.phase === 'main' && !s.queue.length && !s.flow && s.current === p;
  /* Why p can't act now (19 Dec 2026: "Not your turn" showed on your own turn while a reroll pop-up was open). */
  E.notMain = (s, p) => (s.phase !== 'main' || s.current !== p ? 'Not your turn'
    : s.queue[0] && s.queue[0].player !== p ? 'Waiting for ' + s.players[s.queue[0].player].name : 'Finish the pop-up first');

  E.toolLimit = () => 2;   // Jeffrey, The Strongman held 3 until 2 Jan 2027
  /* Can this tool go onto this Mosje? Max 2 tools, max 1 Pet (RULES.md §8); a tool with onlyType (Yoke & Pedals: Digital) only on that type. */
  E.toolFits = (m, tool) => m.tools.length < E.toolLimit(m) && !(E.isPet(tool) && m.tools.some(E.isPet))
    && (!E.def(tool).onlyType || E.def(m).type === E.def(tool).onlyType) && E.friendFits(m, tool);
  /* Lichten Aan! (2 Jan 2027): how many of player p's turns without attacks are left, the one going on included. 0 = the lights are off.
     It is on the player, so a retreat doesn't help. */
  E.lightsLeft = (s, p) => (s.lasting || []).reduce((n, l) => (l.id === 'lichten-aan' && l.owner !== p && l.until >= s.turn ? Math.max(n, Math.floor((l.until - s.turn) / 2) + 1) : n), 0);
  E.placeLocked = (s) => (s.lasting || []).some((l) => l.id === 'shhh-popo');

  /* PLACE_CLEAR: with Ming, The Natural as your Active, the Place you play also destroys your opponent's. Otherwise you
     only ever replace your own: "you may replace your OWN place cards. not an enermys." (Gandalf, 2 Jan 2027) */
  E.clearsPlace = (s, p) => !!s.players[p].active && s.players[p].active.id === 'ming-natural';

  /* Info for playing a hand card. { ok, reason, cost, kind, targets, targetSide, energyFromHand,
     discard + discardFrom: how many cards from your hand it costs too, and the uids that can go (costs.js) } */
  E.playInfo = function (s, p, inst) {
    const pl = s.players[p], d = E.def(inst);
    const no = (reason) => ({ ok: false, reason });
    if (!E.inMain(s, p)) return no(E.notMain(s, p));
    if (d.kind === 'mosje') return pl.bench.length < 3 ? { ok: true, kind: 'bench' } : no('De Bank is full');
    if (d.kind === 'energy') {
      const fits = E.mosjesOf(pl).filter((m) => !m.energyAttached && E.friendFits(m, inst));   // 9 Dec: "Attach only to a Gandoe."
      if (!fits.length) return no(E.mosjesOf(pl).some((m) => !m.energyAttached) ? 'Attach only to ' + E.onlyName(d) : 'Every Mosje already has Energy this turn');
      return { ok: true, kind: 'attach', targetSide: 'own', targets: fits.map((m) => m.uid) };
    }
    if (d.kind === 'place') {
      if (E.placeLocked(s)) return no('Shhh, popo komt!: nobody can play a Place right now');
      if (pl.placed) return no('You already played a Place this turn');
      const own = E.placeOf(s, p), theirs = E.clearsPlace(s, p) && E.placeOf(s, E.other(p)), res = { ok: true, kind: 'place' };
      if (own) res.over = E.nm(own);
      if (theirs) res.clears = E.nm(theirs);
      return res;
    }
    if (d.kind === 'snelle') return no('Snelle are played on your opponent’s turn');
    const missing = E.playWithMissing(pl, inst);
    if (missing) return no(missing);
    const cost = E.isTool(inst) ? E.toolMinCost(s, p, inst) : (d.cost || 0) * E.doseN(pl, inst);
    if (E.energyCount(pl) < cost) return no('Needs ' + cost + ' attached Energy to discard');
    if (!E.canToss(pl, inst)) return no(E.discardCost(inst, pl) > 1 ? 'Needs ' + E.discardCost(inst, pl) + ' other cards in your hand to discard' : 'Needs another card in your hand to discard');
    const res = { ok: true, kind: 'piecie', cost, targetSide: 'own', targets: null };
    if (E.discardCost(inst)) { res.discard = E.discardCost(inst, pl); res.discardFrom = E.tossOptions(pl, inst).map((c) => c.uid); }
    const card = E.PIECIES[d.id];
    if (!card) return no('Unknown card');
    const why = card.check(s, p, res, inst);
    return why ? no(why) : res;
  };

  /* Which attack needs a target: oppBench = one of theirs on de Bank, ownBench = one of yours on de Bank,
     ownAny = any of your Mosjes, the attacker too (the heal attacks, Gandalf 20 Dec). */
  const NEEDS = { 'Aloha Tech Support': 'ownBench', 'Butter Landing': 'ownAny' };

  /* The Active's attacks with legality and a damage preview. */
  E.attackInfo = function (s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    if (!pl.active) return [];
    const d = E.def(pl.active);
    return d.attacks.map((atk, index) => {
      let reason = '';
      if (!E.inMain(s, p)) reason = E.notMain(s, p);
      else if (s.turn === 1) reason = 'The first player can’t attack on turn 1';
      else if (!opp.active) reason = 'No opponent Active';
      else if (s.current === p && E.lightsLeft(s, p)) reason = 'Lichten Aan!: can’t attack this turn';
      else if (pl.active.crashOn === s.turn) reason = 'Sugar crash (Redbouleh): can’t attack this turn';
      else if (pl.active.tiredOn === s.turn) reason = 'Tikker: can’t attack this turn';
      else if (pl.active.pizzaOn === s.turn) reason = 'Texas Pizza: can’t attack this turn';
      else if (pl.active.oleOn === s.turn) reason = (pl.active.oleFrom || '¡Olé!') + ': can’t attack this turn';
      else if (pl.active.platesOn === s.turn) reason = 'Jeffrey’s Plates: can’t attack the turn they go on';
      else if (pl.active.lock && pl.active.lock.name === atk.name && pl.active.lock.turn === s.turn) reason = 'Can’t use ' + atk.name + ' this turn';
      else if (!E.canPayAttack(pl.active.energy, atk.cost)) reason = 'Not enough Energy attached';
      const calc = opp.active ? E.calcAttack(s, pl.active, opp.active, index) : null;
      const needs = NEEDS[atk.name] || (E.BENCH_HIT[atk.name] || E.needsRugbybal(s, p, pl.active) ? 'oppBench' : null);
      return { index, atk, ok: !reason, reason, calc, needs };
    });
  };

  /* Retreat cost with Hawaiishirt (−1; a Coert's is 0) and the Arcade (a Digital Mosje free once per turn). */
  E.retreatCost = function (m) {
    let cost = E.def(m).retreat;
    if (m.tools.some((t) => t.id === 'hawaiishirt')) cost = E.isFriend(m, ['Coert']) ? 0 : Math.max(0, cost - 1);
    return E.setRetreat(m, cost);
  };
  /* { ok, reason, cost (of a normal retreat), arcade, targets, free, circuit }. free: the Mosjes on de Bank that switch in at no cost
     and not as your retreat: Circuit Zandvoort, when they or the Active are a West (Gandalf, 24 Dec 2026). */
  E.retreatInfo = function (s, p) {
    const pl = s.players[p], m = pl.active;
    const no = (reason) => ({ ok: false, reason });
    if (!E.inMain(s, p)) return no(E.notMain(s, p));
    if (!m) return no('No Active');
    const west = (x) => E.isFriend(x, ['West']);
    const free = E.placeIs(s, 'circuit-zandvoort', p) ? pl.bench.filter((b) => west(m) || west(b)).map((b) => b.uid) : [];
    const some = (reason) => (free.length ? { ok: true, cost: 0, targets: free, free, circuit: true } : no(reason));
    if (free.length && free.length === pl.bench.length) return some();
    if (pl.retreated) return some('You already retreated this turn');
    if (!pl.bench.length) return no('Nobody on de Bank');
    if (m.cantRetreatOn === s.turn) return some(E.nm(m) + ' can’t retreat this turn');
    let cost = E.retreatCost(m);
    const arcade = E.placeIs(s, 'arcade', p) && E.def(m).type === 'Digital' && !pl.arcadeUsed && cost > 0;
    if (arcade) cost = 0;
    if (E.energyOn(m) < cost) return some('Needs ' + cost + ' Energy on ' + E.nm(m));
    return { ok: true, cost, arcade, targets: pl.bench.map((b) => b.uid), free, circuit: free.length > 0 };
  };

  E.YOURI_HAND = 4;   // Youri draws only with this many cards in hand, or fewer (Gandalf, 2 Jan 2027)
  /* Abilities you can press: Youri (on your Bench, draw 1, once per turn) and Tuk (roll to heal one of your Mosjes, once per turn per Tuk, also from de Bank). */
  E.abilities = function (s, p) {
    const pl = s.players[p], out = [];
    const main = E.inMain(s, p);
    pl.bench.filter((m) => m.id === 'youri-speedrunner').slice(0, 1).forEach((m) => {
      const reason = !main ? E.notMain(s, p) : pl.abilityUsed ? 'Already used this turn' : pl.hand.length > E.YOURI_HAND ? 'Only with ' + E.YOURI_HAND + ' or fewer cards in your hand' : '';
      out.push({ uid: m.uid, id: m.id, ok: !reason, reason, label: 'Use ability: draw 1' });
    });
    E.mosjesOf(pl).filter((m) => m.id === 'tuk-healing-spirit').forEach((m) => {
      const hurt = E.mosjesOf(pl).filter((x) => x.damage > 0).map((x) => x.uid);
      const reason = !main ? E.notMain(s, p) : m.abilityOn === s.turn ? 'Already used this turn' : !hurt.length ? 'None of your Mosjes has damage' : '';
      out.push({ uid: m.uid, id: m.id, ok: !reason, reason, label: 'Use ability: Kattenknuffel', short: 'Kattenknuffel', targets: hurt });
    });
    return E.moreAbilities ? out.concat(E.moreAbilities(s, p, main)) : out;
  };
  /* Youri's ability (older callers). */
  E.abilityInfo = (s, p) => E.abilities(s, p).find((a) => a.id === 'youri-speedrunner') || null;
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
