/* Bench v2 bot: a combo from the guide (bot-combos.js) as moves on this board. MosjesBot.lines(state, p) → [{ combo, a: the first
   move, rest: the steps after it }]; MosjesBot.stepMove(state, p, step) → the action for it now, or null. Used by bot-think.js. */
(function (B, E) {
  'use strict';
  const BOOSTS = ['te-hard-gaan', 'sleutelpuntje', 'a-mili', 'super-saiyan-mos', 'fles-fireman'];
  const cardOf = (s, p, a) => a.uid && E.handCard(s.players[p], a.uid);
  const has = (s, p, id) => s.players[p].hand.some((c) => c.id === id);

  /* 'card:a|b?' → { kind: 'card', ids: ['a', 'b'], maybe: true } */
  const parse = (text) => { const maybe = /\?$/.test(text), [kind, rest] = text.replace(/\?$/, '').split(':'); return { kind, ids: rest ? rest.split('|') : [], maybe }; };
  /* The sets of boosts to try: each one, each pair, and all of them (the cheapest first). */
  function boostSets(s, p) {
    const own = s.players[p].hand.filter((c) => BOOSTS.indexOf(c.id) >= 0).map((c) => c.id).slice(0, 4), out = [];
    for (let m = 1; m < 1 << own.length; m++) { const set = own.filter((_, i) => m >> i & 1); if (!out.some((x) => x.join() === set.join())) out.push(set); }
    return out.sort((a, b) => a.length - b.length).slice(0, 6);
  }
  const card = (ids, maybe) => ({ kind: 'card', ids, maybe });
  /* One written line → the lines to try: boosts and cheap become cards, and either/or becomes one line each. */
  function expand(s, p, line) {
    return line.map(parse).reduce((all, st) => {
      let ways;
      if (st.kind === 'boosts') ways = boostSets(s, p).map((set) => set.map((id) => card([id]))).concat(st.maybe ? [[]] : []);
      else if (st.kind === 'cheap') { const ids = s.players[p].hand.filter((c) => E.def(c).kind === 'piecie' && !E.def(c).cost && BOOSTS.indexOf(c.id) < 0).map((c) => c.id); ways = ids.length ? [ids.map((id) => card([id], true))] : []; }
      else if (st.kind === 'card' && !st.maybe) ways = st.ids.filter((id) => has(s, p, id)).map((id) => [card([id])]);
      else ways = [[st]];
      return all.reduce((out, l) => out.concat(ways.map((w) => l.concat(w))), []);
    }, [[]]);
  }

  const fits = {
    card: (s, p, st, a) => ['play', 'attach', 'bench', 'place'].indexOf(a.type) >= 0 && st.ids.indexOf(cardOf(s, p, a).id) >= 0,
    place: (s, p, st, a) => a.type === 'place',
    ability: (s, p, st, a) => a.type === 'ability' && st.ids.indexOf(a.key) >= 0,
    retreat: (s, p, st, a) => a.type === 'retreat' && (st.ids[0] === 'any' || E.findMos(s, a.target).mos.id === st.ids[0]),
    attack: (s, p, st, a) => a.type === 'attack' && (!st.ids.length || st.ids.indexOf(E.def(s.players[p].active).attacks[a.index].name) >= 0),
    endTurn: (s, p, st, a) => a.type === 'endTurn'
  };
  const options = (s, p, st, moves) => moves.filter((a) => fits[st.kind](s, p, st, a));
  /* Which target, when a step has several: theirs = the one it Knocks Out or the weakest, yours = where the tool or Energy does most. */
  function pick(s, p, st, list) {
    if (st.kind === 'attack') { const att = B.top(list, (a) => B.attackValue(s, p, { index: a.index })), x = E.attackInfo(s, p)[att.index]; return B.attackAction(s, p, x); }
    const worth = (a) => {
      if (st.kind === 'place') return B.placeGain(s, p, cardOf(s, p, a));
      if (st.kind === 'retreat') return B.asActive(s, p, E.findMos(s, a.target).mos);
      if (!a.target) return 0;
      const t = E.findMos(s, a.target), c = cardOf(s, p, a);
      if (t.p !== p) return -E.hpLeft(t.mos);
      if (c && E.isTool(c)) return B.toolGain(s, p, c, t.mos, B.bestAttack(s, p));
      if (a.type === 'attach') return (t.where === 'active' ? 30 : 0) + B.energyValue(t.mos, t.mos.energy.concat([c])) - B.energyValue(t.mos, t.mos.energy);
      return t.mos.damage;
    };
    return B.top(list, worth);
  }
  B.stepMove = function (s, p, st) {
    const list = options(s, p, st, B.moves(s, p) || []);
    return list.length ? pick(s, p, st, list) : null;
  };

  /* The combos that can start now: one line for each target of the first step. */
  B.lines = function (s, p) {
    const moves = B.moves(s, p), out = [], seen = {};
    B.COMBOS.forEach((c) => {
      if (c.holds && !has(s, p, c.holds)) return;
      c.lines.forEach((line) => expand(s, p, line).forEach((steps) => {
        while (steps.length && steps[0].maybe && !options(s, p, steps[0], moves).length) steps.shift();
        if (steps.length < 2) return;
        const later = steps.slice(1).filter((st) => st.kind === 'ability' && !st.maybe);   // an ability nobody has: not this combo
        if (later.some((st) => !E.mosjesOf(s.players[p]).some((m) => E.MOSJE_ABILITY[m.id] && st.ids.indexOf(E.MOSJE_ABILITY[m.id].key) >= 0))) return;
        const first = options(s, p, steps[0], moves);
        (steps[0].kind === 'attack' || steps[0].kind === 'place' ? first.slice(0, 1).map(() => pick(s, p, steps[0], first)) : first.slice(0, 4)).forEach((a) => {
          const k = JSON.stringify([a.uid, a.key, a.target, steps.slice(1).map((st) => st.kind + st.ids)]);
          if (!seen[k]) { seen[k] = 1; out.push({ combo: c.id, a, rest: steps.slice(1) }); }
        });
      }));
    });
    return out.slice(0, 40);
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
