/* Bench v2 engine: Energy and costs. RULES.md §5, §6. */
(function (E) {
  'use strict';
  const LETTER = { Physical: 'P', Digital: 'D', Creative: 'C' };

  /* Pip symbol for an attached Energy card: P / D / C for Basic, S for Special. */
  E.energySym = function (inst) {
    const d = E.def(inst);
    return d.energy === 'basic' ? LETTER[d.type] : 'S';
  };

  /* Can these attached Energy cards pay this attack cost? Typed pips need Basic of that type;
     '*' pips take anything left over (Special Energy only ever pays '*'). */
  E.canPayAttack = function (energy, cost) {
    const basic = { P: 0, D: 0, C: 0 };
    let special = 0;
    energy.forEach((e) => { const sym = E.energySym(e); if (sym === 'S') special++; else basic[sym]++; });
    let any = 0;
    for (const sym of cost) {
      if (sym === '*') { any++; continue; }
      if (basic[sym] <= 0) return false;
      basic[sym]--;
    }
    return basic.P + basic.D + basic.C + special >= any;
  };

  /* Every Energy a player could discard to pay a cost, with the Mosje it sits on. scope 'all' | 'active' */
  E.payOptions = function (s, p, scope) {
    const pl = s.players[p];
    const mosjes = scope === 'active' ? (pl.active ? [pl.active] : []) : E.mosjesOf(pl);
    const out = [];
    mosjes.forEach((m) => m.energy.forEach((e) => out.push({ uid: e.uid, sym: E.energySym(e), mosUid: m.uid, mosName: E.nm(m) })));
    return out;
  };

  /* Check and pay: discard exactly n attached Energy (by uid) from the allowed scope. */
  E.pay = function (s, p, uids, n, scope) {
    uids = uids || [];
    const opts = E.payOptions(s, p, scope);
    if (uids.length !== n) {
      if (opts.length === n) uids = opts.map((o) => o.uid); // only one way to pay: pay it automatically
      else throw new Error('Pay exactly ' + n + ' Energy');
    }
    const pl = s.players[p];
    uids.forEach((uid) => {
      if (!opts.some((o) => o.uid === uid)) throw new Error('That Energy cannot pay this cost');
      for (const m of E.mosjesOf(pl)) {
        const i = m.energy.findIndex((e) => e.uid === uid);
        if (i >= 0) { pl.discard.push(m.energy.splice(i, 1)[0]); break; }
      }
    });
    if (n) E.log(s, pl.name + ' discards ' + n + ' Energy to pay.', { p });
  };

  /* Special Energy bonus when attached (RULES.md §5, deck.json). Returns damage healed. */
  const FANS = {
    'kannetje-melk': { heal: 10 },
    'ronald-kip': { heal: 20 },
    'dikke-jonko': { heal: 20, only: ['Gandoe', 'West', 'Michelle', 'Chris', 'Cless'] },
    'varkenspootjes': { heal: 30, only: ['Binti'] }
  };
  /* Ronnie's Kitchen: a Special Energy that removes damage removes 10 more. Ronald's Fles Fireman: a Ronald's attacks +20 this turn.
     Coert's Bong does nothing on attach (its −20 is in the damage maths). */
  E.specialOnAttach = function (s, p, energyInst, mos) {
    if (E.setEnergyOnAttach && E.setEnergyOnAttach(s, p, energyInst, mos)) return 0;   // Turblow, Late Night clicks (sets-abilities.js)
    if (energyInst.id === 'fles-fireman' && E.isFriend(mos, ['Ronald'])) {
      mos.boosts.push(['Fles Fireman', 20]);
      E.log(s, "Ronald's Fles Fireman: " + E.nm(mos) + "'s attacks do +20 this turn.", { p });
      return 0;
    }
    const f = FANS[energyInst.id];
    if (!f) return 0;
    if (f.only && !E.isFriend(mos, f.only)) return 0;
    const heal = f.heal + (E.placeIs(s, 'ronnies-kitchen') ? 10 : 0);
    const healed = E.heal(mos, heal);
    if (healed) E.log(s, E.nm(energyInst) + ': ' + E.nm(mos) + ' heals ' + healed + (heal > f.heal ? " (Ronnie's Kitchen +10)" : '') + '.', { p });
    return healed;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
