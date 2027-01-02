/* Bench v2 engine: the reducer. E.apply(state, action) returns a NEW state; the old one is untouched.
   Throws an Error for illegal actions (the UI never offers them). */
(function (E) {
  'use strict';
  const H = {};

  /* onSwitch (optional): called with the board just before an attack ends the turn. */
  E.apply = (state, action, onSwitch) => E.applyTo(E.clone(state), action, onSwitch);
  /* The same on the board itself, no copy. Only for a board nobody else holds: the bot's try-outs (js/bot-think.js). */
  E.applyTo = function (s, action, onSwitch) {
    if (s.phase === 'over') throw new Error('The game is over');
    const fn = H[action.type];
    if (!fn) throw new Error('Unknown action ' + action.type);
    fn(s, action);
    settle(s, onSwitch);
    return s;
  };

  /* The board just before the turn ends after an attack: no end-of-turn effects and no draw yet. A copy, only for showing
     it (js/ui/turn-hold.js). The queue entry keeps every button off, as during any other wait. */
  function beforeSwitch(s) {
    const c = E.clone(s);
    c.queue = [{ type: 'turnSwitch', player: c.current }];
    return c;
  }

  /* After an action: once the queue is empty, finish what was waiting (setup → first turn, attack → end turn). */
  function settle(s, onSwitch) {
    for (let guard = 0; guard < 200; guard++) {
      if (s.phase === 'over' || s.queue.length) return;
      if (s.flow) { E.advance(s); continue; }
      if (s.phase === 'setup') { E.startTurn(s, s.first); continue; }   // continue: a new turn may start a flow (substance-ticks.js)
      if (s.afterQueue === 'endTurn') { if (onSwitch) onSwitch(beforeSwitch(s)); E.finishTurn(s); continue; }
      return;
    }
    throw new Error('The game got stuck in a loop');
  }

  function head(s, type, p) {
    const q = s.queue[0];
    if (!q || q.type !== type || (p !== undefined && q.player !== p)) throw new Error('Not waiting for ' + type);
    return q;
  }
  function mainOnly(s) { if (s.phase !== 'main' || s.queue.length || s.flow) throw new Error('Not in the main phase'); return s.current; }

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
    if (i < 0) throw new Error('Pick a Mosje on de Bank');
    pl.active = pl.bench.splice(i, 1)[0];
    pl.active.movedUp = true;
    E.log(s, pl.name + ' moves ' + E.nm(pl.active) + ' up to Active.', { p: q.player });
    s.queue.shift();
    E.movedUp(s, q.player, pl.active);
  };

  H.attach = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'attach') throw new Error(info ? info.reason : 'No such card');
    const f = E.findMos(s, a.target);
    if (!f || f.p !== p || info.targets.indexOf(a.target) < 0) throw new Error('Attach to one of your Mosjes' + (E.def(inst).onlyFriend ? ' that is ' + E.aFriend(E.def(inst).onlyFriend[0]) : ''));
    f.mos.energy.push(E.takeFromHand(pl, a.uid));
    f.mos.energyAttached = true;
    E.log(s, pl.name + ' attaches ' + E.nm(inst) + ' to ' + E.nm(f.mos) + '.', { p });
    E.useDose(s, p, inst);
    E.specialOnAttach(s, p, inst, f.mos);
  };

  H.bench = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'bench') throw new Error(info ? info.reason : 'No such card');
    pl.bench.push(E.toPlay(E.takeFromHand(pl, a.uid)));
    E.log(s, pl.name + ' puts ' + E.full(inst) + ' on de Bank.', { p });
  };

  H.place = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'place') throw new Error(info ? info.reason : 'No such card');
    E.FX.putPlace(s, p, E.takeFromHand(pl, a.uid), !!info.clears);
  };

  H.play = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const inst = E.handCard(pl, a.uid);
    const info = inst && E.playInfo(s, p, inst);
    if (!info || !info.ok || info.kind !== 'piecie') throw new Error(info ? info.reason : 'No such card');
    if (info.targets && info.targets.indexOf(a.target) < 0) throw new Error('Pick a legal target');
    if (info.energyFromHand && info.energyFromHand.indexOf(a.energyUid) < 0) throw new Error('Pick a Basic Energy from your hand');
    const toss = E.tossPick(pl, inst, a.toss);
    E.pay(s, p, a.pay, info.costs ? info.costs[a.target] : info.cost, 'all');
    E.toss(s, p, inst, toss);
    pl.piecesPlayed = (pl.piecesPlayed || 0) + 1;   // Jisca's Crescendo
    const card = E.takeFromHand(pl, a.uid);
    E.log(s, pl.name + ' plays ' + E.nm(card) + '.', { p });
    E.useDose(s, p, card);
    E.startPiecie(s, p, card, a);
  };

  H.retreat = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const info = E.retreatInfo(s, p);
    if (!info.ok) throw new Error(info.reason);
    if (info.targets.indexOf(a.target) < 0) throw new Error('Pick a Mosje on de Bank');
    const free = info.free.indexOf(a.target) >= 0;   // Circuit Zandvoort
    if (!free) E.pay(s, p, a.pay, info.cost, 'active');
    if (info.arcade) pl.arcadeUsed = true;
    const old = E.swapActive(pl, a.target);
    if (free) pl.switches = (pl.switches || 0) + 1; else pl.retreated = true;
    E.log(s, pl.name + ' retreats ' + E.nm(old) + ' and moves ' + E.nm(pl.active) + ' up' + (info.arcade ? ' (free at the Arcade).' : free ? ' (free at Circuit Zandvoort).' : '.'), { p });
    E.movedUp(s, p, pl.active);
  };

  /* a: { uid (the Mosje; default Youri), key (9 Dec set abilities: sets-abilities.js), target (Tuk: one of your Mosjes) } */
  H.ability = function (s, a) {
    const p = mainOnly(s), pl = s.players[p];
    const list = E.abilities(s, p);
    const info = a.key ? list.find((x) => x.key === a.key && (!a.uid || x.uid === a.uid)) : a.uid ? list.find((x) => x.uid === a.uid) : list.find((x) => x.id === 'youri-speedrunner');
    if (!info || !info.ok) throw new Error(info ? info.reason : 'No ability');
    if (info.key) { E.ABILITY_RUN[info.key](s, p, info, a); return; }
    if (info.id === 'youri-speedrunner') {
      pl.abilityUsed = true;
      E.draw(s, p, 1);
      E.log(s, 'Youri (de Bank): ' + pl.name + ' draws 1.', { p });
      return;
    }
    const t = info.targets.indexOf(a.target) >= 0 ? a.target : info.targets[0];
    E.startTukHeal(s, p, info.uid, t);
  };

  H.attack = function (s, a) { E.declareAttack(s, a); };
  H.respond = function (s, a) { E.respond(s, a); };
  H.reroll = function (s, a) { E.reroll(s, a); };
  H.double = function (s, a) { head(s, 'double'); E.double(s, a); };
  H.choose = function (s, a) { E.choose(s, a); };

  H.endTurn = function (s) {
    mainOnly(s);
    E.log(s, s.players[s.current].name + ' ends the turn.', { p: s.current });
    E.finishTurn(s);
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
