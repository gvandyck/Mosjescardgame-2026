/* Bench v2 engine: new game, turn start and turn end. RULES.md §3, §4. */
(function (E) {
  'use strict';

  /* A deck list from deck.json (decks[].cards = { cardId: copies }) as card instances.
     deckId 'random': a random but playable deck (random-deck.js), made from the game seed, so a seed replays it. */
  /* deckId can also be a card list { id, cards: { cardId: n } } (your own deck from the deck-builder, 2 Dec). */
  const listFor = (p, deckId, seed) => (deckId && typeof deckId === 'object' ? deckId : deckId === 'random' ? E.randomDeck(seed + ':' + p) : E.deckList(deckId));
  function buildDeck(p, list) {
    const cards = [];
    Object.keys(list.cards).forEach((id) => {
      const fin = (list.finishes && list.finishes[id]) || [];   // your own deck: which copies are foil (deck-finishes.js)
      for (let i = 0; i < list.cards[id]; i++) cards.push(Object.assign({ uid: 'p' + p + '-' + cards.length }, E.cardOf(id), fin[i] && fin[i] !== 'normal' ? { finish: fin[i] } : {}));
    });
    return cards;
  }
  const hasMosje = (hand) => hand.some((c) => E.def(c).kind === 'mosje');

  function newPlayer(p, name, deckId, seed) {
    const list = listFor(p, deckId, seed);
    if (!list) throw new Error('No deck ' + deckId);
    return { name, deckId: typeof deckId === 'object' ? deckId.id || 'custom' : deckId, deckTypes: list.types || null, deck: buildDeck(p, list), hand: [], discard: [], active: null, bench: [], ko: [],
      retreated: false, abilityUsed: false, arcadeUsed: false, placed: false, mulligans: 0 };
  }

  /* opts: { seed, names: [a, b], decks: [deckId, deckId] (default: the old Obby Crew mirror), turnLimit (0 = off),
     tieBreak: 'ko' = at the turn limit the side with more Knock Outs wins, same number = a draw (Auto battle, Gandalf 3 Dec) } */
  E.newGame = function (opts) {
    const seed = opts.seed === undefined || opts.seed === '' ? String(Date.now() % 100000) : String(opts.seed);
    const names = opts.names || ['Speler 1', 'Speler 2'];
    const decks = opts.decks || ['obby-crew', 'obby-crew'];
    const s = { v: 2, seed, rng: E.seedFrom(seed), turn: 0, current: 0, first: 0, phase: 'setup',
      players: [newPlayer(0, names[0], decks[0], seed), newPlayer(1, names[1], decks[1], seed)], places: [null, null], lasting: [], queue: [], afterQueue: null,
      flow: null, winner: null, reason: '', log: [], turnLimit: opts.turnLimit || 0, tieBreak: opts.tieBreak || null, startedAt: Date.now() };
    s.players.forEach((pl, p) => {
      if (pl.deckId === 'random') E.log(s, pl.name + ' plays a random deck: ' + pl.deckTypes.join(' + ') + '.', { p });
      E.shuffle(s, pl.deck);
      for (;;) {
        E.draw(s, p, 7);
        if (hasMosje(pl.hand)) break;
        pl.mulligans++;
        E.log(s, pl.name + ' has no Mosje: shows the hand and redraws.', { p });
        pl.deck.push(...pl.hand.splice(0));
        E.shuffle(s, pl.deck);
      }
    });
    s.players.forEach((pl, p) => {
      const extra = s.players[E.other(p)].mulligans;
      if (extra) { E.draw(s, p, extra); E.log(s, pl.name + ' draws ' + extra + ' extra (opponent redrew).', { p }); }
    });
    s.first = E.die(s) <= 3 ? 0 : 1;
    E.log(s, 'Coin flip: ' + s.players[s.first].name + ' goes first.', { p: s.first, big: true });
    s.queue = [{ type: 'chooseActive', player: s.first }, { type: 'chooseActive', player: E.other(s.first) }];
    return s;
  };

  E.startTurn = function (s, p) {
    s.current = p;
    s.turn++;
    s.phase = 'main';
    const pl = s.players[p];
    pl.retreated = false; pl.abilityUsed = false; pl.arcadeUsed = false; pl.placed = false; pl.piecesPlayed = 0; pl.switches = 0;
    E.mosjesOf(pl).forEach((m) => {
      m.movedUp = false; m.boosts = []; m.energyAttached = false;
      if (m.nextBoost && m.nextBoost.turn === s.turn) m.boosts.push(['Scroll Gokken', m.nextBoost.n]);
    });
    if (s.turnLimit && s.turn > s.turnLimit * 2) {
      s.phase = 'over'; s.winner = null; s.reason = 'Turn limit reached (' + s.turnLimit + ' each).';
      const k0 = s.players[0].ko.length, k1 = s.players[1].ko.length;
      if (s.tieBreak === 'ko' && k0 !== k1) { s.winner = k0 > k1 ? 0 : 1; s.reason += ' ' + s.players[s.winner].name + ' has more Knock Outs (' + Math.max(k0, k1) + ' vs ' + Math.min(k0, k1) + ').'; }
      else if (s.tieBreak === 'ko') s.reason += ' Same number of Knock Outs: a draw.';
      E.log(s, s.reason, { big: true });
      return;
    }
    E.log(s, 'Turn ' + s.turn + ': ' + pl.name, { p, big: true });
    E.startOfTurnSets(s, p);
    E.draw(s, p, 1);
    if (E.startTicks) E.startTicks(s, p);   // 19 Dec 2026: Substances that work over 3 turns (substance-ticks.js)
  };

  E.finishTurn = function (s) {
    const p = s.current;
    s.players.forEach((pl, q) => {
      if (E.placeIs(s, 'bank-chilling', q)) pl.bench.forEach((m) => {
        const h = E.heal(m, 30);
        if (h) E.log(s, 'Bank Chilling: ' + E.nm(m) + ' heals ' + h + '.', { p: q });
      });
    });
    /* Lasting Piecies (Shhh, popo komt!) end "at the end of your next turn" and go to their owner's discard pile. */
    s.lasting = (s.lasting || []).filter((l) => {
      if (l.until > s.turn) return true;
      s.players[l.owner].discard.push(E.altOn(l, { uid: l.uid, id: l.id }));
      E.log(s, E.nm(l) + ' ends.', { p: l.owner });
      return false;
    });
    E.endOfTurnSets(s, p);   // Knijpkat, Autoclicker (sets.js)
    if (E.endTicks) E.endTicks(s, p);   // a used-up Malibu Cola goes to the discard pile
    /* Sloepoe, Blikje Monsteros: the damage is put on at the end of your turn, and can Knock Out your own Mosje. */
    E.mosjesOf(s.players[p]).forEach((m) => {
      if (m.endDamage && E.putDamage(s, m, m.endDamage, p)) E.log(s, m.endFrom + ': ' + E.nm(m) + ' takes ' + m.endDamage + ' damage.', { p });
      m.endDamage = 0;
    });
    E.tarkovia(s, p);   // sets.js; last, so it knows if he survives
    E.mosjesOf(s.players[p]).forEach((m) => { m.boosts = []; m.energy.forEach((e) => { if (e.all) e.all = false; }); });
    s.afterQueue = null;
    E.checkKOs(s);
    if (s.phase === 'over') return;
    E.startTurn(s, E.other(p));
  };

  /* Laat me chillen! stacks (Gandalf, 15 Dec 2026): 60 less damage per copy played for that turn (18 Dec: was 20) (chillN copies). */
  E.chillCut = (m) => 60 * (m.chillN || 1);   // 18 Dec 2026: tripled (was 20 per copy)

  /* Put a Mosje card into play. boosts: [[label, n]] for this turn. shieldOn / chillOn: the turn a protection works.
     lock: { name, turn } = can't use that attack on that turn. nextBoost: { turn, n } (Scroll Gokken). */
  E.toPlay = (inst) => E.altOn(inst, { uid: inst.uid, id: inst.id, finish: inst.finish, damage: 0, energy: [], tools: [], subs: [], boosts: [], movedUp: false, cantRetreatOn: -1,
    shieldOn: -1, chillOn: -1, chillN: 0, lock: null, nextBoost: null, abilityOn: -1,
    hyperOn: -1, extraAttack: false, crashOn: -1, tiredOn: -1, endDamage: 0, endFrom: '' });

  /* A Mosje leaves the Active spot (retreat, switch): "next turn" locks on itself end. */
  E.leaveActive = (m) => { m.lock = null; if (m.oleOn !== undefined) m.oleOn = -1; };   // ¡Olé! ends when it leaves the Active spot too
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
