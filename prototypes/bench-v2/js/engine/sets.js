/* Bench v2 engine: the set cards of 9 Dec 2026 (docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md). Set cards work only for their
   friend ("a Gandoe" = any Mosje with that friend tag, E.isFriend). Here: who a card fits, tool costs, damage and HP rules,
   and the moments a card waits for (a tool goes on, a Mosje moves up, the start and end of a turn). Texts: deck.json. */
(function (E) {
  'use strict';
  const has = (m, id) => m.tools.filter((t) => t.id === id).length;
  const draws = (s, p, n, from) => { const got = E.draw(s, p, n); E.log(s, from + ': ' + s.players[p].name + ' draws ' + got + '.', { p }); };

  /* "Attach to a Gandoe" (tools, Special Energy: onlyFriend) and "Play only with a Gandoe in play" (playWith: every friend listed). */
  E.friendFits = (m, inst) => { const only = E.def(inst).onlyFriend; return !only || E.isFriend(m, only); };
  E.playWithMissing = function (pl, inst) {
    const need = E.def(inst).playWith || [];
    const miss = need.filter((f) => !E.mosjesOf(pl).some((m) => E.isFriend(m, [f])));
    return miss.length ? 'Play only with ' + need.map(E.aFriend).join(' and ') + ' in play' : '';
  };
  E.aFriend = (f) => (/^[AEIOU]/.test(f) ? 'an ' : 'a ') + f;

  /* Terras Aad: a tool attached to an Aad costs 1 less. */
  E.toolCost = (s, inst, m) => Math.max(0, (E.def(inst).cost || 0) - (E.placeIs(s, 'terras-aad') && E.isFriend(m, ['Aad']) ? 1 : 0));
  E.toolMinCost = function (s, p, inst) {
    const fits = E.mosjesOf(s.players[p]).filter((m) => E.toolFits(m, inst));
    return fits.length ? Math.min.apply(null, fits.map((m) => E.toolCost(s, inst, m))) : E.def(inst).cost || 0;
  };

  /* Places for a friend. Boost: their attacks do +n. Guard: they take 30 less damage from attacks. */
  E.FRIEND_PLACE = { 'de-box': { who: ['Gandoe'], n: 60 }, 'eendjes-voeren': { who: ['Michelle'], n: 60 },
    'silverstone': { who: ['Chris', 'Cless', 'West', 'Gandoe', 'Ronald'], n: 30 }, 'de-daken': { who: ['West'], n: 30 }, 'obby-1': { who: ['West', 'Ronald', 'Gandoe'], n: 30 } };
  E.GUARD_N = 30;   // 18 Dec 2026: tripled (was 10)
  E.GUARD_PLACE = { 'rugby-training': ['Alyssa'], 'de-cockpit': ['Coert'], 'obby-keuken': ['Ronald'], 'obby-2': ['Chris', 'Gandoe'] };
  /* Places that only help a player with that friend in play (the bot reads this). */
  E.PLACE_FRIENDS = { 'terras-aad': ['Aad'], 'punto-banco': ['Jeffrey'], 'homeschool': ['Cless'], 'circuit-zandvoort': ['West'],
    'pre-order-market': ['Coert'], 'youris-woonkamer': ['Youri'] };

  /* Damage maths (damage.js calls these). add / sub: (label, n). */
  E.setBoosts = function (s, att, pl, add) {
    att.tools.forEach((t) => {
      if (t.id === 'racestuur' && E.isFriend(att, ['West'])) add('Racestuur', 30);
      if (t.id === 'jeffreys-plates' && E.isFriend(att, ['Jeffrey'])) add("Jeffrey's Plates", 60);
    });
    if (att.energy.some((e) => e.id === 'shadowboxen') && E.isFriend(att, ['Gandoe'])) add('Shadowboxen', 30);
    if (E.def(att).id === 'fps-west' && pl && E.mosjesOf(pl).some((m) => E.isFriend(m, ['Coert']))) add('Coert in play', 30);   // 19 Dec 2026: was +10
    if (E.placeIs(s, 'youris-woonkamer') && E.isFriend(att, ['Youri']) && att.movedUp) add("Youri's Woonkamer", 30);
  };
  E.setGuards = function (s, def, sub) {
    def.tools.forEach((t) => { if (t.id === 'senor-wests-sombrero' && E.isFriend(def, ['West'])) sub("Señor West's Sombrero", 30); });
    if (s.place && E.GUARD_PLACE[s.place.id] && E.isFriend(def, E.GUARD_PLACE[s.place.id])) sub(E.nm(s.place), E.GUARD_N);
  };

  /* Retreat: Perfect stepchart (a Chris: 0), Gekke Vogels (a Jisca: 0), Grip-schoenen (a West: 1 less each). */
  E.setRetreat = function (m, cost) {
    if (m.energy.some((e) => e.id === 'perfect-stepchart') && E.isFriend(m, ['Chris'])) return 0;
    if (has(m, 'gekke-vogels') && E.isFriend(m, ['Jisca'])) return 0;
    if (E.isFriend(m, ['West'])) cost -= has(m, 'grip-schoenen');
    return Math.max(0, cost);
  };

  /* Toploader: the opponent's Piecies can't put damage on that Coert (core.js putDamage). */
  E.toploaded = function (s, m) {
    if (!has(m, 'toploader') || !E.isFriend(m, ['Coert']) || !s.flow || s.flow.kind !== 'piecie') return false;
    return !E.mosjesOf(s.players[s.flow.p]).includes(m);
  };

  /* A tool went onto a Mosje (played, Turblow, Sleuteltje Bijmaken). */
  E.toolAttached = function (s, p, m, tool) {
    if (tool.id === 'jeffreys-plates') m.platesOn = s.turn;
    if (tool.id === 'malibu-cola') { tool.left = E.SUB_TURNS; delete tool.onTurn; }   // 19 Dec 2026: works during your next 3 turns
    if (E.placeIs(s, 'pre-order-market') && E.isFriend(m, ['Coert'])) draws(s, p, 1, 'Pre-order Market');
  };

  /* A Mosje moved from de Bank to Active (promote, retreat, Bodyguard, Muurtje Over): Youri's Beta. */
  E.movedUp = function (s, p, m) {
    const n = E.isFriend(m, ['Youri']) ? has(m, 'youris-beta') : 0;
    if (n) draws(s, p, n, "Youri's Beta");
  };

  /* Start of a turn: Perron. End of your turn: Knijpkat, Autoclicker. */
  E.startOfTurnSets = function (s, p) {
    const a = s.players[p].active;
    if (E.placeIs(s, 'perron') && a) { const h = E.heal(a, 30); if (h) E.log(s, 'Perron: ' + E.nm(a) + ' heals ' + h + '.', { p }); }
  };
  E.endOfTurnSets = function (s, p) {
    E.mosjesOf(s.players[p]).forEach((m) => {
      for (let i = 0; i < has(m, 'knijpkat') && E.isFriend(m, ['Michelle']); i++) { const h = E.heal(m, 30); if (h) E.log(s, 'Knijpkat: ' + E.nm(m) + ' heals ' + h + '.', { p }); }
      if (m.attackedOn !== s.turn && E.isFriend(m, ['Jeffrey'])) for (let i = 0; i < has(m, 'autoclicker'); i++) draws(s, p, 1, 'Autoclicker');
    });
  };

  /* Rugbybal: when an Alyssa attacks, 30 damage on 1 of their Mosjes on de Bank (attack.js, after the attack's own effects). */
  E.rugbybal = function (s, p, att, target) {
    const bench = s.players[E.other(p)].bench;
    if (!E.isFriend(att, ['Alyssa']) || !bench.length) return;
    for (let i = 0; i < has(att, 'rugbybal'); i++) {
      const t = bench.find((m) => m.uid === target) || bench[0];
      if (E.putDamage(s, t, 30, p)) E.log(s, 'Rugbybal: ' + E.nm(t) + ' (de Bank) takes 30 damage.', { p });
    }
  };
  E.needsRugbybal = (s, p, m) => has(m, 'rugbybal') > 0 && E.isFriend(m, ['Alyssa']) && s.players[E.other(p)].bench.length > 0;
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
