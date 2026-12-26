/* Bench v2 engine: attack maths, Knock Outs and winning. RULES.md §1, §7. */
(function (E) {
  'use strict';

  /* Attacks that roll dice: n dice, a hit is need+. per = damage per hit (Hocus Pocus, Stepchart) on top of base. */
  E.ATTACK_DICE = {
    'Hocus Pocus': { n: 3, need: 4, per: 30 }, 'Stepchart': { n: 3, need: 4, per: 30 },
    'Full Combo': { combo: 5, n: 5, need: 4, per: 20, base: 20 }, 'Dubbel of Niks': { n: 1, need: 4, double: 2 }, 'Scroll Gokken': { n: 1, need: 4 },
    'Wild Card': { n: 3, need: 4, per: 30 },
    'Drop de Beat': { n: 3, need: 4, atLeast: 2, big: 90, small: 10 }   // DJ 80/20 (Gandalf 19 Dec 2026): 2+ hits = 90, otherwise 10
  };
  E.attackKey = (d, atk) => atk.name;   // no two attacks share a name now (the two Stepcharts did until 24 Dec 2026)
  E.diceOf = (m, atk) => E.ATTACK_DICE[E.attackKey(E.def(m), atk)];
  /* DIE_SET: how many dice of this attack count as a 6 (the lowest ones). Dubbele Dosis: all of them. Draaitafels on a Gandoe: 1.
     Full Combo stops at a miss, so not there. */
  E.sixes = function (s, att, dice) {
    if (!dice || dice.combo) return 0;
    const owner = E.findMos(s, att.uid);
    if (owner && s.players[owner.p].dosisOn === s.turn) return dice.n;
    return att.tools.some((t) => t.id === 'draaitafels') && E.isFriend(att, ['Gandoe']) ? 1 : 0;
  };
  const PETS = { 'bowie-stormey': ['Gandoe', 'Michelle'], 'viannapoes': ['Cless'], 'katten-vogels': ['Jisca', 'Alyssa'], 'mings-daggoe': ['Ming'], 'tony': ['Coert', 'Binti'] };
  const TYPE_PLACE = { gym: 'Physical', woonkamer: 'Digital', 'het-podium': 'Creative' };
  E.PETS = PETS;
  E.TYPE_PLACE_N = 30;   // Gym, Woonkamer, Het Podium: +30 (18 Dec 2026, was +10)
  E.PET_CUT = { base: 20, fan: 30 };   // 18 Dec 2026: was 10 / 20 (not 3×: the sim made Sterke Jongens too strong)
  E.TRAINED_DAGGOE = 60;   // Dog Training Class: Ming's Daggoe on a Ming (26 Dec 2026)
  E.petReduction = (petId, m, s) => (!E.isFriend(m, PETS[petId]) ? E.PET_CUT.base
    : s && petId === 'mings-daggoe' && E.placeIs(s, 'dog-training-class') ? E.TRAINED_DAGGOE : E.PET_CUT.fan);
  /* De Belt (26 Dec 2026): half the damage of an attack, rounded up to the next 10. Two belts work once. */
  E.wearsBelt = (m) => m.tools.some((t) => t.id === 'de-belt');
  E.beltHalf = (n) => Math.ceil(n / 20) * 10;
  /* Is a Michelle, Iron Tuk in play on the same side as Mosje m? */
  const hasTuk = (s, m) => { const o = E.findMos(s, m.uid); return !!o && E.mosjesOf(s.players[o.p]).some((x) => x.id === 'michelle-iron-tuk'); };
  /* FPS Coert's Headshot (bank-abilities.js): 30 on their Active, 50 while player p has a West in play (19 Dec 2026). */
  E.headshotN = (s, p) => (E.mosjesOf(s.players[p]).some((m) => E.isFriend(m, ['West'])) ? 50 : 30);
  /* Attacks that also put damage on one of their Mosjes on de Bank: how much. The target pick, the bot and the prompt read it. */
  E.BENCH_HIT = {
    'Flank': () => 20
  };
  /* Attacks that do more for each Energy above their cost (Tech Savant, 26 Dec 2026). The bot reads it too (energyValue). */
  E.EXTRA_ENERGY = { 'Aloha Tech Support': 20 };
  E.extraEnergy = (atk, energy) => (E.EXTRA_ENERGY[atk.name] || 0) * Math.max(0, energy.reduce((n, e) => n + E.energyN(e), 0) - atk.cost.length);
  const base = (atk) => (typeof atk.damage === 'number' ? atk.damage : parseInt(atk.damage, 10) || 0);

  /* Damage maths for one attack, in RULES.md §7 order. opts: { hits (dice hits; undefined = preview), protector }.
     Returns { total, parts: [[label, n]], ko, canKo, hpLeft, range (preview of a dice attack), noDamage }. */
  E.calcAttack = function (s, att, def, atkIndex, opts) {
    opts = opts || {};
    const atk = E.def(att).attacks[atkIndex], dice = E.diceOf(att, atk);
    /* Dubbel of Niks: opts.doubled = how often its damage doubled, -1 = a miss. Not known yet: from stopping right away to every double. */
    if (dice && dice.double && opts.doubled === undefined) {
      const lo = calc(s, att, def, atkIndex, 0, Object.assign({}, opts, { doubled: 0 })), hi = calc(s, att, def, atkIndex, 0, Object.assign({}, opts, { doubled: dice.double }));
      return Object.assign(lo, { total: null, range: [lo.total, hi.total], canKo: hi.ko });
    }
    const rolls = dice && (dice.per || dice.atLeast);
    if (rolls && (opts.hits === undefined || opts.hits === null)) {
      const six = E.sixes(s, att, dice);
      if (six >= dice.n) return calc(s, att, def, atkIndex, dice.n, opts);   // nothing left to chance
      const lo = calc(s, att, def, atkIndex, six, opts), hi = calc(s, att, def, atkIndex, dice.n, opts);
      /* either: one of two numbers, not a range (Drop de Beat shows "10/90"). */
      return Object.assign(lo, { total: null, range: [lo.total, hi.total], either: !!dice.atLeast, ko: lo.ko, canKo: hi.ko });
    }
    return calc(s, att, def, atkIndex, opts.hits || 0, opts);
  };

  function calc(s, att, def, atkIndex, hits, opts) {
    const ad = E.def(att), dd = E.def(def), atk = ad.attacks[atkIndex], dice = E.diceOf(att, atk);
    const hp = E.hpLeft(def);
    if (atk.damage === undefined) return { total: 0, parts: [[atk.name, 0]], ko: false, canKo: false, hpLeft: hp, noDamage: true };
    if (opts.doubled < 0) return { total: 0, back: 0, parts: [[atk.name + ' (a miss)', 0]], ko: false, canKo: false, hpLeft: hp };   // boosts are lost too
    const parts = [];
    const first = opts.doubled ? base(atk) * Math.pow(2, opts.doubled) : dice && dice.per ? (dice.base || 0) + hits * dice.per : dice && dice.atLeast ? (hits >= dice.atLeast ? dice.big : dice.small) : base(atk);
    const rolled = opts.hits !== undefined && opts.hits !== null;   // a real roll, not a preview: say how many hit
    parts.push([dice && dice.atLeast && rolled ? atk.name + ' (' + hits + '× ' + dice.need + '+)' : atk.name + (opts.doubled ? ' (doubled' + (opts.doubled > 1 ? ' twice)' : ')') : ''), first]);
    let plus = 0, minus = 0;
    const add = (label, n) => { parts.push([label, n]); plus += n; };
    const sub = (label, n) => { parts.push([label, -n]); minus += n; };
    const owner = E.findMos(s, att.uid), pl = owner ? s.players[owner.p] : null;
    const extra = E.extraEnergy(atk, att.energy);
    if (extra) add('extra Energy', extra);
    if (atk.name === 'World Record Run' && att.movedUp) add('moved up', 30);
    if (atk.name === 'Charge!' && ad.id === 'alyssa-bulldozer' && att.damage >= 50) add('Alyssa', 40);
    if (atk.name === 'Op Slot' && pl && E.mosjesOf(pl).some((m) => E.isFriend(m, ['Gandoe']))) add('Gandoe in play', 20);
    if (atk.name === 'Zwoele Ming Power' && pl && pl.placed) add('Place played', 40);
    (att.boosts || []).forEach(([label, n]) => add(label, n));
    att.tools.forEach((t) => { if (t.id === 'koksmes') add('Koksmes', E.isFriend(att, ['Ronald']) ? 40 : 20); });
    att.tools.forEach((t) => { if (t.id === 'malibu-cola' && t.onTurn === s.turn && att.damage > 0) add('Malibu Cola', 30); });   // 19 Dec 2026: +30 during its 3 turns, while damaged
    att.tools.forEach((t) => { if (t.id === 'yoke-pedals') add('Yoke & Pedals', E.isFriend(att, ['Coert']) ? 90 : 60); });   // 6 Dec 2026
    att.tools.forEach((t) => { if (t.id === 'boxing-gloves') add('Boxing Gloves', E.isFriend(att, ['Gandoe', 'Michelle']) ? 60 : 30); });   // 9 Dec 2026
    if (s.place && TYPE_PLACE[s.place.id] === ad.type) add(E.nm(s.place), E.TYPE_PLACE_N);
    const fp = s.place && E.FRIEND_PLACE[s.place.id];   // 9 Dec 2026: De Box, Eendjes Voeren +60; Silverstone, De Daken, Obby #1 +30 (18 Dec: tripled)
    if (fp && E.isFriend(att, fp.who)) add(E.nm(s.place), fp.n);
    if (E.placeIs(s, 'terras-aad') && E.isFriend(att, ['Aad']) && att.tools.length) add('Terras Aad', 20 * att.tools.length);
    if (dice && hits >= dice.n && att.energy.some((e) => e.id === 'perfect-stepchart') && E.isFriend(att, ['Chris'])) add('Perfect stepchart', 60);   // every die 4+
    E.setBoosts(s, att, pl, add);
    if (atk.name === 'Crescendo' && pl && pl.piecesPlayed) add('Piecies played', Math.min(40, 10 * pl.piecesPlayed));
    if (atk.name === 'Proefwerk' && pl && pl.hand.length) add('cards in hand', Math.min(40, 10 * pl.hand.length));
    if (E.beats(ad.type, dd.type) && !def.tools.some((t) => t.id === 'firewall')) add('weak', 20);   // Firewall: no Weakness
    if (dd.id === 'michelle-iron-tuk' || (E.isFriend(def, ['Gandoe']) && hasTuk(s, def))) sub('Iron Tuk', 10);   // 19 Dec 2026: shields your Gandoes too, once
    def.tools.forEach((t) => { if (PETS[t.id]) sub(E.nm(t), E.petReduction(t.id, def, s)); });
    if (def.energy.some((e) => e.id === 'coerts-bong') && E.isFriend(def, ['Coert'])) sub("Coert's Bong", 40);
    if (def.chillOn === s.turn) sub('Laat me chillen!' + (def.chillN > 1 ? ' ×' + def.chillN : ''), E.chillCut(def));
    E.setGuards(s, def, sub);
    if (opts.minus) sub('Blaze Grenade', opts.minus);
    let total = Math.max(0, first + plus - minus);
    if (E.wearsBelt(def)) { const half = E.beltHalf(total); parts.push(['De Belt', half - total]); total = half; }   // after every other card
    if (def.shieldOn === s.turn) { parts.push(['Over Alle Daken: no damage', -total]); total = 0; }
    let back = 0;   // The Protector: your Mosje takes nothing, the attacker takes it instead
    if (opts.protector && total > 0) { back = total; total = 0; parts.push(['The Protector', -back]); }
    return { total, back, parts, ko: total >= hp, canKo: total >= hp, hpLeft: hp };
  }

  E.mathLine = function (calc) {
    const bits = calc.parts.map(([l, n], i) => (i === 0 ? l + ' ' + (n === null ? '20×' : n) : (n < 0 ? '− ' + l + ' ' + (-n) : '+ ' + l + ' ' + n)));
    const total = calc.total === null ? calc.range[0] + (calc.either ? '/' : '–') + calc.range[1] : calc.total;
    return bits.join(' ') + ' = ' + total;
  };

  /* Remove every Mosje whose damage ≥ HP. KO'd cards go to the opponent's KO row (RULES.md §7). */
  E.checkKOs = function (s) {
    const knocked = [];
    s.players.forEach((pl, p) => {
      E.mosjesOf(pl).slice().forEach((m) => {
        if (m.damage < E.maxHp(m)) return;
        const wasActive = pl.active === m;
        if (wasActive) pl.active = null; else pl.bench.splice(pl.bench.indexOf(m), 1);
        pl.discard.push(...m.energy.concat(m.tools, m.subs || []).map(E.plain || ((c) => c)));   // 19 Dec: and Substances working on it
        s.players[E.other(p)].ko.push({ uid: m.uid, id: m.id, finish: m.finish });
        knocked.push({ p, m, wasActive });
        E.log(s, E.nm(m) + ' is Knocked Out! (' + s.players[E.other(p)].name + ': ' + s.players[E.other(p)].ko.length + '/3)', { p, big: true });
      });
    });
    knocked.forEach(({ p, wasActive }) => {
      const pl = s.players[p];
      if (!wasActive || pl.active) return;
      if (s.current !== p) E.offerReact(s, p, 'ko', {});
      if (pl.bench.length) s.queue.push({ type: 'promote', player: p });
    });
    E.checkWin(s);
    return knocked;
  };

  E.checkWin = function (s) {
    if (s.phase === 'over') return true;
    const winners = [];
    s.players.forEach((pl, p) => {
      if (pl.ko.length >= 3) winners.push([p, pl.name + ' Knocked Out 3 Mosjes.']);
      const opp = s.players[E.other(p)];
      if (!opp.active && !opp.bench.length && s.phase !== 'setup') winners.push([p, opp.name + ' has no Mosje left to move up.']);
    });
    if (!winners.length) return false;
    const w = winners.find((x) => x[0] === s.current) || winners[0];
    s.phase = 'over'; s.winner = w[0]; s.reason = w[1]; s.queue = []; s.afterQueue = null; s.flow = null;
    E.log(s, s.players[w[0]].name + ' wins! ' + w[1], { p: w[0], big: true });
    return true;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
