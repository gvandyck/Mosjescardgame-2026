/* Bench v2 bot: when to play which Piecie. MosjesBot.piecieMove(state, p) → a play action or null. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  const mos = (s, uid) => E.findMos(s, uid).mos;
  const most = (list, fn) => list.slice().sort((a, b) => fn(b) - fn(a))[0];
  const TOOLS = ['koksmes', 'dumbbells', 'hawaiishirt', 'bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'yoke-pedals', 'boxing-gloves', 'malibu-cola',
    'draaitafels', 'knijpkat', 'rugbybal', 'dancepad', 'jeffreys-plates', 'autoclicker', 'grip-schoenen', 'racestuur', 'youris-beta',
    'chestpress', 'tezloezoe', 'toploader', 'senor-wests-sombrero', 'gekke-vogels', 'firewall'];

  /* The target uid for card c (or null = don't play it now). info = E.playInfo. att = the bot's best attack. */
  function plan(s, p, c, info, att) {
    const pl = s.players[p], opp = s.players[E.other(p)], act = pl.active;
    const ts = (info.targets || []).map((u) => mos(s, u));
    switch (c.id) {
      case 'te-hard-gaan': return att && hpLeft(act) > 20 && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'super-saiyan-mos': return att && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'laat-me-chillen': return act && act.damage >= 30 && !(att && att.calc.ko) ? {} : null;
      case 'kleine-taks': return { target: most(ts, (m) => -hpLeft(m)).uid };
      case 'harde-didde': { const t = ts.find((m) => m === opp.active) || ts[0]; return { target: t.uid }; }
      case 'protein-shake': case 'texas-pizza': { const t = most(ts, (m) => m.damage); return t.damage >= 20 ? { target: t.uid } : null; }
      case 'kan-het': { const t = ts.filter((m) => m.damage >= 40 && hpLeft(m) > 10)[0]; return t ? { target: t.uid } : null; }
      case 'sleutelpuntje': return att && hpLeft(act) > 20 && !att.calc.ko && !att.calc.noDamage ? {} : null;
      case 'pot-of-weed': return pl.hand.length <= 5 && pl.deck.length >= 4 ? {} : null;
      /* 19 Dec 2026: Larry, Stripje, Grammetje work over 3 turns (10 damage a turn at worst): a Mosje that will be around. */
      case 'stripje-bennies': { const t = most(ts, hpLeft); return t && hpLeft(t) > 40 && pl.hand.length <= 4 && pl.deck.length >= 6 ? { target: t.uid } : null; }
      case 'larry-zegeltje': { const t = most(ts.filter((m) => m.damage >= 20 && hpLeft(m) > 30), (m) => m.damage); return t ? { target: t.uid } : null; }
      case 'grammetje-pieter': { const t = most(ts.filter((m) => m.damage >= 30 && hpLeft(m) > 20), (m) => m.damage); return t ? { target: t.uid } : null; }
      /* Tikker costs an attack, so the bot only gives it to a hurt Mosje on de Bank. */
      case 'tikker': { const t = most(ts.filter((m) => m !== act && m.damage >= 30), (m) => m.damage); return t ? { target: t.uid } : null; }
      case 'rebouleh': return E.attackInfo(s, p).some((x) => x.ok) ? {} : null;
      case 'blikje-monsteros': return E.attackInfo(s, p).some((x) => x.ok) && hpLeft(act) > 20 ? {} : null;
      /* Worth it when they are about to be able to use that attack, or its damage (E.WARM_MELK_N) finishes the Mosje. */
      case 'warm-kannetje-melk': return hpLeft(opp.active) <= E.WARM_MELK_N || opp.active.energy.length >= E.dearestAttack(opp.active).cost.length - 1 ? {} : null;
      case 'broodje-doner': { const t = most(ts, (m) => m.damage); return t.damage >= 30 ? { target: t.uid } : null; }
      case 'chefs-special': { const t = most(ts, (m) => m.damage); return { target: t.uid }; }
      case 'dikke-taks': return E.mosjesOf(opp).length >= 2 || E.mosjesOf(opp).some((m) => hpLeft(m) <= E.DIKKE_TAKS_N) ? {} : null;
      case 'dubbele-dosis': { const d = att && E.diceOf(act, att.atk); return d && !d.combo && !d.reveal ? {} : null; }
      /* 9 Dec set cards */
      case 'magicprompt': return pl.deck.some((x) => E.isTool(x) && E.mosjesOf(pl).some((m) => E.toolFits(m, x))) ? {} : null;
      case 'zwoele-ming-power': return pl.deck.some((x) => E.def(x).kind === 'place') && !pl.hand.some((x) => E.def(x).kind === 'place') ? {} : null;
      case 'roast-boekje': case 'night-vision': return opp.hand.length >= 2 ? {} : null;
      case 'track-highscore': case 'minimap': return pl.deck.length >= 3 ? {} : null;
      case 'boosterpackkie': return pl.deck.length >= 4 && pl.hand.length <= 6 ? {} : null;
      case 'a-mili': return att && hpLeft(act) > 20 && !att.calc.ko && !att.calc.noDamage ? {} : null;
      /* Doorroken (20 Dec 2026): heal the most hurt Mosje; the search keeps the chain going, so play even at low damage. */
      case 'dikke-jonko': case 'affoe': return { target: most(ts, (m) => m.damage).uid };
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
          const fan = ts.find((m) => E.PETS[c.id] && E.petReduction(c.id, m) === E.PET_CUT.fan);
          const t = c.id === 'hawaiishirt' ? most(ts, (m) => E.retreatCost(m) + (E.isFriend(m, ['Coert']) ? 2 : 0)) : fan || ts.find((m) => m === act) || ts[0];
          if (c.id === 'hawaiishirt' && E.retreatCost(t) === 0) return null;
          return { target: t.uid };
        }
        return null;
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
      return Object.assign({ type: 'play', uid: c.uid, pay: paid }, extra);
    }
    return null;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
