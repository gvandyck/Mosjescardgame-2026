/* Bench v2 engine: Substances that work over 3 turns (Gandalf, 19 Dec 2026).
   Larry, Stripje Bennies, Grammetje Pieter sit in m.subs (their own slot: not a tool, no limit); Malibu Cola is a tool;
   Dikke Jonko is an Energy. Each card carries left = turns to go. At the start of your turn (after the draw) every one
   on your Mosjes works once (s.flow kind 'tick', one card at a time, dice through E.rollDice so DJ 80/20, Draaitafels-free
   rerolls and Je Weet Niet work like on any dice). After the 3rd time: Larry, Stripje, Grammetje go to the discard pile;
   Malibu Cola at the end of that turn; Dikke Jonko stays as Energy and just stops healing. KO: everything to the discard pile. */
(function (E) {
  'use strict';
  E.SUB_TURNS = 3;
  const log = (s, p, t) => E.log(s, t, { p });
  const left = (c) => (c.left > 1 ? ' (' + (c.left - 1) + ' turns left)' : c.left === 1 ? ' (last turn)' : '');
  const hurt = (s, p, m, n, c) => { if (E.putDamage(s, m, n, p)) log(s, p, E.nm(c) + ': ' + E.nm(m) + ' takes ' + n + ' damage' + left(c) + '.'); };
  const heal = (s, p, m, n, c) => log(s, p, E.nm(c) + ': ' + E.nm(m) + ' heals ' + E.heal(m, n) + left(c) + '.');
  const draw = (s, p, n, c) => log(s, p, E.nm(c) + ': ' + s.players[p].name + ' draws ' + E.draw(s, p, n) + '.');

  /* What each one does per turn. dice: { need, label }; then run(s, p, m, c, f) uses f.dice. */
  const T = E.TICKS = {
    'dikke-jonko': { run(s, p, m, c) {
      if (!E.isFriend(m, ['Gandoe', 'West', 'Michelle', 'Chris', 'Cless'])) return;
      heal(s, p, m, 30 + (E.placeIs(s, 'ronnies-kitchen') ? 30 : 0), c);
    } },
    'malibu-cola': { run(s, p, m, c) { c.onTurn = s.turn; log(s, p, 'Malibu Cola: ' + E.nm(m) + '’s attacks do +30 this turn while it has damage' + left(c) + '.'); } },
    'stripje-bennies': { run(s, p, m, c) { hurt(s, p, m, 10, c); draw(s, p, c.left === E.SUB_TURNS ? 2 : 1, c); } },
    'larry-zegeltje': { dice: { need: 3, label: 'Larry' }, run(s, p, m, c, f) {
      const d = f.dice[0];
      if (d >= 5) { heal(s, p, m, 50, c); draw(s, p, 1, c); } else if (d >= 3) heal(s, p, m, 30, c); else hurt(s, p, m, 10, c);
    } },
    'grammetje-pieter': { dice: { need: 4, label: 'Grammetje Pieter' }, run(s, p, m, c, f) {
      if (E.hits(f)) heal(s, p, m, 40, c); else hurt(s, p, m, 10, c);
    } }
  };

  /* Every ticking card on a Mosje: [{ card, zone }]. */
  E.ticking = (m) => [].concat((m.subs || []).map((c) => ({ c, z: 'subs' })), m.tools.map((c) => ({ c, z: 'tools' })), m.energy.map((c) => ({ c, z: 'energy' })))
    .filter((x) => T[x.c.id] && x.c.left > 0);
  /* The tile badge: most turns to go of the cards working on it (0 = none). */
  E.subsLeft = (m) => E.ticking(m).reduce((n, x) => Math.max(n, x.c.left), 0);

  /* Put a card on a Mosje to work over the next 3 turns. */
  E.putSub = function (s, p, m, card) {
    card.left = E.SUB_TURNS;
    if (!m.subs) m.subs = [];
    m.subs.push(card);
    log(s, p, E.nm(card) + ' goes onto ' + E.nm(m) + ': it works at the start of your next ' + E.SUB_TURNS + ' turns.');
  };

  /* A card leaving play goes to the discard pile as a plain card. */
  E.plain = (c) => { const x = Object.assign({}, c); delete x.left; delete x.onTurn; return x; };

  E.startTicks = function (s, p) {
    const todo = [];
    E.mosjesOf(s.players[p]).forEach((m) => E.ticking(m).forEach((x) => todo.push({ mos: m.uid, uid: x.c.uid })));
    if (todo.length) s.flow = { kind: 'tick', stage: 'next', p, todo, a: {} };
  };

  function find(s, f, it) {
    const x = E.findMos(s, it.mos);
    if (!x || x.p !== f.p) return null;
    const hit = E.ticking(x.mos).find((t) => t.c.uid === it.uid);
    return hit ? { m: x.mos, c: hit.c, z: hit.z } : null;
  }
  function finish(s, f, m, c, z) {
    c.left--;
    if (c.left <= 0 && z === 'subs') {
      m.subs.splice(m.subs.indexOf(c), 1);
      s.players[f.p].discard.push(E.plain(c));
      log(s, f.p, E.nm(c) + ' is used up and goes to the discard pile.');
    }
    if (c.left <= 0 && z === 'energy') delete c.left;
    E.checkKOs(s);
  }

  E.FLOWS = E.FLOWS || {};
  E.FLOWS.tick = {
    next(s, f) {
      for (;;) {
        const it = f.todo.shift();
        if (!it) { s.flow = null; return; }
        const x = find(s, f, it);
        if (!x) continue;
        const t = T[x.c.id];
        f.card = x.c; f.a = { target: x.m.uid }; f.cur = it;
        if (t.dice) { f.stage = 'rolled'; E.rollDice(s, 1, t.dice.need, t.dice.label); return; }
        t.run(s, f.p, x.m, x.c, f);
        finish(s, f, x.m, x.c, x.z);
        if (s.phase === 'over' || s.queue.length) return;
      }
    },
    rolled(s, f) {
      f.stage = 'next';
      const x = find(s, f, f.cur);
      if (!x) return;
      T[x.c.id].run(s, f.p, x.m, x.c, f);
      finish(s, f, x.m, x.c, x.z);
    }
  };

  /* End of your turn: a Malibu Cola that had its last turn goes to the discard pile. */
  E.endTicks = function (s, p) {
    E.mosjesOf(s.players[p]).forEach((m) => {
      m.tools.slice().forEach((c) => {
        if (c.id !== 'malibu-cola' || c.left !== 0) return;
        m.tools.splice(m.tools.indexOf(c), 1);
        s.players[p].discard.push(E.plain(c));
        log(s, p, 'Malibu Cola on ' + E.nm(m) + ' is used up and goes to the discard pile.');
      });
    });
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
