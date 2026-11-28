/* Bench v2 engine: new game, turn start and turn end. RULES.md §3, §4. */
(function (E) {
  'use strict';

  function buildDeck(p) {
    const cards = [];
    E.deck.cards.forEach((c) => {
      for (let i = 0; i < c.copies; i++) cards.push({ uid: 'p' + p + '-' + cards.length, id: c.id });
    });
    return cards;
  }
  const hasMosje = (hand) => hand.some((c) => E.def(c).kind === 'mosje');

  function newPlayer(p, name) {
    return { name, deck: buildDeck(p), hand: [], discard: [], active: null, bench: [], ko: [],
      attached: false, retreated: false, abilityUsed: false, arcadeUsed: false, mulligans: 0 };
  }

  /* opts: { seed, names: [a, b], turnLimit (0 = off) } */
  E.newGame = function (opts) {
    const seed = opts.seed === undefined || opts.seed === '' ? String(Date.now() % 100000) : String(opts.seed);
    const names = opts.names || ['Speler 1', 'Speler 2'];
    const s = { v: 1, seed, rng: E.seedFrom(seed), turn: 0, current: 0, first: 0, phase: 'setup',
      players: [newPlayer(0, names[0]), newPlayer(1, names[1])], place: null, queue: [], afterQueue: null,
      pendingAttack: null, winner: null, reason: '', log: [], turnLimit: opts.turnLimit || 0, startedAt: Date.now() };
    s.players.forEach((pl, p) => {
      E.shuffle(s, pl.deck);
      for (;;) {
        E.draw(s, p, 7);
        if (hasMosje(pl.hand)) break;
        pl.mulligans++;
        E.log(s, pl.name + ' has no Mosje: shows the hand and redraws.', { p });
        pl.deck.push(...pl.hand.splice(0));
        E.shuffle(s, pl.deck);
      }
    });
    s.players.forEach((pl, p) => {
      const extra = s.players[E.other(p)].mulligans;
      if (extra) { E.draw(s, p, extra); E.log(s, pl.name + ' draws ' + extra + ' extra (opponent redrew).', { p }); }
    });
    s.first = E.die(s) <= 3 ? 0 : 1;
    E.log(s, 'Coin flip: ' + s.players[s.first].name + ' goes first.', { p: s.first, big: true });
    s.queue = [{ type: 'chooseActive', player: s.first }, { type: 'chooseActive', player: E.other(s.first) }];
    return s;
  };

  E.startTurn = function (s, p) {
    s.current = p;
    s.turn++;
    s.phase = 'main';
    const pl = s.players[p];
    pl.attached = false; pl.retreated = false; pl.abilityUsed = false; pl.arcadeUsed = false;
    E.mosjesOf(pl).forEach((m) => { m.movedUp = false; m.boost = 0; });
    if (s.turnLimit && s.turn > s.turnLimit * 2) {
      s.phase = 'over'; s.winner = null; s.reason = 'Turn limit reached (' + s.turnLimit + ' each).';
      E.log(s, s.reason, { big: true });
      return;
    }
    E.log(s, 'Turn ' + s.turn + ': ' + pl.name, { p, big: true });
    E.draw(s, p, 1);
  };

  E.finishTurn = function (s) {
    const p = s.current;
    if (s.place && s.place.id === 'bank-chilling') {
      s.players.forEach((pl, q) => pl.bench.forEach((m) => {
        if (m.damage > 0) { m.damage = Math.max(0, m.damage - 10); E.log(s, 'Bank Chilling: ' + E.nm(m) + ' heals 10.', { p: q }); }
      }));
    }
    E.mosjesOf(s.players[p]).forEach((m) => { m.boost = 0; });
    s.afterQueue = null;
    E.startTurn(s, E.other(p));
  };

  /* Put a Mosje card into play. */
  E.toPlay = (inst) => ({ uid: inst.uid, id: inst.id, damage: 0, energy: [], tools: [], boost: 0, movedUp: false, cantRetreatOn: -1 });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
