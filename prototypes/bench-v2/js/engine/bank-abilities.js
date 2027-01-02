/* Bench v2 engine: abilities that work only while their Mosje is on de Bank (Gandalf, 25 Dec 2026: Mosjes with weak attacks are "more
   useful on de bank than on the feld"). Most cost 1 Energy of any kind from that Mosje, "so you cant just pull extra cards each
   round". Shape: E.mosjeAbility (mosje-abilities.js; this file loads after it). */
(function (E) {
  'use strict';
  const active = (s, p) => s.players[p].active;
  const foe = (s, p) => s.players[E.other(p)];
  const emptyDeck = (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty');
  const handsOff = (s, p) => (E.handsOff(s, foe(s, p)) ? 'Afblijven!: their Mosjes can’t be touched' : '');

  /* a: like E.mosjeAbility, plus free (it costs no Energy). why is only asked once he is on de Bank with an Energy to pay. */
  function bank(id, a) {
    const why = a.why;
    E.mosjeAbility(id, Object.assign(a, {
      pay: a.free ? 0 : 1,
      why: (s, p, m) => (m === active(s, p) ? 'Only on de Bank' : !a.free && !m.energy.length ? 'No Energy on ' + E.nm(m) : why(s, p, m))
    }));
  }
  /* PUT_DAMAGE from an ability: no attack, so no Weakness and no reductions. */
  function hurt(s, p, uid, n, from) {
    const t = E.findMos(s, uid).mos;
    if (E.putDamage(s, t, n, p)) E.log(s, from + ': ' + E.nm(t) + (E.onBench(s, t) ? ' (de Bank)' : '') + ' takes ' + n + ' damage.', { p, big: true });
  }

  /* Coert, KasteLuck: 3 of the top 5 cards (SCRY), then a turn of rest: Aloha Tech Support can give his Energy back every turn. */
  E.PAKJE = { look: 5, take: 3 };
  bank('coert-kasteluck', {
    key: 'pakje-openen', name: 'Pakje Openen',
    why: (s, p, m) => (m.restOn === s.turn ? 'Used last turn: not this turn' : emptyDeck(s, p)),
    run(s, p, m, f) { m.restOn = s.turn + 2; return E.FX.topPicks(s, p, f, E.PAKJE, 'pakje-openen', 'Pakje Openen'); },
    after: (s, p, m, f) => E.FX.topPicks(s, p, f, E.PAKJE, 'pakje-openen', 'Pakje Openen')
  });

  /* Flightsim Coert: draw 2 (DRAW). Until 25 Dec 2026 a free draw 1, also as the Active. */
  bank('flightsim-coert', { key: 'checklist', name: 'Checklist', why: emptyDeck, run: (s, p) => E.FX.draw(s, p, 2, 'Checklist') });

  /* FPS Coert: damage on their Active, more with a West in play. Was his attack until 25 Dec 2026. */
  bank('fps-coert', {
    key: 'headshot', name: 'Headshot',
    why: (s, p) => (active(s, E.other(p)) ? handsOff(s, p) : 'No opponent Active'),
    run(s, p) { hurt(s, p, active(s, E.other(p)).uid, E.headshotN(s, p), 'Headshot'); }
  });

  /* Binti: damage on any of their Mosjes. Was her attack until 25 Dec 2026. */
  E.BINTI_N = 40;
  bank('binti-sharp-tongue', {
    key: 'binti-brandt', name: 'Binti Brandt', prompt: 'Binti Brandt: pick their Mosje (' + E.BINTI_N + ' damage)',
    targets: (s, p) => E.mosjesOf(foe(s, p)).filter((m) => !E.bankSafe(s, m, p)).map((m) => m.uid),
    why: (s, p) => (active(s, E.other(p)) ? handsOff(s, p) : 'No opponent Active'),
    run(s, p, m, f, t) { hurt(s, p, t, E.BINTI_N, 'Binti Brandt'); }
  });

  /* Parkour West: no damage from attacks on your Active during their next turn (PREVENT), then a turn of rest. The rest is for the
     player, not for each Parkour West: two of them would shield you every turn. Until 30 Dec 2026 it needed a 4+ and had no rest. */
  bank('parkour-west', {
    key: 'alle-daken', name: 'Over Alle Daken',
    why: (s, p) => (s.players[p].dakenRest === s.turn ? 'Used last turn: not this turn' : active(s, p).shieldOn === s.turn + 1 ? E.nm(active(s, p)) + ' is safe already' : ''),
    run(s, p) {
      const a = active(s, p);
      s.players[p].dakenRest = s.turn + 2;
      a.shieldOn = s.turn + 1;
      E.log(s, 'Over Alle Daken: no damage from attacks on ' + E.nm(a) + ' next turn.', { p, big: true });
    }
  });

  /* Martin, Señor West: their Active can't attack next turn (LOCK), once during the game for the player, not for each Martin. */
  bank('martin-senor-west', {
    key: 'ole', name: '¡Olé!', free: true,
    why: (s, p) => (s.players[p].oleUsed ? 'Already used this game' : active(s, E.other(p)) ? '' : 'No opponent Active'),
    run(s, p) { s.players[p].oleUsed = true; E.FX.noAttack(s, p, active(s, E.other(p)), '¡Olé!'); }
  });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
