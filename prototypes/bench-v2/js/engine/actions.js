/* Bench v2 engine: the reducer. E.apply(state, action) returns a NEW state; the old one is untouched.
   Throws an Error for illegal actions (the UI never offers them). */
(function (E) {
  'use strict';
  const H = {};

  E.apply = function (state, action) {
    const s = E.clone(state);
    if (s.phase === 'over') throw new Error('The game is over');
    const fn = H[action.type];
    if (!fn) throw new Error('Unknown action ' + action.type);
    fn(s, action);
    settle(s);
    return s;
  };

  /* After an action: once the queue is empty, finish what was waiting (setup → first turn, attack → end turn). */
  function settle(s) {
    if (s.phase === 'over' || s.queue.length) return;
    if (s.phase === 'setup') { E.startTurn(s, s.first); return; }
    if (s.afterQueue === 'endTurn') E.finishTurn(s);
  }

  function head(s, type, p) {
    const q = s.queue[0];
    if (!q || q.type !== type || (p !== undefined && q.player !== p)) throw new Error('Not waiting for ' + type);
    return q;
  }
  function mainOnly(s) { if (s.phase !== 'main' || s.queue.length) throw new Error('Not in the main phase'); return s.current; }

  H.chooseActive = function (s, a) {
    const q = head(s, 'chooseActive');
    const pl = s.players[q.player];
    const inst = E.handCard(pl, a.uid);
    if (!inst || E.def(inst).kind !== 'mosje') throw new Error('Pick a Mosje from your hand');
    pl.active = E.toPlay(E.takeFromHand(pl, a.uid));
    E.log(s, pl.name + ' starts with ' + E.full(inst) + ' as Active.', { p: q.player });
    s.queue.shift();
  };

  H.promote = function (s, a) {
    const q = head(s, 'promote');
    const pl = s.players[q.player];
    const i = pl.bench.findIndex((m) => m.uid === a.uid);
    if (i < 0) throw new Error('Pick a Benched Mosje');
    pl.active = pl.bench.splice(i, 1)[0];
    pl.active.movedUp = true;
    E.log(s, pl.name + ' moves ' + E.nm(pl.active) + ' up to Active.', { p: q.player });
    s.queue.shift();
  };

  H.attach = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'attach') throw new Error(info ? info.reason : 'No such card');
    const f = E.findMos(s, a.target);
    if (!f || f.p !== p) throw new Error('Attach to one of your Mosjes');
    f.mos.energy.push(E.takeFromHand(pl, a.uid));
    pl.attached = true;
    E.log(s, pl.name + ' attaches ' + E.nm(inst) + ' to ' + E.nm(f.mos) + '.', { p });
    E.specialOnAttach(s, p, inst, f.mos);
  };

  H.bench = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'bench') throw new Error(info ? info.reason : 'No such card');
    pl.bench.push(E.toPlay(E.takeFromHand(pl, a.uid)));
    E.log(s, pl.name + ' puts ' + E.full(inst) + ' on the Bench.', { p });
  };

  H.place = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'place') throw new Error(info ? info.reason : 'No such card');
    if (s.place) s.players[s.place.owner].discard.push({ uid: s.place.uid, id: s.place.id });
    const c = E.takeFromHand(pl, a.uid);
    s.place = { uid: c.uid, id: c.id, owner: p };
    E.log(s, pl.name + ' plays the Place ' + E.nm(c) + '.', { p });
  };

  H.play = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'piecie') throw new Error(info ? info.reason : 'No such card');
    if (info.targets && info.targets.indexOf(a.target) < 0) throw new Error('Pick a legal target');
    if (info.energyFromHand && info.energyFromHand.indexOf(a.energyUid) < 0) throw new Error('Pick a Basic Energy from your hand');
    E.pay(s, p, a.pay, info.cost, 'all');
    const card = E.takeFromHand(pl, a.uid);
    E.log(s, pl.name + ' plays ' + E.nm(card) + '.', { p });
    const keep = E.piecieEffect(s, p, card, a);
    if (!keep) pl.discard.push(card);
    E.checkKOs(s);
  };

  H.retreat = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const info = E.retreatInfo(s, p);
    if (!info.ok) throw new Error(info.reason);
    const i = pl.bench.findIndex((m) => m.uid === a.target);
    if (i < 0) throw new Error('Pick a Benched Mosje');
    E.pay(s, p, a.pay, info.cost, 'active');
    if (info.arcade) pl.arcadeUsed = true;
    const old = pl.active;
    pl.active = pl.bench[i];
    pl.bench[i] = old;
    pl.active.movedUp = true;
    pl.retreated = true;
    E.log(s, pl.name + ' retreats ' + E.nm(old) + ' and moves ' + E.nm(pl.active) + ' up' + (info.arcade ? ' (free at the Arcade).' : '.'), { p });
  };

  H.ability = function (s) {
    const p = mainOnly(s), pl = s.players[p];
    const info = E.abilityInfo(s, p);
    if (!info || !info.ok) throw new Error(info ? info.reason : 'No ability');
    pl.abilityUsed = true;
    E.draw(s, p, 1);
    E.log(s, 'Youri (Bench): ' + pl.name + ' draws 1.', { p });
  };

  H.attack = function (s, a) { E.declareAttack(s, a); };
  H.respond = function (s, a) { E.respond(s, a); };

  H.endTurn = function (s) {
    mainOnly(s);
    E.log(s, s.players[s.current].name + ' ends the turn.', { p: s.current });
    E.finishTurn(s);
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
