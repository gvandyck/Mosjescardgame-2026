/* Bench v2 bot: tools (24 Dec 2026, Gandalf: "set the bot to target those combos"). A tool costs an Energy and then works every
   turn, so the bot counts what it brings over the turns its Mosje has left: MosjesBot.toolGain(state, p, card, mosje), in damage.
   The tool goes where it brings most, and it may cost Energy a Mosje needs when it brings more than that Energy (toolPays). */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  /* Tools that add damage: [on anyone, on their friend]. */
  const HIT = { 'koksmes': [20, 40], 'boxing-gloves': [30, 60], 'yoke-pedals': [60, 90], 'racestuur': [30, 30], 'jeffreys-plates': [60, 60], 'malibu-cola': [30, 30], 'rugbybal': [20, 20] };
  const FRIEND = { 'koksmes': ['Ronald'], 'yoke-pedals': ['Coert'], 'boxing-gloves': ['Gandoe', 'Michelle'] };
  const LATER = ['jeffreys-plates', 'malibu-cola'];   // these add nothing the turn they go on
  /* A guess for the rest: a card now and then, a cheaper retreat. */
  const OTHER = { 'tezloezoe': 45, 'dancepad': 15, 'draaitafels': 25, 'youris-beta': 10, 'grip-schoenen': 10, 'gekke-vogels': 10, 'toploader': 5 };
  /* KO: a Knock Out in damage (as in bot-value.js). RATE: a tool that adds damage must bring twice the Energy it costs; at even
     odds Big Hit and Sniper lost 0.7 and 1.1 points (8,000 fights each). Pets are worth more than they look: see cut below. */
  const KO = 60, RATE = 2;
  const cutOf = (id, m, s) => (E.PETS[id] ? E.petReduction(id, m, s) : id === 'senor-wests-sombrero' ? 30 : 0);
  const printed = (a) => parseInt(a.damage, 10) || 0;
  /* Does m pay an attack that does damage, with n more Energy of its own type? */
  const hits = (m, n) => { const more = Array(n).fill({ id: 'energy-' + E.def(m).type.toLowerCase() });
    return E.def(m).attacks.some((a) => a.damage !== undefined && E.canPayAttack(m.energy.concat(more), a.cost)); };

  /* What tool c brings on Mosje t. att = the bot's best attack this turn (null when it is not about to attack). */
  B.toolGain = function (s, p, c, t, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], id = c.id, act = t === pl.active;
    const threat = act ? B.threat(s, p, t) : 0, doomed = act && threat >= hpLeft(t);
    if (HIT[id]) {
      const n = HIT[id][E.isFriend(t, FRIEND[id] || []) ? 1 : 0] * (id === 'malibu-cola' && !t.damage ? 0.5 : 1);
      if (!E.def(t).attacks.some((a) => a.damage !== undefined)) return 0;   // a tool adds nothing to an attack without damage
      const later = hits(t, 1) ? 1 : 0.5;
      if (!act) return n * (hits(t, 0) ? 1 : later * 0.7);
      const now = att && !att.calc.noDamage ? (att.calc.total === null ? 30 : att.calc.total) : 0;
      if (id === 'jeffreys-plates') return doomed ? 0 : n * later - now - (att && att.calc.ko ? KO : 0);   // no attack the turn they go on
      return n * ((now && LATER.indexOf(id) < 0 ? 1 : 0) + (doomed ? 0 : later));
    }
    /* De Belt: what it takes off their best attack, at the weight of a pet. On de Bank: it is there when the Mosje moves up. */
    if (id === 'de-belt') {
      if (E.wearsBelt(t)) return 0;
      const half = E.beltHalf(threat);
      return !act ? 45 : doomed ? (half < hpLeft(t) ? KO : 0) : threat ? (threat - half) * 3 : 60;
    }
    const cut = cutOf(id, t, s), hp = E.TOOL_HP[id] || 0;
    /* Less damage from every attack: measured, Tank won 1.8 points more with these weights and 0.7 less with a third of them. */
    const host = id === 'mings-daggoe' && !act && E.isFriend(t, ['Ming']) && pl.active && E.isFriend(pl.active, ['Ronald']) ? E.HOST_N * 2 : 0;   // heals your Active Ronald from de Bank
    if (cut) return act ? (doomed ? (threat - cut < hpLeft(t) ? KO : 0) : cut * (threat > 0 ? 3 : 2)) : cut * 1.5 + host;
    if (hp) return act ? (doomed ? (threat < hpLeft(t) + hp ? KO : 0) : hp * 0.7) : hp * 0.5;
    if (id === 'knijpkat') return act ? (doomed ? 0 : 40) : t.damage >= 30 ? 30 : 15;
    if (id === 'firewall') return opp.active && E.def(opp.active).type === E.def(t).weakness ? (act ? 30 : 15) : 5;
    if (id === 'hawaiishirt') return E.retreatCost(t) ? 10 * E.retreatCost(t) + (E.isFriend(t, ['Coert']) ? 20 : 0) : 0;
    /* Autoclicker: worth an Energy a turn, but only for an attack that discards one. */
    if (id === 'autoclicker') return E.def(t).attacks.some((a) => /Discard 1 Energy from this Mosje/.test(a.text || '')) && !E.keepsEnergy(t) ? 35 : 0;
    return OTHER[id] || 10;
  };
  /* The Mosje of ts the tool does most on, or null when it does nothing anywhere. */
  B.toolTarget = function (s, p, c, ts, att) {
    const t = B.top(ts, (m) => B.toolGain(s, p, c, m, att));
    return t && B.toolGain(s, p, c, t, att) > 0 ? t : null;
  };
  /* What a payment sets back: each Energy its Mosje needs costs that Mosje a turn of its big attack. The Active's Energy and the
     Energy of the Mosje that gets the tool are never for sale. */
  function delay(s, p, paid, t) {
    const act = s.players[p].active, opts = E.payOptions(s, p, 'all');
    return paid.reduce((n, u) => {
      if (B.missed(s, p, [u]) <= 0) return n;
      const m = E.findMos(s, opts.find((o) => o.uid === u).mosUid).mos;
      return n + (m === act || m === t ? Infinity : Math.max.apply(null, E.def(m).attacks.map(printed)));
    }, 0);
  }
  /* Is the tool on t worth the Energy of this payment? */
  B.toolPays = function (s, p, c, t, paid, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], n = HIT[c.id] && LATER.indexOf(c.id) < 0 && c.id !== 'rugbybal' ? HIT[c.id][E.isFriend(t, FRIEND[c.id] || []) ? 1 : 0] : 0;
    const ko = n && t === pl.active && att && att.calc.total !== null && !att.calc.ko && att.calc.total + n >= hpLeft(opp.active);
    if (c.id === 'de-belt') return true;   // measured 26 Dec 2026 (3,600 fights): always worth 1 Energy the Active's attack doesn't need
    return ko || B.toolGain(s, p, c, t, att) >= (n ? RATE : 1) * delay(s, p, paid, t);   // a Knock Out now is always worth it
  };
  /* A search for a tool: the one that brings most on one of these Mosjes. */
  B.bestTool = (s, p, tools, ts) => B.top(tools, (c) => Math.max.apply(null, ts.filter((m) => E.toolFits(m, c)).map((m) => B.toolGain(s, p, c, m, null)).concat([0])));
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
