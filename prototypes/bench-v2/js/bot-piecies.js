/* Bench v2 bot: when to play which Piecie. MosjesBot.piecieMove(state, p) → a play action or null. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  const mos = (s, uid) => E.findMos(s, uid).mos;
  const most = (list, fn) => list.slice().sort((a, b) => fn(b) - fn(a))[0];
  const TOOLS = ['koksmes', 'dumbbells', 'hawaiishirt', 'bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'yoke-pedals', 'boxing-gloves', 'malibu-cola',
    'draaitafels', 'knijpkat', 'rugbybal', 'dancepad', 'jeffreys-plates', 'autoclicker', 'grip-schoenen', 'racestuur', 'youris-beta',
    'chestpress', 'tezloezoe', 'toploader', 'senor-wests-sombrero', 'gekke-vogels', 'firewall'];

  /* Tools that make attacks hit harder, and the friends who get more out of them. */
  const HITS = { 'koksmes': ['Ronald'], 'yoke-pedals': ['Coert'], 'boxing-gloves': ['Gandoe', 'Michelle'], 'racestuur': ['West'], 'jeffreys-plates': ['Jeffrey'], 'malibu-cola': [] };
  /* Worth healing n: it takes off most of that, or it saves a Mosje that would be Knocked Out next turn. */
  const heals = (s, p, m, n) => m.damage >= n * 0.65 || (m === s.players[p].active && m.damage >= 20 && B.inDanger(s, p, m) && B.threat(s, p, m) < hpLeft(m) + Math.min(n, m.damage));
  const healed = (s, p, ts, n) => { const t = most(ts.filter((m) => heals(s, p, m, n(m))), (m) => Math.min(n(m), m.damage)); return t ? { target: t.uid } : null; };
  /* Enough HP to take n damage, with what already lands at the end of the turn. */
  const survives = (m, n) => hpLeft(m) - (m.endDamage || 0) > n;

  /* The target uid for card c (or null = don't play it now). info = E.playInfo. att = the bot's best attack. */
  function plan(s, p, c, info, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], act = pl.active;
    const ts = (info.targets || []).map((u) => mos(s, u));
    switch (c.id) {
      case 'te-hard-gaan': return att && survives(act, 20) && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'super-saiyan-mos': return att && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'laat-me-chillen': return act && !(att && att.calc.ko) && B.threat(s, p, act) >= Math.min(40, hpLeft(act)) ? {} : null;
      case 'kleine-taks': { const ko = most(ts.filter((m) => hpLeft(m) <= 60), (m) => m.energy.length * 20 + hpLeft(m)); return { target: (ko || most(ts, (m) => -hpLeft(m))).uid }; }
      case 'harde-didde': {   // not on an Active the attack Knocks Out anyway
        const t = (!(att && att.calc.ko) && ts.find((m) => m === opp.active)) || most(ts.filter((m) => m !== opp.active), (m) => m.energy.length * 20 + E.def(m).hp);
        return t ? { target: t.uid } : null;
      }
      case 'protein-shake': return healed(s, p, ts, () => 90);
      case 'texas-pizza': return healed(s, p, ts, (m) => (E.isFriend(m, ['Coert']) ? 120 : 60));
      case 'kan-het': { const t = ts.filter((m) => m.damage >= 40 && hpLeft(m) > 10)[0]; return t ? { target: t.uid } : null; }
      case 'sleutelpuntje': return att && survives(act, 20) && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'pot-of-weed': return pl.hand.length <= 5 && pl.deck.length >= 4 ? {} : null;
      /* 19 Dec 2026: Larry, Stripje, Grammetje work over 3 turns (10 damage a turn at worst): a Mosje that will be around. */
      case 'stripje-bennies': { const t = most(ts, hpLeft); return t && hpLeft(t) > 40 && pl.hand.length <= 4 && pl.deck.length >= 6 ? { target: t.uid } : null; }
      case 'larry-zegeltje': { const t = most(ts.filter((m) => m.damage >= 20 && hpLeft(m) > 30), (m) => m.damage); return t ? { target: t.uid } : null; }
      case 'grammetje-pieter': { const t = most(ts.filter((m) => m.damage >= 30 && hpLeft(m) > 20), (m) => m.damage); return t ? { target: t.uid } : null; }
      /* Tikker costs an attack, so the bot only gives it to a hurt Mosje on de Bank. */
      case 'tikker': { const t = most(ts.filter((m) => m !== act && m.damage >= 30), (m) => m.damage); return t ? { target: t.uid } : null; }
      case 'rebouleh': return E.attackInfo(s, p).some((x) => x.ok) ? {} : null;
      case 'blikje-monsteros': return E.attackInfo(s, p).some((x) => x.ok) && survives(act, 20) ? {} : null;
      /* Worth it when they are about to be able to use that attack, or its damage (E.WARM_MELK_N) finishes the Mosje. */
      case 'warm-kannetje-melk': return hpLeft(opp.active) <= E.WARM_MELK_N || opp.active.energy.length >= E.dearestAttack(opp.active).cost.length - 1 ? {} : null;
      case 'broodje-doner': { const t = most(ts, (m) => m.damage); return t.damage >= 30 ? { target: t.uid } : null; }
      case 'chefs-special': return healed(s, p, ts, () => 30);
      case 'dikke-taks': return E.mosjesOf(opp).length >= 2 || E.mosjesOf(opp).some((m) => hpLeft(m) <= E.DIKKE_TAKS_N) ? {} : null;
      case 'dubbele-dosis': { const d = att && E.diceOf(act, att.atk); return d && !d.combo && !d.reveal ? {} : null; }
      /* 9 Dec set cards */
      case 'magicprompt': return pl.deck.some((x) => E.isTool(x) && E.mosjesOf(pl).some((m) => E.toolFits(m, x))) ? {} : null;
      case 'zwoele-ming-power': return pl.deck.some((x) => E.def(x).kind === 'place') && !pl.hand.some((x) => E.def(x).kind === 'place') ? {} : null;
      case 'roast-boekje': case 'night-vision': return opp.hand.length >= 2 ? {} : null;
      case 'track-highscore': case 'minimap': return pl.deck.length >= 3 ? {} : null;
      case 'boosterpackkie': return pl.deck.length >= 4 && pl.hand.length <= 6 ? {} : null;
      case 'a-mili': return att && survives(act, 20) && !att.calc.ko && !att.calc.noDamage ? {} : null;
      /* Doorroken (20 Dec 2026): heal the most hurt Mosje; it costs Energy, so only when there is something to heal (24 Dec 2026). */
      case 'dikke-jonko': return healed(s, p, ts, () => 40);
      case 'affoe': return healed(s, p, ts, () => 20);
      case 'straffoe': { const t = most(ts, (m) => m.damage); return t && t.damage >= 10 && hpLeft(act) > 10 ? { target: t.uid } : null; }
      /* Only when there is something to protect: a tool, a Mosje that is nearly done, or damage still to come. */
      case 'afblijven': return E.mosjesOf(pl).some((m) => m.tools.length || m.endDamage || hpLeft(m) <= 30) ? {} : null;
      case 'mouse': case 'keyboard': return pl.bench.length < 3 && pl.deck.some((x) => E.def(x).kind === 'mosje' && E.def(x).type === 'Digital') ? {} : null;
      case 'tempiecie': return pl.discard.some((x) => ['harde-didde', 'super-saiyan-mos', 'protein-shake', 'texas-pizza'].indexOf(x.id) >= 0) ? {} : null;
      case 'stookerino': case 'jantje-jantje': return opp.hand.length >= 2 ? {} : null;
      case 'bong-hit-demolition': { const t = most(ts, (m) => (m === opp.active ? 10 : 0) + m.tools.length); return { target: t.uid, toolUid: t.tools[0].uid }; }
      case 'de-belt': { const t = ts.find((m) => m === opp.active) || ts[0]; return { target: t.uid }; }
      case 'slecht-gezet': { const own = s.place && s.place.owner === p; return own ? null : {}; }
      case 'shhh-popo': return s.place && s.place.owner === p ? {} : null;
      default:
        if (TOOLS.indexOf(c.id) >= 0) {
          const pet = (m) => E.PETS[c.id] && E.petReduction(c.id, m) === E.PET_CUT.fan;
          const doomed = act && pl.bench.length && !(att && att.calc.ko) && B.inDanger(s, p, act);
          /* Plates: no attack the turn they go on, so not on a Jeffrey that is ready to hit. */
          const ok = c.id === 'jeffreys-plates' && att && !att.calc.noDamage ? ts.filter((m) => m !== act) : ts;
          if (!ok.length) return null;
          const t = most(ok, (m) => (c.id === 'hawaiishirt' ? 10 * E.retreatCost(m) + (E.isFriend(m, ['Coert']) ? 20 : 0)
            : (pet(m) || (HITS[c.id] && E.isFriend(m, HITS[c.id])) ? 4 : 0) + (m === act ? (doomed ? 0 : 3) : 0) + (E.def(m).attacks.some((x) => E.canPayAttack(m.energy, x.cost)) ? 2 : 0)));
          if (c.id === 'hawaiishirt' && E.retreatCost(t) === 0) return null;
          return { target: t.uid };
        }
        return null;
    }
  }

  /* What a damage tool adds to an attack: [anyone, its friend]. */
  const PLUS = { 'koksmes': [20, 40], 'boxing-gloves': [30, 60], 'yoke-pedals': [60, 90], 'racestuur': [0, 30] };
  /* Is card c worth Energy that a Mosje needs? Only when it Knocks Out now (the card itself, or the attack with it).
     Energy nobody needs is always fine (B.spare). Measured 24 Dec 2026: 12 cards did worse than a blank card before this. */
  function worthEnergy(s, p, c, extra, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], t = extra.target && mos(s, extra.target);
    const makesKo = (n) => !!att && att.calc.total !== null && !att.calc.ko && att.calc.total + n >= hpLeft(opp.active);
    switch (c.id) {
      case 'harde-didde': case 'dikke-jonko': case 'affoe': return true;
      case 'kleine-taks': return hpLeft(t) <= 60;
      case 'dikke-taks': return E.mosjesOf(opp).some((m) => hpLeft(m) <= E.DIKKE_TAKS_N);
      case 'warm-kannetje-melk': return hpLeft(opp.active) <= E.WARM_MELK_N;
      case 'super-saiyan-mos': return makesKo(60);
      case 'dubbele-dosis': return !!att && !att.calc.ko && att.calc.canKo;
      case 'pot-of-weed': return pl.hand.length <= 3;
      case 'jantje-jantje': case 'roast-boekje': return false;
      default: return !!PLUS[c.id] && t === pl.active && makesKo(PLUS[c.id][E.isFriend(t, HITS[c.id]) ? 1 : 0]);
    }
  }

  B.piecieMove = function (s, p) {
    const pl = s.players[p];
    const att = B.bestAttack(s, p);
    for (const c of pl.hand) {
      if (E.def(c).kind !== 'piecie') continue;
      const info = E.playInfo(s, p, c);
      if (!info.ok) continue;
      const pay = B.pickPayment(s, p, info.cost, 'all');
      // keep the Energy the Active needs for its attack
      if (info.cost && att) {
        const left = pl.active.energy.filter((e) => pay.indexOf(e.uid) < 0);
        if (!E.canPayAttack(left, att.atk.cost)) continue;
      }
      const extra = plan(s, p, c, info, att);
      if (!extra) continue;
      const paid = info.costs && extra.target ? B.pickPayment(s, p, info.costs[extra.target], 'all') : pay;   // Terras Aad
      if (paid.length && !B.spare(s, p, paid) && !worthEnergy(s, p, c, extra, att)) continue;
      return Object.assign({ type: 'play', uid: c.uid, pay: paid }, extra);
    }
    return null;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
