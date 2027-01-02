/* Bench v2 engine: Energy and costs. RULES.md §5, §6. */
(function (E) {
  'use strict';
  const LETTER = { Physical: 'P', Digital: 'D', Creative: 'C' };

  /* DOSE (Dubbele Dosis; Gandalf, 2 Jan 2027: "double any substance effect (pay like normal - so twice)"). pl.dose = it waits for
     this player's next Substance, the opponent's turn too. doseN: how often that card's cost is paid, 2 or 1. useDose: the card is
     played or attached now, so the dose is used up and sits on the card as card.x2, until it leaves play. x2: what its numbers are
     multiplied by. "Can't attack next turn" does not get longer, as with two copies of the card. */
  E.doseN = (pl, inst) => (pl && pl.dose && E.def(inst).substance ? 2 : 1);
  E.useDose = function (s, p, inst) {
    const pl = s.players[p];
    delete inst.x2;
    if (E.doseN(pl, inst) < 2) return false;
    pl.dose = false; inst.x2 = true;
    E.log(s, 'Dubbele Dosis: ' + E.nm(inst) + ' works twice.', { p });
    return true;
  };
  E.x2 = (inst) => (inst.x2 ? 2 : 1);

  /* Pip symbol for an attached Energy card: P / D / C for Basic, S for Special. */
  E.energySym = function (inst) {
    const d = E.def(inst);
    return d.energy === 'basic' ? LETTER[d.type] : 'S';
  };

  /* ENERGY_DOUBLE: Turblow counts as 2 Energy (deck.json "counts"). energySyms: one symbol for each Energy it counts as. */
  E.energyN = (inst) => (E.def(inst).counts ? E.def(inst).counts * E.x2(inst) : 1);
  E.energySyms = (energy) => energy.reduce((out, e) => out.concat(Array(E.energyN(e)).fill(E.energySym(e))), []);
  E.energyOn = (m) => m.energy.reduce((n, e) => n + E.energyN(e), 0);

  /* Can these attached Energy cards pay this attack cost? Typed pips need Basic of that type;
     '*' pips take anything left over (Special Energy only ever pays '*'). Elites ("paysAll") is 1 Energy of any type. */
  E.wildEnergy = (energy) => energy.filter((e) => E.def(e).paysAll).length;
  /* What an attack costs with this Energy attached. Shadowboxen (1 Jan 2027, Gandoe's stamina): 1 less, the pip he can't pay himself first. */
  E.attackCost = function (energy, cost) {
    if (!energy.some((e) => e.id === 'shadowboxen')) return cost;
    const have = E.energySyms(energy);
    let off = cost.findIndex((sym) => { if (sym === '*') return false; const i = have.indexOf(sym); if (i < 0) return true; have.splice(i, 1); return false; });
    if (off < 0) off = cost.length - 1;
    return cost.filter((_, i) => i !== off);
  };
  E.canPayAttack = function (energy, cost) {
    cost = E.attackCost(energy, cost);
    if (energy.some((e) => e.all)) return true;   // Elites (31 Dec 2026): all Energy for any attack on the turn it is attached
    const basic = { P: 0, D: 0, C: 0 };
    let special = 0, wild = E.wildEnergy(energy);   // wild: also among the specials, for what is left
    E.energySyms(energy).forEach((sym) => { if (sym === 'S') special++; else basic[sym]++; });
    let any = 0;
    for (const sym of cost) {
      if (sym === '*') { any++; continue; }
      if (basic[sym] <= 0) { if (wild-- <= 0) return false; special--; continue; }
      basic[sym]--;
    }
    return basic.P + basic.D + basic.C + special >= any;
  };

  /* Every Energy a player could discard to pay a cost, with the Mosje it sits on. scope 'all' | 'active' | the uid of one Mosje */
  E.payOptions = function (s, p, scope) {
    const pl = s.players[p];
    const mosjes = scope === 'active' ? (pl.active ? [pl.active] : []) : E.mosjesOf(pl).filter((m) => scope === 'all' || m.uid === scope);
    const out = [];
    mosjes.forEach((m) => m.energy.forEach((e) => out.push({ uid: e.uid, sym: E.energySym(e), n: E.energyN(e), mosUid: m.uid, mosName: E.nm(m) })));
    return out;
  };

  /* Do these cards (payOptions) pay n: enough, and not one card more than it takes. A Turblow may pay a cost of 1. */
  E.paysExactly = function (opts, n) {
    const sum = opts.reduce((k, o) => k + o.n, 0);
    return sum >= n && opts.every((o) => sum - o.n < n);
  };

  /* Check and pay: discard n attached Energy (by uid) from the allowed scope. */
  E.pay = function (s, p, uids, n, scope) {
    uids = uids || [];
    const opts = E.payOptions(s, p, scope);
    if (uids.length !== new Set(uids).size || !E.paysExactly(opts.filter((o) => uids.indexOf(o.uid) >= 0), n)) {
      if (E.paysExactly(opts, n)) uids = opts.map((o) => o.uid); // only one way to pay: pay it automatically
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

  /* DISCARD_COST (Gandalf, 2 Jan 2027: "throw away 1 card from your hand to activate"): deck.json "discardCost", on top of the
     Energy cost. tossOptions: the cards that can go, every other card in the hand. canToss: are there enough? */
  E.discardCost = (inst, pl) => (E.def(inst).discardCost || 0) * E.doseN(pl, inst);
  E.tossOptions = (pl, inst) => pl.hand.filter((c) => c.uid !== inst.uid);
  E.canToss = (pl, inst) => E.tossOptions(pl, inst).length >= E.discardCost(inst, pl);
  /* Which cards go for inst: the picked uids, or all of them when that is the only way. Throws before anything is paid. */
  E.tossPick = function (pl, inst, uids) {
    const n = E.discardCost(inst, pl), all = E.tossOptions(pl, inst).map((c) => c.uid);
    uids = n ? uids || [] : [];
    if (uids.length === n && new Set(uids).size === n && uids.every((u) => all.indexOf(u) >= 0)) return uids;
    if (!uids.length && all.length === n) return all;
    throw new Error('Pick ' + n + ' card' + (n > 1 ? 's' : '') + ' from your hand to discard');
  };
  E.toss = function (s, p, inst, uids) {
    const pl = s.players[p];
    uids.forEach((u) => {
      const c = E.takeFromHand(pl, u);
      pl.discard.push(c);
      E.log(s, pl.name + ' discards ' + E.nm(c) + ' to play ' + E.nm(inst) + '.', { p });
    });
  };

  /* Special Energy bonus when attached (RULES.md §5, deck.json). Returns damage healed. */
  const FANS = {
    'kannetje-melk': { heal: 40 },
    'ronald-kip': { heal: 60 },
    'varkenspootjes': { heal: 90, only: ['Binti'] }
  };
  /* Ronnie's Kitchen: a Special Energy that removes damage removes 30 more. Ronald's Fles Fireman: a Ronald's attacks +60 this turn.
     Coert's Bong does nothing on attach (its −40 is in the damage maths). */
  E.specialOnAttach = function (s, p, energyInst, mos) {
    if (E.setEnergyOnAttach && E.setEnergyOnAttach(s, p, energyInst, mos)) return 0;   // Late Night clicks (sets-abilities.js)
    if (energyInst.id === 'fles-fireman' && E.isFriend(mos, ['Ronald'])) {
      const n = 60 * E.x2(energyInst);
      mos.boosts.push(['Fles Fireman', n]);
      E.log(s, "Ronald's Fles Fireman: " + E.nm(mos) + "'s attacks do +" + n + ' this turn.', { p });
      return 0;
    }
    /* Dikke Jonko is a Piecie since 20 Dec 2026 (Doorroken, sets-piecies.js): no Energy code here. */
    const f = FANS[energyInst.id];
    if (!f) return 0;
    if (f.only && !E.isFriend(mos, f.only)) return 0;
    const heal = f.heal + (E.placeIs(s, 'ronnies-kitchen', p) ? 30 : 0);
    const healed = E.heal(mos, heal);
    if (healed) E.log(s, E.nm(energyInst) + ': ' + E.nm(mos) + ' heals ' + healed + (heal > f.heal ? " (Ronnie's Kitchen +30)" : '') + '.', { p });
    return healed;
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
