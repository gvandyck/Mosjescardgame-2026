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
      const d = E.def(inst), en = E.energyCount(s.players[p]);
      const ok = E.mosjesOf(s.players[p]).filter((m) => E.toolFits(m, inst) && E.toolCost(s, inst, m) <= en);
      if (!ok.length) return d.onlyFriend ? 'No ' + (d.onlyId ? E.onlyName(d) : d.onlyFriend[0]) + ' has room for it' : E.isPet(inst) ? 'No Mosje has room for a Pet' : d.onlyType ? 'No ' + d.onlyType + ' Mosje has room for it' : 'No Mosje has room for a tool';
      res.targets = ok.map((m) => m.uid);
      res.costs = {};   // Jeffrey, The Strongman: the cost can depend on who gets it
      ok.forEach((m) => { res.costs[m.uid] = E.toolCost(s, inst, m); });
      return '';
    },
    run(s, f) {
      const t = tgt(s, f);
      if (!t || !E.toolFits(t, f.card)) throw new Error('That Mosje has no room for it');
      t.tools.push(f.card); f.keep = true;
      log(s, f, E.nm(f.card) + (E.isPet(f.card) ? ' moves in with ' : ' goes onto ') + E.nm(t) + '.');
      E.toolAttached(s, f.p, t, f.card);
    }
  };
  ['bowie-stormey', 'koksmes', 'hawaiishirt', 'dumbbells', 'viannapoes', 'katten-vogels', 'mings-daggoe', 'tony', 'yoke-pedals', 'boxing-gloves', 'malibu-cola',
    'draaitafels', 'knijpkat', 'rugbybal', 'dancepad', 'jeffreys-plates', 'autoclicker', 'grip-schoenen', 'racestuur', 'youris-beta',
    'chestpress', 'glute-day', 'headset', 'sniper', 'glock-18c', 'as-val', 'red-rebel', 'minimap', 'tezloezoe', 'toploader', 'senor-wests-sombrero', 'gekke-vogels', 'firewall'].forEach((id) => { P[id] = tool; });   // 9 Dec: set tools (sets.js)

  /* ENERGY_STRIP or TOOL_DESTROY. a.toolUid = the attached card picked: a tool or an Energy. */
  P['bong-hit-demolition'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => m.tools.length || m.energy.length);
      if (!ok.length) return 'None of their Mosjes has a tool or Energy';
      if (E.handsOff(s, opp(s, p))) return HANDS_OFF;
      res.targetSide = 'opp'; res.targets = ok.map((m) => m.uid); res.pickTool = true; res.pickEnergy = true; return '';
    },
    run(s, f) {
      const t = tgt(s, f), tool = t.tools.find((x) => x.uid === f.a.toolUid), en = t.energy.find((x) => x.uid === f.a.toolUid);
      if (en || !(tool || t.tools.length)) { E.FX.energyStrip(s, f.p, t, en && en.uid, 'Bong Hit Demolition'); return; }
      const gone = t.tools.splice(Math.max(0, t.tools.indexOf(tool)), 1)[0];
      opp(s, f.p).discard.push(E.plain ? E.plain(gone) : gone);
      log(s, f, E.nm(gone) + ' on ' + E.nm(t) + ' is destroyed.');
    }
  };
  /* De Belt: a tool of theirs goes to your Gandoe, The Destroyer (1 Jan 2027, Gandalf; any Physical Mosje before). beltFits: which Mosjes; the UI asks it too. */
  const fits = E.beltFits = (s, p, t) => E.mosjesOf(s.players[p]).filter((m) => m.id === 'gandoe-destroyer' && E.toolFits(m, t));
  P['de-belt'] = {
    check(s, p, res) {
      const ok = E.mosjesOf(opp(s, p)).filter((m) => m.tools.some((t) => fits(s, p, t).length));
      if (!ok.length) return 'None of their tools fits your Gandoe, The Destroyer';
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
  /* Mouse → Keyboard → a Digital Mosje: a chain like Dikke Jonko → Affoe → Straffoe (Gandalf, 29 Dec 2026; both found a Digital Mosje before). */
  P['keyboard'] = E.FX.searchPiecie({ from: 'Keyboard', what: 'Digital Mosje', kind: 'keyboard', test: (c) => E.def(c).kind === 'mosje' && E.def(c).type === 'Digital' });
  const fetchKeyboard = E.FX.searchPiecie({ from: 'Mouse', what: 'Keyboard', kind: 'mouse', test: (c) => c.id === 'keyboard' });
  P['mouse'] = {
    check: fetchKeyboard.check,
    run(s, f) {
      const n = E.draw(s, f.p, 1);
      log(s, f, s.players[f.p].name + ' draws ' + n + '.');
      fetchKeyboard.run(s, f);
    },
    after: fetchKeyboard.after
  };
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
      if (!f.choice) { log(s, f, 'Jantje jantje jantje...: no Piecie or Snelle in ' + o.name + "'s hand."); return; }
      const c = E.takeFromHand(o, f.choice); o.discard.push(c);
      log(s, f, 'Jantje jantje jantje...: ' + o.name + ' discards ' + E.nm(c) + '.');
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
