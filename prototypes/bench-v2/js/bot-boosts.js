/* Bench v2 bot: boosts, the Piecies that add damage for one turn (24 Dec 2026, Gandalf: "set the bot to target those combos").
   A boost is kept for the turn it makes a Knock Out, and the bot plays no more of them than that takes: the damage is the
   same whenever it lands, so the last moment keeps the choice open. MosjesBot.boostPlan(state, p) → the cards to play now. */
(function (B, E) {
  'use strict';
  /* n: +damage this turn. chance: how often it works (Dobbeltje: 3+). self: the damage it puts on its own Active. cost: Energy to discard. */
  const BOOSTS = { 'te-hard-gaan': { n: 40, self: 10 }, 'super-saiyan-mos': { n: 60, cost: 1 }, 'sleutelpuntje': { n: 60, self: 20 }, 'a-mili': { n: 60, chance: 2 / 3, self: 10 } };
  const KO = 60, CARD = 2;   // a Knock Out in damage (as in bot-value.js); CARD: fewer cards wins a tie
  B.BOOSTS = BOOSTS;
  /* After Dubbele Dosis the first Substance counts twice: the biggest one of the set, and it goes first. */
  const doubled = (pl, set) => (pl.dose ? B.top(set.filter((c) => E.def(c).substance), (c) => BOOSTS[c.id].n) : null);

  /* The chance that the Active Knocks Out their Active this turn, with plus more damage on its attacks. */
  function koChance(s, p, plus) {
    const pl = s.players[p], act = pl.active, def = s.players[E.other(p)].active;
    const up = plus ? Object.assign({}, act, { boosts: act.boosts.concat([['Boost', plus]]) }) : act;
    return E.attackInfo(s, p).reduce((best, x) => (x.ok && !x.calc.noDamage ? Math.max(best, B.outlook(s, p, up, def, x.index).ko) : best), 0);
  }
  /* The same for a set of boosts: every way the ones that roll can fall. */
  function chanceWith(s, p, set) {
    const twice = doubled(s.players[p], set);
    const sure = set.filter((c) => !BOOSTS[c.id].chance).reduce((n, c) => n + BOOSTS[c.id].n, 0) + (twice ? BOOSTS[twice.id].n : 0), dice = set.filter((c) => BOOSTS[c.id].chance);
    let total = 0;
    for (let mask = 0; mask < 1 << dice.length; mask++) {
      let q = 1, plus = sure;
      dice.forEach((c, i) => { const b = BOOSTS[c.id], hit = mask >> i & 1; q *= hit ? b.chance : 1 - b.chance; if (hit) plus += b.n; });
      total += q * koChance(s, p, plus);
    }
    return total;
  }
  /* Can the bot play this boost now: its Active lives through it, and paying for it leaves the attack paid. */
  function usable(s, p, c, att) {
    const pl = s.players[p], act = pl.active, b = BOOSTS[c.id], info = E.playInfo(s, p, c);
    if (!info.ok || E.hpLeft(act) - (act.endDamage || 0) <= (b.self || 0) * E.doseN(pl, c) + 10) return false;
    if (!info.cost) return true;
    const pay = B.pickPayment(s, p, info.cost, 'all');
    return E.canPayAttack(act.energy.filter((e) => pay.indexOf(e.uid) < 0), att.atk.cost);
  }

  /* The boosts to play this turn: the cheapest set that makes the Knock Out. [] = keep them all. */
  B.boostPlan = function (s, p) {
    const pl = s.players[p], att = pl.active && s.players[E.other(p)].active && B.bestAttack(s, p);
    if (!att || att.calc.noDamage) return [];
    const cards = pl.hand.filter((c) => BOOSTS[c.id] && usable(s, p, c, att)).slice(0, 6);
    if (!cards.length) return [];
    const base = koChance(s, p, 0);
    let best = [], most = 0;
    for (let mask = 1; mask < 1 << cards.length && base < 1; mask++) {
      const set = cards.filter((_, i) => mask >> i & 1);
      const price = set.reduce((n, c) => n + CARD + (BOOSTS[c.id].self || 0) / 2 + (BOOSTS[c.id].cost || 0) * 12, 0);
      const v = KO * (chanceWith(s, p, set) - base) - price;
      if (v > most) { most = v; best = set; }
    }
    return best;
  };
  /* Play this boost now? The ones that roll go first: the rest waits for how they fall. */
  B.boostNow = function (s, p, c) {
    const plan = B.boostPlan(s, p), rolls = plan.filter((x) => BOOSTS[x.id].chance);
    const first = doubled(s.players[p], plan);
    return (first ? [first] : rolls.length ? rolls : plan).some((x) => x.uid === c.uid);
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
