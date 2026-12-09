/* Bench v2 engine: the Piecies with tools and choices (see piecies.js for the shape). */
(function (E) {
  'use strict';
  const P = E.PIECIES;
  const opp = (s, p) => s.players[E.other(p)];
  const tgt = (s, f) => { const x = E.findMos(s, f.a.target); return x && x.mos; };
  const log = (s, f, text) => E.log(s, text, { p: f.p });
  const HANDS_OFF = 'Afblijven!: their Mosjes can’t be touched';

  /* Tools: attach to one of your Mosjes with room (max 2, Jeffrey 3, max 1 Pet). Their effects live in damage.js / legal.js. */
  const tool = {
    check(s, p, res, inst) {
      const ok = E.mosjesOf(s.players[p]).filter((m) => E.toolFits(m, inst));
      if (!ok.length) return E.isPet(inst) ? 'No Mosje has room for a Pet' : E.def(inst).onlyType ? 'No ' + E.def(inst).onlyType + ' Mosje has room for it' : 'No Mosje has room for a tool';
      res.targets = ok.map((m) => m.uid); return '';
    },
    run(s, f) {
      const t = tgt(s, f);
      if (!t || !E.toolFits(t, f.card)) throw new Error('That Mosje has no room for it');
      t.tools.push(f.card); f.keep = true;
      log(s, f, E.nm(f.card) + (E.isPet(f.card) ? ' moves in with ' : ' goes onto ') + E.nm(t) + '.');
    }
  };
  ['bowie-stormey', 'koksmes', 'hawaiishirt', 'dumbbells', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'yoke-pedals', 'boxing-gloves', 'malibu-cola'].forEach((id) => { P[id] = tool; });

  P['bong-hit-demolition'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => m.tools.length);
      if (!ok.length) return 'None of their Mosjes has a tool';
      if (E.handsOff(s, opp(s, p))) return HANDS_OFF;
      res.targetSide = 'opp'; res.targets = ok.map((m) => m.uid); res.pickTool = true; return '';
    },
    run(s, f) {
      const t = tgt(s, f), i = Math.max(0, t.tools.findIndex((x) => x.uid === f.a.toolUid));
      const gone = t.tools.splice(i, 1)[0];
      opp(s, f.p).discard.push(gone);
      log(s, f, E.nm(gone) + ' on ' + E.nm(t) + ' is destroyed.');
    }
  };
  /* De Belt: a tool of theirs that fits one of your Mosjes. */
  const fits = (s, p, t) => E.mosjesOf(s.players[p]).filter((m) => E.toolFits(m, t));
  P['de-belt'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => m.tools.some((t) => fits(s, p, t).length));
      if (!ok.length) return 'None of their tools fits one of your Mosjes';
      if (E.handsOff(s, opp(s, p))) return HANDS_OFF;
      res.targetSide = 'opp'; res.targets = ok.map((m) => m.uid); res.pickTool = true; res.pickDest = true; return '';
    },
    run(s, f) {
      const t = tgt(s, f);
      const tl = t.tools.find((x) => x.uid === f.a.toolUid && fits(s, f.p, x).length) || t.tools.find((x) => fits(s, f.p, x).length);
      const dests = fits(s, f.p, tl), dest = dests.find((m) => m.uid === f.a.dest) || dests[0];
      t.tools.splice(t.tools.indexOf(tl), 1);
      dest.tools.push(tl);
      log(s, f, 'De Belt: ' + E.nm(tl) + ' goes from ' + E.nm(t) + ' to ' + E.nm(dest) + '.');
    }
  };

  /* Choices: the run asks (E.ask), after() reads f.choice. */
  P['mouse'] = {
    check: (s, p) => (s.players[p].deck.length ? '' : 'Your deck is empty'),
    run(s, f) {
      const pl = s.players[f.p], ok = pl.deck.filter((c) => E.def(c).kind === 'mosje' && E.def(c).type === 'Digital');
      const nm = E.def(f.card.id).name;   // Mouse or Keyboard: the same card text
      if (!ok.length) { log(s, f, nm + ': no Digital Mosje in the deck.'); E.shuffleDeck(s, f.p); return; }
      f.stage = 'chosen'; E.ask(s, f.p, f.card.id === 'keyboard' ? 'keyboard' : 'mouse', { options: ok.map((c) => c.uid), from: 'deck' });
    },
    after(s, f) {
      const pl = s.players[f.p], i = pl.deck.findIndex((c) => c.uid === f.choice);
      const c = pl.deck.splice(i, 1)[0];
      pl.hand.push(c); E.shuffleDeck(s, f.p);
      log(s, f, E.def(f.card.id).name + ' finds ' + E.full(c) + ' and puts it into the hand.');
    }
  };
  /* Keyboard (Gandalf, 6 Dec 2026): "same as Mouse, same exact effect, just different art". */
  P['keyboard'] = P['mouse'];
  P['tempiecie'] = {
    check: (s, p) => (s.players[p].discard.some((c) => E.def(c).kind === 'piecie' && c.id !== 'tempiecie') ? '' : 'No Piecie in your discard pile'),
    run(s, f) {
      const ok = s.players[f.p].discard.filter((c) => E.def(c).kind === 'piecie' && c.id !== 'tempiecie');
      f.stage = 'chosen'; E.ask(s, f.p, 'tempiecie', { options: ok.map((c) => c.uid), from: 'discard' });
    },
    after(s, f) {
      const pl = s.players[f.p], i = pl.discard.findIndex((c) => c.uid === f.choice);
      const c = pl.discard.splice(i, 1)[0]; pl.hand.push(c);
      log(s, f, 'TemPiecie: ' + E.nm(c) + ' goes back into the hand.');
    }
  };
  P['jantje-jantje'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) {
      const hand = opp(s, f.p).hand, ok = hand.filter((c) => ['piecie', 'snelle'].indexOf(E.def(c).kind) >= 0);
      f.stage = 'chosen';
      E.ask(s, f.p, 'jantje', { options: ok.map((c) => c.uid), show: hand.map((c) => c.uid), from: 'oppHand', optional: !ok.length });
    },
    after(s, f) {
      const o = opp(s, f.p);
      if (!f.choice) { log(s, f, 'Jantje Jantje...: no Piecie or Snelle in ' + o.name + "'s hand."); return; }
      const c = E.takeFromHand(o, f.choice); o.discard.push(c);
      log(s, f, 'Jantje Jantje...: ' + o.name + ' discards ' + E.nm(c) + '.');
    }
  };
  P['stookerino'] = {
    check: (s, p) => (opp(s, p).hand.length ? '' : 'Your opponent has no cards in hand'),
    run(s, f) { f.stage = 'chosen'; E.ask(s, E.other(f.p), 'stookerino', { options: opp(s, f.p).hand.map((c) => c.uid), from: 'ownHand' }); },
    after(s, f) {
      const o = opp(s, f.p), c = E.takeFromHand(o, f.choice); o.discard.push(c);
      E.log(s, 'Stookerino: ' + o.name + ' discards ' + E.nm(c) + '.', { p: E.other(f.p) });
    }
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
