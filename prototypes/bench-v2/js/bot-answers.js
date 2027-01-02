/* Bench v2 bot: answers to questions in the queue (choose Active, promote, Snelle, DJ's reroll, double or nothing, choices).
   MosjesBot.answer(state, p) → an action, or null when the head of the queue isn't for p. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  /* How much a card is worth keeping (Stookerino: discard the cheapest; Jantje: take the best). */
  const VALUE = { mosje: 3, energy: 2, place: 1, piecie: 4, snelle: 4 };
  B.cardValue = (c) => { const d = E.def(c); return (VALUE[d.kind] || 1) * 10 + (d.cost || 0) * 5 + (d.kind === 'energy' && d.energy === 'special' ? 3 : 0); };

  /* Which cards to discard for card c (E.discardCost): the ones that do least now. What can't be played on this board goes first,
     Energy stays while it is scarce. */
  function tossValue(s, p, c) {
    const pl = s.players[p], d = E.def(c), all = E.mosjesOf(pl);
    if (E.playWithMissing(pl, c) || (d.onlyFriend && !all.some((m) => E.friendFits(m, c)))) return 5;
    if (d.kind === 'mosje' && pl.bench.length >= 3) return 15;
    return B.cardValue(c) + (d.kind === 'energy' && pl.hand.filter((x) => E.def(x).kind === 'energy').length < 3 ? 15 : 0);
  }
  B.pickToss = (s, p, c) => E.tossOptions(s.players[p], c).sort((a, b) => tossValue(s, p, a) - tossValue(s, p, b)).slice(0, E.discardCost(c, s.players[p])).map((x) => x.uid);
  /* As a part of the action: { toss } or nothing. */
  B.tossFor = (s, p, c) => (E.discardCost(c) ? { toss: B.pickToss(s, p, c) } : {});

  function react(s, p) {
    const r = E.reactInfo(s), pl = s.players[p], has = (id) => r.options.some((o) => o.id === id);
    const use = (id, extra) => Object.assign({ type: 'respond', use: id, pay: B.pickPayment(s, p, E.snelleCost(s, id, pl), 'all') }, B.tossFor(s, p, pl.hand.find((c) => c.id === id)), extra);
    const no = { type: 'respond', use: false };
    if (r.kind === 'ko') return use('ff-haaltje-nemen');
    if (r.kind === 'lethal') return use('nog-niet-klaar');
    if (r.kind === 'damaged') {   // Thuiszorg costs a card (2 Jan 2027): not for a scratch
      if (has('ginyu-scam') && B.ginyuGain(s, p) >= B.GINYU_MIN) return use('ginyu-scam');
      const id = [pl.active.damage >= 40 ? 'thuiszorg' : '', 'bijna-welloe', 'aansteker'].find((x) => x && has(x));
      return id ? use(id) : no;
    }
    if (r.kind === 'snelle' || r.kind === 'drew') return use(r.options[0].id);   // always cancel their Snelle; always draw along
    if (r.kind === 'ownDice') return s.flow.dice.some((d, i) => !E.dieHits(s.flow, i)) ? use('lucky-coin') : no;
    if (r.kind === 'ownPiecie') return B.TWICE.indexOf(s.flow.card.id) >= 0 ? use('dubbele-temminks') : no;
    if (r.kind === 'dice') {
      const f = s.flow, hits = E.hits(f);
      return hits * 2 >= f.dice.length && hits > 0 ? use('je-weet-niet') : no;
    }
    if (r.kind === 'piecie') {
      const id = s.flow.card.id;
      if (has('jammertje-gepakt')) return use('jammertje-gepakt');
      if (has('jensen') && B.JENSEN.indexOf(id) >= 0) return use('jensen');
      return has('kanji-flashcards') ? use('kanji-flashcards') : no;
    }
    if (r.kind === 'attack') {
      const att = s.players[s.current].active, def = pl.active, i = s.flow.index;
      const calc = E.calcAttack(s, att, def, i);
      const lethal = calc.total === null ? calc.canKo : calc.ko;
      /* The Protector: to save a Mosje, or when hitting it back Knocks Out the attacker. */
      if (has('protector') && !calc.noDamage && (lethal || (calc.total !== null && calc.total >= hpLeft(att)))) return use('protector');
      if (has('blaze-grenade') && !calc.noDamage) return use('blaze-grenade');
      if (!lethal) return no;
      if (has('bodyguard')) {
        const safe = pl.bench.filter((m) => !E.calcAttack(s, att, m, i, { hits: calc.total === null ? 1 : undefined }).ko)
          .sort((a, b) => hpLeft(b) - hpLeft(a))[0];
        if (safe) return use('bodyguard', { target: safe.uid });
      }
      return no;
    }
    return no;
  }
  /* Ginyu Scam: the damage it takes off your Active plus what the attacker gets. 1 per deck, so not for a little. */
  B.GINYU_MIN = 80;
  B.ginyuGain = function (s, p) {
    const a = s.players[p].active, t = s.players[E.other(p)].active, g = E.ginyu(a, t);
    return a.damage - g.mine + g.theirs - t.damage;
  };
  /* Jensen! answers these (the ones that hurt); not heals, searches or Kan het?!. */
  B.JENSEN = ['harde-didde', 'super-saiyan-mos', 'te-hard-gaan', 'kleine-taks', 'de-belt', 'bong-hit-demolition', 'jantje-jantje', 'stookerino',
    'koksmes', 'dumbbells', 'bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'slecht-gezet', 'yoke-pedals', 'firewall', 'boxing-gloves', 'malibu-cola', 'sleutelpuntje', 'dikke-taks', 'warm-kannetje-melk', 'lichten-aan',
    'draaitafels', 'rugbybal', 'jeffreys-plates', 'racestuur', 'chestpress', 'glute-day', 'headset', 'sniper', 'glock-18c', 'as-val', 'red-rebel', 'toploader', 'senor-wests-sombrero', 'roast-boekje', 'minimap'];
  /* Dubbele Temmings: worth doubling these. */
  B.TWICE = ['pot-of-weed', 'super-saiyan-mos', 'kleine-taks', 'dikke-taks', 'track-highscore', 'roast-boekje'];

  function choose(s, p, q) {
    if (!q.options.length) return { type: 'choose', uid: null };
    const cards = q.options.map((u) => findCard(s, u));
    if (q.kind === 'stookerino' || q.kind === 'tikker' || q.kind === 'larry') return { type: 'choose', uid: cards.slice().sort((a, b) => B.cardValue(a) - B.cardValue(b))[0].uid };
    if (q.kind === 'mouse') return { type: 'choose', uid: cards[0].uid };   // all Keyboards
    if (q.kind === 'keyboard') return { type: 'choose', uid: cards.slice().sort((a, b) => E.def(b).hp - E.def(a).hp)[0].uid };
    if (q.kind === 'look' || q.kind === 'chefs' || q.kind === 'night-vision' || q.kind === 'lichten-aan') return { type: 'choose', uid: null };
    /* 9 Dec: discard the cheapest card (Cless, Punto Banco); a cheap top card goes to the bottom (Homeschool). */
    if (q.kind === 'teacher' || q.kind === 'punto') return { type: 'choose', uid: cards.slice().sort((a, b) => B.cardValue(a) - B.cardValue(b))[0].uid };
    if (q.kind === 'homeschool' || q.kind === 'minimap') return { type: 'choose', uid: B.cardValue(cards[0]) < 25 ? cards[0].uid : null };
    /* A tool from the deck (24 Dec 2026): the one that does most on a Mosje it fits, and onto that Mosje (bot-tools.js). */
    const mine = E.mosjesOf(s.players[p]);
    /* MagicPrompt (any card): a Mosje when de Bank is empty, else the best tool that fits, else the card worth most. */
    if (q.kind === 'magicprompt') {
      const who = cards.filter((c) => E.def(c).kind === 'mosje'), tools = cards.filter((c) => E.isTool(c) && mine.some((m) => E.toolFits(m, c)));
      if (!s.players[p].bench.length && who.length) return { type: 'choose', uid: B.top(who, (c) => B.benchValue(s, p, c)).uid };
      if (tools.length) return { type: 'choose', uid: B.bestTool(s, p, tools, mine).uid };
    }
    /* The bigger heal, when a Mosje has that much damage or it is all there is. */
    if (q.kind === 'even-prepjes') return { type: 'choose', uid: ((mine.some((m) => m.damage >= 40) ? cards.find((c) => c.id === 'ronald-kip') : cards.find((c) => c.id === 'kannetje-melk')) || cards[0]).uid };
    if (q.kind === 'airdrop') { const fit = cards.filter((c) => mine.some((m) => E.toolFits(m, c))); return { type: 'choose', uid: (fit.length ? B.bestTool(s, p, fit, mine) : cards[0]).uid }; }
    if (q.kind === 'perfect-shot') return { type: 'choose', uid: cards.slice().sort((a, b) => hpLeft(a) - hpLeft(b))[0].uid };
    if (q.kind === 'sleuteltje') return { type: 'choose', uid: B.bestTool(s, p, cards, mine).uid };
    if (q.kind === 'sleuteltje-mosje') return { type: 'choose', uid: (B.toolTarget(s, p, findCard(s, s.flow.keyTool), cards, null) || cards[0]).uid };
    if (q.kind === 'place-from-deck') return { type: 'choose', uid: B.top(cards, (c) => B.placeGain(s, p, c, true)).uid };
    return { type: 'choose', uid: cards.slice().sort((a, b) => B.cardValue(b) - B.cardValue(a))[0].uid };
  }
  function findCard(s, uid) {
    for (const pl of s.players) for (const zone of [pl.hand, pl.deck, pl.discard, E.mosjesOf(pl)]) { const c = zone.find((x) => x.uid === uid); if (c) return c; }
    return { uid, id: 'energy-physical' };
  }

  B.answer = function (s, p) {
    const q = s.queue[0], pl = s.players[p];
    if (!q || q.player !== p) return null;
    if (q.type === 'chooseActive') {
      const quick = (c) => (E.def(c).attacks.some((x) => E.canPayAttack(pl.hand.filter((e) => E.def(e).kind === 'energy').slice(0, 2), x.cost)) ? 3 : 0);
      return { type: 'chooseActive', uid: B.top(pl.hand.filter((c) => E.def(c).kind === 'mosje'), (c) => B.benchValue(s, p, c) + quick(c)).uid };
    }
    if (q.type === 'promote') return { type: 'promote', uid: B.top(pl.bench, (m) => B.asActive(s, p, m)).uid };
    if (q.type === 'react') return react(s, p);
    if (q.type === 'choose') return choose(s, p, q);
    if (q.type === 'reroll') {
      const f = s.flow, i = f.dice.findIndex((d, j) => !E.dieHits(f, j));
      return { type: 'reroll', die: i >= 0 ? i : null };
    }
    if (q.type === 'double') return { type: 'double', roll: B.rollDouble(s, p) };
    return null;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
