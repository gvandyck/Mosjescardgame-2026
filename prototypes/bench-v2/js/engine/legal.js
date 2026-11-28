/* Bench v2 engine: what is legal right now. The UI and the bot only ever offer what these return. */
(function (E) {
  'use strict';

  /* Who has to act: the head of the queue (choose Active, promote, react), else the current player. */
  E.actor = (s) => (s.queue.length ? s.queue[0].player : s.current);
  E.inMain = (s, p) => s.phase === 'main' && !s.queue.length && s.current === p;

  E.toolLimit = (m) => (m.id === 'jeffrey-strongman' ? 3 : 2);

  /* Info for playing a hand card. { ok, reason, cost, kind, targets, targetSide, energyFromHand } */
  E.playInfo = function (s, p, inst) {
    const pl = s.players[p], d = E.def(inst), opp = s.players[E.other(p)];
    const no = (reason) => ({ ok: false, reason });
    if (!E.inMain(s, p)) return no('Not your turn');
    if (d.kind === 'mosje') return pl.bench.length < 3 ? { ok: true, kind: 'bench' } : no('Your Bench is full');
    if (d.kind === 'energy') {
      if (pl.attached) return no('You already attached Energy this turn');
      return { ok: true, kind: 'attach', targetSide: 'own', targets: E.mosjesOf(pl).map((m) => m.uid) };
    }
    if (d.kind === 'place') {
      if (s.place && s.place.id === d.id) return no(d.name + ' is already the Place');
      return { ok: true, kind: 'place' };
    }
    if (d.kind === 'snelle') return no('Snelle are played on your opponent’s turn');
    const cost = d.cost || 0;
    if (E.energyCount(pl) < cost) return no('Needs ' + cost + ' attached Energy to discard');
    const res = { ok: true, kind: 'piecie', cost, targetSide: 'own', targets: null };
    switch (d.id) {
      case 'te-hard-gaan':
        if (!pl.active) return no('No Active');
        res.targets = null; break;
      case 'kleine-taks':
        if (!opp.bench.length) return no('Your opponent has no Benched Mosjes');
        res.targetSide = 'opp'; res.targets = opp.bench.map((m) => m.uid); break;
      case 'rebouleh': {
        const basics = pl.hand.filter((c) => E.def(c).kind === 'energy' && E.def(c).energy === 'basic');
        if (!basics.length) return no('Needs a Basic Energy in your hand');
        if (!pl.bench.length) return no('Needs a Benched Mosje');
        res.targets = pl.bench.map((m) => m.uid); res.energyFromHand = basics.map((c) => c.uid); break;
      }
      case 'kan-het':
        res.targets = E.mosjesOf(pl).map((m) => m.uid); break;
      case 'bowie-stormey': {
        const ok = E.mosjesOf(pl).filter((m) => m.tools.length < E.toolLimit(m));
        if (!ok.length) return no('No Mosje has room for a tool');
        res.targets = ok.map((m) => m.uid); break;
      }
      default: return no('Unknown card');
    }
    return res;
  };

  /* The Active's attacks with legality and a damage preview. */
  E.attackInfo = function (s, p) {
    const pl = s.players[p], opp = s.players[E.other(p)];
    if (!pl.active) return [];
    const d = E.def(pl.active);
    return d.attacks.map((atk, index) => {
      let reason = '';
      if (!E.inMain(s, p)) reason = 'Not your turn';
      else if (s.turn === 1) reason = 'The first player can’t attack on turn 1';
      else if (!opp.active) reason = 'No opponent Active';
      else if (!E.canPayAttack(pl.active.energy, atk.cost)) reason = 'Not enough Energy attached';
      const calc = opp.active ? E.calcAttack(s, pl.active, opp.active, index) : null;
      const needs = atk.name === 'Binti Brandt' ? 'oppBench' : atk.name === 'Aloha Tech Support' ? 'ownBench' : null;
      return { index, atk, ok: !reason, reason, calc, needs };
    });
  };

  E.retreatInfo = function (s, p) {
    const pl = s.players[p], m = pl.active;
    const no = (reason) => ({ ok: false, reason });
    if (!E.inMain(s, p)) return no('Not your turn');
    if (!m) return no('No Active');
    if (pl.retreated) return no('You already retreated this turn');
    if (!pl.bench.length) return no('Nobody on your Bench');
    if (m.cantRetreatOn === s.turn) return no(E.nm(m) + ' can’t retreat this turn');
    let cost = E.def(m).retreat;
    const arcade = s.place && s.place.id === 'arcade' && E.def(m).type === 'Digital' && !pl.arcadeUsed && cost > 0;
    if (arcade) cost = 0;
    if (m.energy.length < cost) return no('Needs ' + cost + ' Energy on ' + E.nm(m));
    return { ok: true, cost, arcade, targets: pl.bench.map((b) => b.uid) };
  };

  /* Youri's Bench ability. */
  E.abilityInfo = function (s, p) {
    const pl = s.players[p];
    const youri = pl.bench.find((m) => m.id === 'youri-speedrunner');
    if (!youri) return null;
    if (!E.inMain(s, p)) return { ok: false, uid: youri.uid, reason: 'Not your turn' };
    if (pl.abilityUsed) return { ok: false, uid: youri.uid, reason: 'Already used this turn' };
    return { ok: true, uid: youri.uid };
  };

  /* Can player p react right now (head of queue is their react)? */
  E.reactInfo = function (s) {
    const q = s.queue[0];
    if (!q || q.type !== 'react') return null;
    const pl = s.players[q.player];
    const id = q.kind === 'protector' ? 'the-protector' : 'ff-haaltje-nemen';
    const card = pl.hand.find((c) => c.id === id);
    return { player: q.player, kind: q.kind, card, cost: E.def(id).cost || 0 };
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
