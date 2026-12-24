/* Bench v2 engine: "Once during your turn" abilities printed on a Mosje (24 Dec 2026, the kits). E.mosjeAbility(id, a) adds one:
   a = { key, name (on the button), why(s, p, m) → why it is off, or '', pay (Energy from this Mosje that it costs), run(s, p, m, f), after(s, p, m, f) }.
   run and after return true while they wait for a choice or dice; the answer comes to after (f.choice, f.dice).
   The button itself: sets-abilities.js (E.moreAbilities). Loads after it. What an ability does: effects-lib.js. */
(function (E) {
  'use strict';
  E.MOSJE_ABILITY = {};
  E.mosjeAbility = function (id, a) {
    E.MOSJE_ABILITY[id] = a;
    E.ABILITY_RUN[a.key] = function (s, p, info, act) {
      if (info.pay) E.pay(s, p, act.pay, info.pay.n, info.pay.scope);
      const m = E.findMos(s, info.uid).mos, f = { kind: 'ability', stage: 'chosen', p, key: a.key, card: { uid: m.uid, id: m.id } };
      m.abilityOn = s.turn;
      s.flow = f;
      if (!a.run(s, p, m, f)) s.flow = null;
    };
    E.ABILITY_AFTER[a.key] = function (s, f) { if (a.after(s, f.p, E.findMos(s, f.card.uid).mos, f)) f.stage = 'chosen'; };
  };

  const emptyDeck = (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty');

  /* Aad, The Master Key: a tool from your deck onto one of your Mosjes (TUTOR). Was his attack until 24 Dec 2026. */
  const key = (s, p, m, f) => E.FX.toolFromDeck(s, p, f, 'Sleuteltje Bijmaken');
  E.mosjeAbility('aad-master-key', {
    key: 'sleuteltje', name: 'Sleuteltje Bijmaken',
    why: (s, p) => (E.FX.fittingTools(s, p).length ? '' : 'No tool in your deck fits'),
    run: key, after: key
  });

  /* Chris, The Beatmaker: roll 1 die, 4+ draws 1 (GAMBLE, DRAW). Was his attack "Draw 2" until 24 Dec 2026. */
  E.mosjeAbility('chris-beatmaker', {
    key: 'dikke-beat-maken', name: 'Dikke Beat Maken', why: emptyDeck,
    run(s) { E.rollDice(s, 1, 4, 'Dikke Beat Maken'); return true; },
    after(s, p, m, f) { if (E.hits(f)) E.FX.draw(s, p, 1, 'Dikke Beat Maken'); }
  });

  /* Flightsim Coert: draw 1 (DRAW). Was his attack "Draw 2" until 24 Dec 2026. */
  E.mosjeAbility('flightsim-coert', { key: 'checklist', name: 'Checklist', why: emptyDeck, run: (s, p) => E.FX.draw(s, p, 1, 'Checklist') });

  /* Ronald, The Master Chef: a Ronald Kip or Kannetje Melk to your hand (TUTOR). Until 24 Dec 2026 an attack that attached it. */
  const prep = { from: 'Even Prepjes', what: 'Ronald Kip or Kannetje Melk', kind: 'even-prepjes', test: (c) => ['ronald-kip', 'kannetje-melk'].indexOf(c.id) >= 0 };
  E.mosjeAbility('ronald-master-chef', {
    key: 'even-prepjes', name: 'Even Prepjes',
    why: (s, p) => (s.players[p].deck.some(prep.test) ? '' : 'No Ronald Kip or Kannetje Melk in your deck'),
    run: (s, p) => E.FX.search(s, p, prep),
    after(s, p, m, f) { E.FX.searchTake(s, p, f.choice, prep); }
  });

  /* Chris, Widestance: the top 3 cards back in any order (SCRY). Was his attack until 24 Dec 2026. */
  const steps = (s, p, m, f) => E.FX.reorderTop(s, p, f, 'Stepchart', 'stepchart');
  E.mosjeAbility('chris-widestance', {
    key: 'stepchart', name: 'Stepchart',
    why: (s, p) => (s.players[p].deck.length > 1 ? '' : 'Not enough cards in your deck'),
    run: steps, after: steps
  });

  /* Martin, Señor West: 20 damage off while he is on de Bank (HEAL). Was his attack until 24 Dec 2026. */
  E.mosjeAbility('martin-senor-west', {
    key: 'siesta', name: 'Siësta',
    why: (s, p, m) => (m === s.players[p].active ? 'Only on de Bank' : m.damage ? '' : 'Martin has no damage'),
    run(s, p, m) { E.log(s, 'Siësta: ' + E.nm(m) + ' heals ' + E.heal(m, 20) + '.', { p }); }
  });

  /* Gandoe, The Cloude Wizard: a Place from your deck, played over the one in play (TUTOR, PLACE_REPLACE; Gandalf, 24 Dec 2026).
     It is your Place for this turn. The Energy is the price, also when the deck has no Place left. */
  E.mosjeAbility('gandoe-cloude-wizard', {
    key: 'place-from-deck', name: 'Place from your deck', pay: 1,
    why: (s, p, m) => (E.placeLocked(s) ? 'Shhh, popo komt!: nobody can play a Place right now' : s.players[p].placed ? 'You already played a Place this turn'
      : m.energy.length ? '' : 'No Energy on Gandoe'),
    run: (s, p) => E.FX.search(s, p, { from: 'Gandoe', what: 'Place', kind: 'place-from-deck', test: (c) => E.def(c).kind === 'place' }),
    after(s, p, m, f) {
      const deck = s.players[p].deck, c = deck.splice(deck.findIndex((x) => x.uid === f.choice), 1)[0];
      E.FX.putPlace(s, p, c);
      E.shuffleDeck(s, p);
    }
  });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
