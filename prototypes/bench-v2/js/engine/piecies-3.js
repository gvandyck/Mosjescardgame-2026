/* Bench v2 engine: the Substance Piecies of 7 Dec 2026 (texts: deck.json; shape: see piecies.js). */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const own = (s, p) => E.mosjesOf(s.players[p]);
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const anyOwn = (s, p, res) => { res.targets = own(s, p).map((m) => m.uid); return ''; };
  const draws = (s, f, n) => { const got = E.draw(s, f.p, n); log(s, f, s.players[f.p].name + ' draws ' + got + '.'); };


  /* Larry, Stripje Bennies, Grammetje Pieter (19 Dec 2026): go onto one of your Mosjes and work at the start of your
     next 3 turns (substance-ticks.js), then go to the discard pile. Larry and Grammetje roll each turn. */
  const lasting = (check) => ({ check, run(s, f) { E.putSub(s, f.p, tgt(s, f), f.card); f.keep = true; } });
  P['larry-zegeltje'] = lasting(anyOwn);

  P['pot-of-weed'] = {
    check: (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty'),
    run(s, f) { draws(s, f, 3); }
  };

  /* Gandalf, 7 Dec 2026: with Zo is Natuur, a Mosje on de Bank takes no damage from this. Keep it that way. */
  P['stripje-bennies'] = lasting((s, p, res) => (s.players[p].deck.length ? anyOwn(s, p, res) : 'Your deck is empty'));

  /* Tikker (Gandalf, 29 Dec 2026: "everyone discards something, onto the tray"; it healed 120 before): first you, then your
     opponent picks 1 card to discard, then you draw 1. An empty hand is skipped. f.tray = who had their turn at the ashtray. */
  const tray = (s, f) => {
    const p = [f.p, E.other(f.p)].find((x) => f.tray.indexOf(x) < 0 && s.players[x].hand.length);
    if (p === undefined) { draws(s, f, 1); return; }
    f.tray.push(p); f.stage = 'chosen';
    E.ask(s, p, 'tikker', { options: s.players[p].hand.map((c) => c.uid), from: 'ownHand' });
  };
  P['tikker'] = {
    check: (s, p) => (s.players[p].hand.some((c) => c.id !== 'tikker') || s.players[p].hand.length > 1 || s.players[E.other(p)].hand.length ? '' : 'Nobody has a card to discard'),
    run(s, f) { f.tray = []; tray(s, f); },
    after(s, f) {
      const p = f.tray[f.tray.length - 1], pl = s.players[p], c = E.takeFromHand(pl, f.choice);
      pl.discard.push(c);
      E.log(s, 'Tikker: ' + pl.name + ' discards ' + E.nm(c) + '.', { p });
      tray(s, f);
    }
  };

  P['grammetje-pieter'] = lasting(anyOwn);

  /* Sloepoe: +60 now (18 Dec: +90, 19 Dec: +60); the 20 lands in finishTurn (setup.js), on that Mosje wherever it is by then. */
  P['sleutelpuntje'] = {
    check: (s, p) => (s.players[p].active ? '' : 'No Active'),
    run(s, f) {
      const a = s.players[f.p].active;
      a.boosts.push(['Sloepoe', 60]);
      E.laterDamage(a, 20, 'Sloepoe');
      log(s, f, E.nm(a) + '’s attacks do +60 this turn; it takes ' + a.endDamage + ' damage at the end of the turn.');
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
