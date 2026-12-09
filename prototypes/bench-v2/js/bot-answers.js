/* Bench v2 bot: answers to questions in the queue (choose Active, promote, Snelle, DJ's reroll, choices).
   MosjesBot.answer(state, p) → an action, or null when the head of the queue isn't for p. */
(function (B, E) {
  'use strict';
  const hpLeft = (m) => E.hpLeft(m);
  /* How much a card is worth keeping (Stookerino: discard the cheapest; Jantje: take the best). */
  const VALUE = { mosje: 3, energy: 2, place: 1, piecie: 4, snelle: 4 };
  B.cardValue = (c) => { const d = E.def(c); return (VALUE[d.kind] || 1) * 10 + (d.cost || 0) * 5 + (d.kind === 'energy' && d.energy === 'special' ? 3 : 0); };

  function react(s, p) {
    const r = E.reactInfo(s), pl = s.players[p], has = (id) => r.options.some((o) => o.id === id);
    const use = (id, extra) => Object.assign({ type: 'respond', use: id, pay: B.pickPayment(s, p, E.def(id).cost || 0, 'all') }, extra);
    const no = { type: 'respond', use: false };
    if (r.kind === 'ko') return use('ff-haaltje-nemen');
    if (r.kind === 'lethal') return use('nog-niet-klaar');
    if (r.kind === 'damaged') return use('aansteker');
    if (r.kind === 'dice') {
      const f = s.flow, hits = E.hits(f);
      return hits * 2 >= f.dice.length && hits > 0 ? use('je-weet-niet') : no;
    }
    if (r.kind === 'piecie') {
      const id = s.flow.card.id;
      if (has('jammertje-gepakt')) return use('jammertje-gepakt');
      return B.JENSEN.indexOf(id) >= 0 ? use('jensen') : no;
    }
    if (r.kind === 'attack') {
      const att = s.players[s.current].active, def = pl.active, i = s.flow.index;
      const calc = E.calcAttack(s, att, def, i);
      const lethal = calc.total === null ? calc.canKo : calc.ko;
      /* The Protector: to save a Mosje, or when hitting it back Knocks Out the attacker. */
      if (has('protector') && !calc.noDamage && (lethal || (calc.total !== null && calc.total >= hpLeft(att)))) return use('protector');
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
  /* Jensen! answers these (the ones that hurt); not heals, searches or Kan het?!. */
  B.JENSEN = ['harde-didde', 'super-saiyan-mos', 'te-hard-gaan', 'kleine-taks', 'de-belt', 'bong-hit-demolition', 'jantje-jantje', 'stookerino',
    'koksmes', 'dumbbells', 'bowie-stormey', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'slecht-gezet', 'yoke-pedals', 'boxing-gloves', 'malibu-cola', 'sleutelpuntje', 'dikke-taks', 'warm-kannetje-melk'];

  function choose(s, p, q) {
    if (!q.options.length) return { type: 'choose', uid: null };
    const cards = q.options.map((u) => findCard(s, u));
    if (q.kind === 'stookerino' || q.kind === 'larry') return { type: 'choose', uid: cards.slice().sort((a, b) => B.cardValue(a) - B.cardValue(b))[0].uid };
    if (q.kind === 'mouse' || q.kind === 'keyboard') return { type: 'choose', uid: cards.slice().sort((a, b) => E.def(b).hp - E.def(a).hp)[0].uid };
    if (q.kind === 'look' || q.kind === 'chefs') return { type: 'choose', uid: null };
    if (q.kind === 'sleuteltje-mosje') { const a = s.players[p].active; return { type: 'choose', uid: a && q.options.indexOf(a.uid) >= 0 ? a.uid : q.options[0] }; }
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
      const ms = pl.hand.filter((c) => E.def(c).kind === 'mosje').sort((a, b) => E.def(b).hp - E.def(a).hp);
      return { type: 'chooseActive', uid: ms[0].uid };
    }
    if (q.type === 'promote') return { type: 'promote', uid: pl.bench.slice().sort((a, b) => hpLeft(b) - hpLeft(a))[0].uid };
    if (q.type === 'react') return react(s, p);
    if (q.type === 'choose') return choose(s, p, q);
    if (q.type === 'reroll') {
      const f = s.flow, i = f.dice.findIndex((d) => !E.isHit(f, d));
      return { type: 'reroll', die: i >= 0 ? i : null };
    }
    return null;
  };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
