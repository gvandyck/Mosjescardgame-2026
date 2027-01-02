/* Bench v2 bot: when to play which Piecie. MosjesBot.piecieMove(state, p) → a play action or null. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  const mos = (s, uid) => E.findMos(s, uid).mos;
  const most = (list, fn) => list.slice().sort((a, b) => fn(b) - fn(a))[0];
  const TOOLS = ['koksmes', 'dumbbells', 'hawaiishirt', 'bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'yoke-pedals', 'boxing-gloves', 'malibu-cola',
    'draaitafels', 'knijpkat', 'rugbybal', 'dancepad', 'jeffreys-plates', 'autoclicker', 'grip-schoenen', 'racestuur', 'youris-beta',
    'chestpress', 'glute-day', 'headset', 'sniper', 'glock-18c', 'as-val', 'red-rebel', 'minimap', 'tezloezoe', 'toploader', 'senor-wests-sombrero', 'gekke-vogels', 'firewall'];

  /* Worth healing n: it takes off most of that, or it saves a Mosje that would be Knocked Out next turn. */
  const heals = (s, p, m, n) => m.damage >= n * 0.65 || (m === s.players[p].active && m.damage >= 20 && B.inDanger(s, p, m) && B.threat(s, p, m) < hpLeft(m) + Math.min(n, m.damage));
  const healed = (s, p, ts, n) => { const t = most(ts.filter((m) => heals(s, p, m, n(m))), (m) => Math.min(n(m), m.damage)); return t ? { target: t.uid } : null; };
  /* Enough HP to take n damage, with what already lands at the end of the turn. */
  const survives = (m, n) => hpLeft(m) - (m.endDamage || 0) > n;

  /* Dubbele Dosis: what to double with it now, looking at the board after it is paid for. 'boost' = a Knock Out that the boosts alone
     don't make, 'drink' = attack 3 times, 'draw' = Pot of Weed for 6. null = keep it. */
  B.dosePlan = function (s, p, c) {
    const pl = s.players[p], act = pl.active, pay = B.pickPayment(s, p, E.def(c).cost, 'all');
    const after = (m) => Object.assign({}, m, { energy: m.energy.filter((e) => pay.indexOf(e.uid) < 0) });
    const mine = Object.assign({}, pl, { dose: true, hand: pl.hand.filter((x) => x !== c), active: act && after(act), bench: pl.bench.map(after) });
    const t = Object.assign({}, s, { players: s.players.map((x, i) => (i === p ? mine : x)) });
    const can = (id) => mine.hand.some((x) => x.id === id && E.playInfo(t, p, x).ok);
    if (B.boostPlan(t, p).some((x) => E.def(x).substance) && !B.boostPlan(s, p).length) return 'boost';
    if (E.attackInfo(t, p).some((x) => x.ok) && (can('rebouleh') || (can('blikje-monsteros') && survives(act, 40)))) return 'drink';
    return can('pot-of-weed') && mine.hand.length <= 5 && pl.deck.length >= 8 ? 'draw' : null;
  };
  /* While a dose waits, these are looked at first. */
  const DOSE_FIRST = ['pot-of-weed', 'blikje-monsteros', 'rebouleh', 'te-hard-gaan', 'sleutelpuntje'];
  /* Boosterpekkie: what +30 for each Mosje or Special Energy in the top 3 adds to this attack (the share in your own list). */
  B.pullGain = function (s, p, att) {
    const pl = s.players[p], act = pl.active, def = s.players[E.other(p)].active;
    const q = pl.deck.filter(E.FX.isPull).length / Math.max(1, pl.deck.length);
    const v = (n) => { const o = B.outlook(s, p, Object.assign({}, act, { boosts: act.boosts.concat([['Boosterpekkie', n]]) }), def, att.index); return o.dmg + 60 * o.ko; };
    return [1, 3, 3, 1].reduce((sum, k, h) => sum + k * Math.pow(q, h) * Math.pow(1 - q, 3 - h) * v(30 * h), 0) - v(0);
  };
  /* Bong Hit Demolition: the Energy or tool they miss most. An Energy of their Active counts for the damage it stops next turn. */
  B.stripPick = function (s, p, ts) {
    const q = E.other(p), opp = s.players[q], act = s.players[p].active, now = act ? B.threat(s, p, act) : 0, all = [];
    const without = (t, e) => { const m = Object.assign({}, t, { energy: t.energy.filter((x) => x !== e) }); return B.threat(Object.assign({}, s, { players: s.players.map((pl, i) => (i === q ? Object.assign({}, pl, { active: m }) : pl)) }), p, act); };
    ts.forEach((t) => {
      const front = t === opp.active;
      t.tools.forEach((c) => all.push({ v: (front ? 30 : 20), target: t.uid, toolUid: c.uid }));
      t.energy.forEach((e) => all.push({ v: (front && act ? now - without(t, e) : 0) + Math.max(0, B.energyValue(t, t.energy) - B.energyValue(t, t.energy.filter((x) => x !== e))) / (front ? 4 : 6), target: t.uid, toolUid: e.uid }));
    });
    const best = most(all, (x) => x.v);
    return best && best.v > 0 ? { target: best.target, toolUid: best.toolUid } : null;
  };

  /* The target uid for card c (or null = don't play it now). info = E.playInfo. att = the bot's best attack. */
  function plan(s, p, c, info, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], act = pl.active;
    const ts = (info.targets || []).map((u) => mos(s, u));
    switch (c.id) {
      case 'te-hard-gaan': case 'super-saiyan-mos': case 'sleutelpuntje': case 'a-mili': return B.boostNow(s, p, c) ? {} : null;   // bot-boosts.js
      case 'laat-me-chillen': return act && !(att && att.calc.ko) && B.threat(s, p, act) >= Math.min(40, hpLeft(act)) ? {} : null;
      case 'kleine-taks': {   // not on an Active the attack Knocks Out anyway
        const on = ts.filter((m) => !(att && att.calc.ko && m === opp.active)), ko = most(on.filter((m) => hpLeft(m) <= E.KLEINE_TAKS_N), (m) => m.energy.length * 20 + hpLeft(m));
        const t = ko || most(on, (m) => -hpLeft(m));
        return t ? { target: t.uid } : null;
      }
      case 'harde-didde': {   // not on an Active the attack Knocks Out anyway
        const t = (!(att && att.calc.ko) && ts.find((m) => m === opp.active)) || most(ts.filter((m) => m !== opp.active), (m) => m.energy.length * 20 + E.def(m).hp);
        return t ? { target: t.uid } : null;
      }
      case 'protein-shake': return healed(s, p, ts, () => 90);
      /* Who eats can't attack this turn: the Active only when it has no attack, or when the pizza keeps it in and the attack is no Knock Out. */
      case 'texas-pizza': return healed(s, p, ts.filter((m) => m !== act || !att || (!att.calc.ko && B.inDanger(s, p, m) && B.threat(s, p, m) < hpLeft(m) + Math.min(E.pizzaHeals(m), m.damage))), E.pizzaHeals);
      case 'kan-het': { const t = ts.filter((m) => m.damage >= 40 && hpLeft(m) > 10)[0]; return t ? { target: t.uid } : null; }
      case 'pot-of-weed': return pl.hand.length <= 5 && pl.deck.length >= 4 ? {} : null;
      /* 19 Dec 2026: Larry, Stripje, Grammetje work over 3 turns (10 damage a turn at worst): a Mosje that will be around. */
      case 'stripje-bennies': { const t = most(ts, hpLeft); return t && hpLeft(t) > 40 && pl.hand.length <= 4 && pl.deck.length >= 6 ? { target: t.uid } : null; }
      case 'larry-zegeltje': { const t = most(ts.filter((m) => m.damage >= 20 && hpLeft(m) > 30), (m) => m.damage); return t ? { target: t.uid } : null; }
      case 'grammetje-pieter': { const t = most(ts.filter((m) => m.damage >= 30 && hpLeft(m) > 20), (m) => m.damage); return t ? { target: t.uid } : null; }
      /* Tikker: both discard 1, then draw 1. Only with a cheap card to throw away (or an empty hand), and when they have one to lose. */
      case 'tikker': { const rest = pl.hand.filter((x) => x.uid !== c.uid); return opp.hand.length && pl.deck.length >= 4 && (!rest.length || rest.some((x) => B.cardValue(x) < 25)) ? {} : null; }
      case 'rebouleh': return E.attackInfo(s, p).some((x) => x.ok) ? {} : null;
      case 'blikje-monsteros': return E.attackInfo(s, p).some((x) => x.ok) && survives(act, 20 * E.doseN(pl, c)) ? {} : null;
      /* Worth it when its damage (E.WARM_MELK_N) finishes their Active, or when it stops an attack that hurts (not when ours Knocks it Out). */
      case 'warm-kannetje-melk': return hpLeft(opp.active) <= E.WARM_MELK_N || (!(att && att.calc.ko) && act && B.lockSaves(s, p, act) >= 30) ? {} : null;
      case 'broodje-doner': { const t = most(ts, (m) => m.damage); return t.damage >= 30 ? { target: t.uid } : null; }
      case 'chefs-special': return healed(s, p, ts, () => 30);
      case 'dikke-taks': return E.mosjesOf(opp).length >= 2 || E.mosjesOf(opp).some((m) => hpLeft(m) <= E.DIKKE_TAKS_N) ? {} : null;
      case 'dubbele-dosis': return B.dosePlan(s, p, c) ? {} : null;
      /* 9 Dec set cards */
      case 'magicprompt': return {};
      case 'zwoele-ming-power': return pl.deck.some((x) => E.def(x).kind === 'place') && !pl.hand.some((x) => E.def(x).kind === 'place') ? {} : null;
      case 'roast-boekje': case 'night-vision': return opp.hand.length >= 2 || (c.id === 'night-vision' && opp.hand.length && E.hasMosje(pl, 'fps-coert') && pl.deck.length > 6) ? {} : null;
      case 'track-highscore': return pl.deck.length >= 3 ? {} : null;
      case 'boosterpackkie': return att && !att.calc.ko && B.pullGain(s, p, att) >= 20 ? {} : null;   // the attack still pays (piecieMove)
      /* Doorroken (20 Dec 2026): heal the most hurt Mosje; it costs Energy, so only when there is something to heal (24 Dec 2026). */
      case 'dikke-jonko': return healed(s, p, ts, () => 60 * E.doseN(pl, c));
      case 'affoe': return healed(s, p, ts, () => 40 * E.doseN(pl, c));
      case 'straffoe': { const t = most(ts, (m) => m.damage); return t && t.damage >= 10 && hpLeft(act) > 10 ? { target: t.uid } : null; }
      /* Only when there is something to protect: a tool, a Mosje that is nearly done, or damage still to come. */
      case 'afblijven': return E.mosjesOf(pl).some((m) => m.tools.length || m.endDamage || hpLeft(m) <= 30) ? {} : null;
      case 'mouse': return pl.deck.length >= 4 ? {} : null;   // draws 1 and fetches a Keyboard, free
      case 'keyboard': return pl.bench.length < 3 && pl.deck.some((x) => E.def(x).kind === 'mosje' && E.def(x).type === 'Digital') ? {} : null;
      case 'tempiecie': return pl.discard.some((x) => ['harde-didde', 'super-saiyan-mos', 'protein-shake', 'texas-pizza'].indexOf(x.id) >= 0) ? {} : null;
      case 'stookerino': case 'jantje-jantje': return opp.hand.length >= 2 ? {} : null;
      case 'bong-hit-demolition': return B.stripPick(s, p, ts);
      case 'de-belt': { const t = ts.find((m) => m === opp.active) || ts[0]; return { target: t.uid }; }
      /* When their Place does them some good now, or stops the bot's own Snelle. */
      case 'slecht-gezet': return B.placeWorth(s, E.other(p)) > 0 || E.placeOf(s, E.other(p)).id === 'dooie-boel' && pl.hand.some((x) => E.def(x).kind === 'snelle') ? {} : null;
      case 'shhh-popo': return B.placeWorth(s, p) > 0 ? {} : null;
      case 'lichten-aan': return act && B.threat(s, p, act) >= 40 ? {} : null;   // as soon as they can really hit: 3 turns are worth most early
      default:
        if (TOOLS.indexOf(c.id) >= 0) { const t = B.toolTarget(s, p, c, ts, att); return t ? { target: t.uid } : null; }   // bot-tools.js
        return null;
    }
  }

  /* Is card c worth Energy that a Mosje needs? Only when it Knocks Out now (the card itself, or the attack with it), or a tool
     that brings more than the Energy (bot-tools.js). Energy nobody needs is always fine (B.spare). Measured 24 Dec 2026: 12 cards
     did worse than a blank card before this. */
  function worthEnergy(s, p, c, extra, att, paid) {
    const pl = s.players[p], opp = s.players[E.other(p)], t = extra.target && mos(s, extra.target);
    switch (c.id) {
      case 'harde-didde': case 'dikke-jonko': case 'affoe': return true;
      case 'kleine-taks': return hpLeft(t) <= E.KLEINE_TAKS_N;
      case 'dikke-taks': return E.mosjesOf(opp).some((m) => hpLeft(m) <= E.DIKKE_TAKS_N);
      case 'warm-kannetje-melk': return hpLeft(opp.active) <= E.WARM_MELK_N || (B.inDanger(s, p, pl.active) && B.lockSaves(s, p, pl.active) >= 60);
      case 'super-saiyan-mos': return true;   // only played when it is part of a Knock Out (bot-boosts.js)
      case 'dubbele-dosis': return B.dosePlan(s, p, c) !== 'draw';
      case 'boosterpackkie': return B.pullGain(s, p, att) >= 40;
      case 'pot-of-weed': case 'magicprompt': return pl.hand.length <= 3;
      case 'jantje-jantje': case 'roast-boekje': return false;
      default: return !!t && TOOLS.indexOf(c.id) >= 0 && B.toolPays(s, p, c, t, paid, att);
    }
  }

  B.piecieMove = function (s, p) {
    const pl = s.players[p];
    const att = B.bestAttack(s, p);
    const hand = pl.dose ? pl.hand.slice().sort((a, b) => DOSE_FIRST.indexOf(b.id) - DOSE_FIRST.indexOf(a.id)) : pl.hand;
    for (const c of hand) {
      if (E.def(c).kind !== 'piecie') continue;
      const info = E.playInfo(s, p, c);
      if (!info.ok) continue;
      const pay = B.pickPayment(s, p, info.cost, 'all');   // info.cost: the cheapest target
      // keep the Energy the Active needs for its attack
      if (info.cost && att) {
        const left = pl.active.energy.filter((e) => pay.indexOf(e.uid) < 0);
        if (!E.canPayAttack(left, att.atk.cost)) continue;
      }
      const extra = plan(s, p, c, info, att);
      if (!extra) continue;
      const paid = info.costs && extra.target ? B.pickPayment(s, p, info.costs[extra.target], 'all', extra.target) : pay;   // a tool can cost less on one Mosje; not the tool's own Mosje
      if (paid.length && !B.spare(s, p, paid) && !worthEnergy(s, p, c, extra, att, paid)) continue;
      return Object.assign({ type: 'play', uid: c.uid, pay: paid }, B.tossFor(s, p, c), extra);
    }
    return null;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
