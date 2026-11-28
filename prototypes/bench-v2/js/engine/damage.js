/* Bench v2 engine: attack maths, Knock Outs and winning. RULES.md §1, §7. */
(function (E) {
  'use strict';

  /* Damage maths for one attack. diceHits: number of 4+ dice for Hocus Pocus (null = preview).
     Returns { total, parts: [[label, n]], ko, range } in RULES.md §7 order. */
  E.calcAttack = function (s, att, def, atkIndex, opts) {
    opts = opts || {};
    const ad = E.def(att), dd = E.def(def), atk = ad.attacks[atkIndex];
    const parts = [];
    let base;
    if (atk.name === 'Hocus Pocus') {
      base = opts.diceHits === undefined || opts.diceHits === null ? null : opts.diceHits * 20;
    } else base = atk.damage;
    parts.push([atk.name, base]);
    let plus = 0;
    const add = (label, n) => { parts.push([label, n]); plus += n; };
    if (atk.name === 'World Record Run' && att.movedUp) add('moved up', 30);
    if (atk.name === 'Charge!' && ad.id === 'alyssa-bulldozer' && att.damage >= 50) add('Alyssa', 20);
    if (att.boost) add('Te Hard Gaan', att.boost);
    if (s.place && s.place.id === 'gym' && ad.type === 'Physical') add('Gym', 10);
    if (E.beats(ad.type, dd.type)) add('weak', 20);
    let minus = 0;
    const sub = (label, n) => { parts.push([label, -n]); minus += n; };
    if (dd.id === 'michelle-iron-tuk') sub('Iron Tuk', 10);
    def.tools.forEach((t) => {
      if (t.id === 'bowie-stormey') sub('Bowie & Stormey', ['Gandoe', 'Michelle'].indexOf(dd.name) >= 0 ? 20 : 10);
    });
    if (opts.protector) sub('The Protector', 30);
    const hp = dd.hp - def.damage;
    if (base === null) {
      const lo = Math.max(0, plus - minus), hi = Math.max(0, 60 + plus - minus);
      return { total: null, range: [lo, hi], parts, ko: lo >= hp, canKo: hi >= hp, hpLeft: hp };
    }
    const total = Math.max(0, base + plus - minus);
    return { total, parts, ko: total >= hp, canKo: total >= hp, hpLeft: hp };
  };

  E.mathLine = function (calc) {
    const bits = calc.parts.map(([l, n], i) => (i === 0 ? l + ' ' + (n === null ? '20×' : n) : (n < 0 ? '− ' + l + ' ' + (-n) : '+ ' + l + ' ' + n)));
    const total = calc.total === null ? calc.range[0] + '–' + calc.range[1] : calc.total;
    return bits.join(' ') + ' = ' + total;
  };

  /* Remove every Mosje whose damage ≥ HP. KO'd cards go to the opponent's KO row (RULES.md §7). */
  E.checkKOs = function (s) {
    const knocked = [];
    s.players.forEach((pl, p) => {
      E.mosjesOf(pl).slice().forEach((m) => {
        if (m.damage < E.def(m).hp) return;
        const wasActive = pl.active === m;
        if (wasActive) pl.active = null; else pl.bench.splice(pl.bench.indexOf(m), 1);
        pl.discard.push(...m.energy, ...m.tools);
        s.players[E.other(p)].ko.push({ uid: m.uid, id: m.id });
        knocked.push({ p, m, wasActive });
        E.log(s, E.nm(m) + ' is Knocked Out! (' + s.players[E.other(p)].name + ': ' + s.players[E.other(p)].ko.length + '/3)', { p, big: true });
      });
    });
    knocked.forEach(({ p, wasActive }) => {
      const pl = s.players[p];
      if (!wasActive || pl.active) return;
      if (s.current !== p && pl.hand.some((c) => c.id === 'ff-haaltje-nemen')) s.queue.push({ type: 'react', kind: 'haaltje', player: p });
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
    s.phase = 'over'; s.winner = w[0]; s.reason = w[1]; s.queue = []; s.afterQueue = null;
    E.log(s, s.players[w[0]].name + ' wins! ' + w[1], { p: w[0], big: true });
    return true;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
