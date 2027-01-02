/* Bench v2 engine: the set cards of 9 Dec 2026 (docs/proto-bench-v2/SETS-PLAN-9-dec-2026.md). Set cards work only for their
   friend ("a Gandoe" = any Mosje with that friend tag, E.isFriend). Here: who a card fits, tool costs, damage and HP rules,
   and the moments a card waits for (a tool goes on, a Mosje moves up, the start and end of a turn). Texts: deck.json. */
(function (E) {
  'use strict';
  const has = (m, id) => m.tools.filter((t) => t.id === id).length;
  const draws = E.FX.draw;

  /* "Attach to a Gandoe" (tools, Special Energy: onlyFriend) and "Play only with a Gandoe in play" (playWith: every friend listed; playWithId: that one Mosje, or one of these). */
  E.friendFits = (m, inst) => { const d = E.def(inst); return d.onlyId ? d.onlyId.indexOf(m.id) >= 0 : !d.onlyFriend || E.isFriend(m, d.onlyFriend); };
  /* onlyId: one or two Mosjes' own card (Headset, Perfect Shot, 30 Dec 2026). onlyName: who it goes on, in words. */
  E.onlyName = (d) => (d.onlyId ? d.onlyId.map((id) => E.def(id).name).join(' or ') : E.aFriend(d.onlyFriend[0]));
  E.hasMosje = (pl, id) => E.mosjesOf(pl).some((m) => m.id === id);
  E.playWithMissing = function (pl, inst) {
    const need = E.def(inst).playWith || [];
    const miss = need.filter((f) => !E.mosjesOf(pl).some((m) => E.isFriend(m, [f])));
    const own = [].concat(E.def(inst).playWithId || []);   // their own card: Night Vision (FPS West)
    if (own.length) return own.some((id) => E.hasMosje(pl, id)) ? '' : 'Play only with ' + own.map((id) => E.def(id).name).join(' or ') + ' in play';
    return miss.length ? 'Play only with ' + need.map(E.aFriend).join(' and ') + ' in play' : '';
  };
  E.aFriend = (f) => (/^[AEIOU]/.test(f) ? 'an ' : 'a ') + f;

  /* What a tool costs on Mosje m (COST_DOWN): 0 on Jeffrey, The Strongman. Twice for a Substance after Dubbele Dosis. */
  E.toolCost = (s, inst, m) => (m.id === 'jeffrey-strongman' ? 0 : (E.def(inst).cost || 0) * E.doseN(s.players[E.findMos(s, m.uid).p], inst));
  E.toolMinCost = function (s, p, inst) {
    const fits = E.mosjesOf(s.players[p]).filter((m) => E.toolFits(m, inst));
    return fits.length ? Math.min.apply(null, fits.map((m) => E.toolCost(s, inst, m))) : E.def(inst).cost || 0;
  };

  /* Places for a friend. Boost: their attacks do +n. Guard: they take 30 less damage from attacks. */
  E.FRIEND_PLACE = { 'eendjes-voeren': { who: ['Michelle'], n: 60, less: 10, min: 20 },
    'silverstone': { who: ['Chris', 'Cless', 'West', 'Gandoe', 'Ronald'], n: 30 }, 'de-daken': { who: ['West'], n: 30 }, 'obby-1': { who: ['West', 'Ronald', 'Gandoe'], n: 30 },
    'instant-dining': { who: ['Ronald', 'Ming'], n: 30 }, 'de-box': { who: ['Gandoe', 'Michelle'], n: 30 } };   // 31 Dec 2026
  /* What boost Place c gives now. less / min: it drops by `less` after each turn, never under `min` (Eendjes Voeren,
     Gandalf, 2 Jan 2027: the ducks get full). c.since = the turn it was played; without it (an older battle) the full boost. */
  E.placeBoost = function (s, c) {
    const fp = E.FRIEND_PLACE[c.id];
    return fp.less && c.since !== undefined ? Math.max(fp.min, fp.n - fp.less * (s.turn - c.since)) : fp.n;
  };
  E.GLOVES_N = 30;   // Boxing Gloves (live 2 Jan 2027): less damage in the opponent's turn right after its attack (attack.js sets guardOn)
  E.GUARD_N = 30;   // 18 Dec 2026: tripled (was 10)
  E.GUARD_PLACE = { 'rugby-training': ['Alyssa'], 'de-cockpit': ['Coert'], 'obby-keuken': ['Ronald'], 'obby-2': ['Chris', 'Gandoe'] };
  /* Places that only help a player with that friend in play (the bot reads this). */
  E.PLACE_FRIENDS = { 'punto-banco': ['Jeffrey'], 'homeschool': ['Cless'], 'circuit-zandvoort': ['West'],
    'pre-order-market': ['Coert'], 'youris-woonkamer': ['Youri'] };

  /* The FPS duo (30 Dec 2026). headsets: how many Headsets protect m: the ones on FPS Coert himself, all of his for FPS West. */
  E.HEADSET_N = 20;
  E.headsets = function (s, m) {
    const f = E.findMos(s, m.uid), pl = f && s.players[f.p];
    if (!pl || !E.hasMosje(pl, 'fps-west')) return 0;
    return m.id === 'fps-coert' ? has(m, 'headset') : m.id === 'fps-west' ? E.mosjesOf(pl).reduce((n, x) => n + (x.id === 'fps-coert' ? has(x, 'headset') : 0), 0) : 0;
  };
  /* The four Tarkovia maps, at the end of p's turn. m[count]: how often he came back from that map; it stays with him when the
     Place goes. Factory: his attacks do up more each time; Woods: he takes less from attacks each time;
     Icebreaker: he has more HP each time (E.maxHp in core.js); Labs: his player draws 1 card each time. */
  E.RAID = { who: ['fps-west', 'fps-coert'], damage: 10, up: 20, less: 10, hp: 20, max: 3, maps: { 'tarkovia': 'raids', 'tarkovia-woods': 'woods', 'tarkovia-icebreaker': 'ice', 'tarkovia-labs': 'labs' } };
  E.canRaid = (m, map) => !!m && !!E.RAID.maps[map] && E.RAID.who.indexOf(m.id) >= 0 && (m[E.RAID.maps[map]] || 0) < E.RAID.max;
  E.tarkovia = function (s, p) {
    const m = s.players[p].active, c = E.placeOf(s, p), map = c && c.id, count = E.RAID.maps[map];
    if (!E.canRaid(m, map) || !E.putDamage(s, m, E.RAID.damage, p)) return;
    const alive = E.hpLeft(m) > 0, name = E.nm(c);
    if (alive) m[count] = (m[count] || 0) + 1;
    const gets = count === 'woods' ? ', and attacks do ' + E.RAID.less * m.woods + ' less to him' : count === 'ice' ? ' and now has +' + E.RAID.hp * m.ice + ' HP' : count === 'labs' ? ' and ' + s.players[p].name + ' draws ' + (alive ? E.draw(s, p, 1) : 0) : ' and his attacks do +' + E.RAID.up * m.raids;
    E.log(s, name + ': ' + E.nm(m) + ' takes ' + E.RAID.damage + ' damage' + (alive ? gets : '') + '.', { p });
    if (alive && m[count] === E.RAID.max) E.log(s, name + ': ' + E.nm(m) + ' made it out and heals ' + E.heal(m, m.damage) + '.', { p });
  };

  /* Damage maths (damage.js calls these). add / sub: (label, n). */
  E.setBoosts = function (s, att, pl, add) {
    att.tools.forEach((t) => {
      if (t.id === 'racestuur' && E.isFriend(att, ['West'])) add('Racestuur', 30);
      if (t.id === 'glock-18c' && att.id === 'fps-coert') add('Glock 18C', 30);   // FPS Coert's, 90 instead of 60 (1 Jan 2027)
      if (t.id === 'as-val' && att.id === 'fps-coert') add('AS Val', 20);   // and no Snelle against him: E.silenced
      if (t.id === 'jeffreys-plates' && E.isFriend(att, ['Jeffrey'])) add("Jeffrey's Plates", 60);
    });
    if (att.energy.some((e) => e.id === 'shadowboxen') && E.isFriend(att, ['Gandoe'])) add('Shadowboxen', -10);   // his attacks also cost 1 less: E.attackCost
    if (pl && E.placeOf(s, s.players.indexOf(pl)) && att.energy.some((e) => e.id === 'hospitality-awards') && E.isFriend(att, ['Ming'])) add('Hospitality Awards', 30);   // 31 Dec 2026
    if (E.def(att).id === 'fps-west' && pl && E.mosjesOf(pl).some((m) => E.isFriend(m, ['Coert']))) add('Coert in play', 30);   // 19 Dec 2026: was +10
    if (att.raids) add('Tarkovia: Factory', E.RAID.up * att.raids);
    if (pl && E.placeIs(s, 'youris-woonkamer', s.players.indexOf(pl)) && E.isFriend(att, ['Youri']) && att.movedUp) add("Youri's Woonkamer", 30);
  };
  E.setGuards = function (s, def, sub) {
    def.tools.forEach((t) => { if (t.id === 'senor-wests-sombrero' && E.isFriend(def, ['West'])) sub("Señor West's Sombrero", 30); });
    const sets = E.headsets(s, def);
    if (sets) sub('Headset', E.HEADSET_N * sets);
    if (def.woods) sub('Tarkovia: Woods', E.RAID.less * def.woods);
    if (def.guardOn === s.turn && has(def, 'boxing-gloves')) sub('Boxing Gloves', E.GLOVES_N);
    const f = E.findMos(s, def.uid), c = f && E.placeOf(s, f.p);   // its own player's Place
    if (c && E.GUARD_PLACE[c.id] && E.isFriend(def, E.GUARD_PLACE[c.id])) sub(E.nm(c), E.GUARD_N);
  };

  /* Retreat: Gekke Vogels (a Jisca: 0), Grip-schoenen (a West: 0). */
  E.setRetreat = function (m, cost) {
    if (has(m, 'gekke-vogels') && E.isFriend(m, ['Jisca'])) return 0;
    if (has(m, 'grip-schoenen') && E.isFriend(m, ['West'])) return 0;
    return Math.max(0, cost);
  };

  /* What makes m's attacks keep their Energy, or '' (ENERGY_DROP; the bot reads it too): Autoclicker on a Jeffrey, or De Box
     for a Gandoe (31 Dec 2026). dropsEnergy: does m have an attack that discards Energy? */
  E.keepsEnergy = (s, m) => (has(m, 'autoclicker') > 0 && E.isFriend(m, ['Jeffrey']) ? 'Autoclicker' : (E.findMos(s, m.uid) && E.placeIs(s, 'de-box', E.findMos(s, m.uid).p)) && E.isFriend(m, ['Gandoe']) ? 'De Box' : '');
  E.dropsEnergy = (m) => E.def(m).attacks.some((a) => /Discard 1 Energy from this Mosje/.test(a.text || ''));

  /* Toploader: the opponent's Piecies can't put damage on that Coert (core.js putDamage). */
  E.toploaded = function (s, m) {
    if (!has(m, 'toploader') || !E.isFriend(m, ['Coert']) || !s.flow || s.flow.kind !== 'piecie') return false;
    return !E.mosjesOf(s.players[s.flow.p]).includes(m);
  };

  /* A tool went onto a Mosje (played, Sleuteltje Bijmaken). */
  E.toolAttached = function (s, p, m, tool) {
    if (tool.id === 'jeffreys-plates') m.platesOn = s.turn;
    if (tool.id === 'tezloezoe') for (let i = 0; i < 2 && s.players[p].discard.some(E.FX.isBasic); i++) E.FX.energyBack(s, p, m, 'Tezloezoe');   // 25 Dec 2026: was 1 every turn
    if (tool.id === 'malibu-cola') { tool.left = E.SUB_TURNS; delete tool.onTurn; }   // 19 Dec 2026: works during your next 3 turns
    if (E.placeIs(s, 'pre-order-market', p) && E.isFriend(m, ['Coert'])) draws(s, p, 1, 'Pre-order Market');
  };

  /* A Mosje moved from de Bank to Active (promote, retreat, Bodyguard, Muurtje Over): Youri's Beta. */
  E.movedUp = function (s, p, m) {
    const n = E.isFriend(m, ['Youri']) ? has(m, 'youris-beta') : 0;
    if (n && m.betaOn !== s.turn) { m.betaOn = s.turn; draws(s, p, n, "Youri's Beta"); }   // once per turn: Circuit Zandvoort switches as often as you like
  };

  /* Start of a turn: Perron. End of your turn: Knijpkat, Señor West's Sombrero. */
  E.startOfTurnSets = function (s, p) {
    const a = s.players[p].active;
    if (E.placeIs(s, 'perron', p) && a) { const h = E.heal(a, 30); if (h) E.log(s, 'Perron: ' + E.nm(a) + ' heals ' + h + '.', { p }); }
  };
  E.endOfTurnSets = function (s, p) {
    E.mosjesOf(s.players[p]).forEach((m) => {
      for (let i = 0; i < has(m, 'senor-wests-sombrero') && E.isFriend(m, ['West']); i++) { const h = E.heal(m, 20); if (h) E.log(s, 'Señor West’s Sombrero: ' + E.nm(m) + ' heals ' + h + '.', { p }); }
      for (let i = 0; i < has(m, 'knijpkat') && E.isFriend(m, ['Michelle']); i++) { const h = E.heal(m, 30); if (h) E.log(s, 'Knijpkat: ' + E.nm(m) + ' heals ' + h + '.', { p }); }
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
