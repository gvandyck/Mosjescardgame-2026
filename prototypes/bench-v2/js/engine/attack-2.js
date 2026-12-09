/* Bench v2 engine: attacks of the Mosjes added 5 Dec 2026 (approved 6 Dec) (Aad, The Master Key; Chris, Widestance).
   Each returns early after asking (E.ask); the extra flow steps below read the answer from f.choice. Loads after attack.js. */
(function (E) {
  'use strict';

  /* Sleuteltje Bijmaken: a tool from the deck onto one of your Mosjes (max 2 tools, 1 Pet: E.toolFits). */
  function fitsSomeone(pl, tool) { return E.mosjesOf(pl).some((m) => E.toolFits(m, tool)); }
  function attachTool(s, p, f, toolUid, mos) {
    const pl = s.players[p], i = pl.deck.findIndex((c) => c.uid === toolUid);
    const tool = pl.deck.splice(i, 1)[0];
    mos.tools.push(tool);
    E.shuffleDeck(s, p);
    f.stage = 'ko';
    E.log(s, 'Sleuteltje Bijmaken: ' + E.nm(tool) + ' from the deck onto ' + E.nm(mos) + '.', { p });
    E.toolAttached(s, p, mos, tool);
  }

  /* Stepchart (Widestance): put the top 3 back in the order picked (first pick = new top card). */
  function stepTop(s, p, f) {
    const pl = s.players[p], left = f.top.filter((u) => f.order.indexOf(u) < 0);
    if (left.length > 1) { f.stage = 'stepNext'; E.ask(s, p, f.order.length ? 'stepchart2' : 'stepchart', { options: left, from: 'deck' }); return; }
    const order = f.order.concat(left), cards = order.map((u) => pl.deck.find((c) => c.uid === u));
    pl.deck.splice(0, order.length);
    pl.deck.unshift.apply(pl.deck, cards);
    f.stage = 'ko';
    E.log(s, 'Stepchart: ' + pl.name + ' puts the top ' + order.length + ' cards back in a new order.', { p });
  }

  E.ATTACK_EXTRA = {
    'Sleuteltje Bijmaken'(s, p, f) {
      const pl = s.players[p], ok = pl.deck.filter((c) => E.isTool(c) && fitsSomeone(pl, c));
      if (!ok.length) { E.shuffleDeck(s, p); E.log(s, 'Sleuteltje Bijmaken: no tool in the deck that fits.', { p }); return; }
      f.stage = 'keyTool';
      E.ask(s, p, 'sleuteltje', { options: ok.map((c) => c.uid), from: 'deck' });
    },
    'Op Slot'(s, p) {
      const opp = s.players[E.other(p)];
      opp.noSnelleUntil = s.turn + 2;
      E.log(s, 'Op Slot: ' + opp.name + ' can’t play Snelle until the end of ' + s.players[p].name + '’s next turn.', { p });
    },
    'Stepchart (Widestance)'(s, p, f) {
      const pl = s.players[p];
      f.top = pl.deck.slice(0, 3).map((c) => c.uid); f.order = [];
      if (f.top.length < 2) { E.log(s, 'Stepchart: ' + (f.top.length ? 'only 1 card' : 'no cards') + ' left in the deck.', { p }); return; }
      stepTop(s, p, f);
    }
  };

  Object.assign(E.ATTACK_STEPS, {
    keyTool(s, f) {
      const p = s.current, pl = s.players[p], tool = pl.deck.find((c) => c.uid === f.choice);
      const fits = E.mosjesOf(pl).filter((m) => E.toolFits(m, tool));
      if (fits.length === 1) return attachTool(s, p, f, tool.uid, fits[0]);
      f.keyTool = tool.uid; f.stage = 'keyMos';
      E.ask(s, p, 'sleuteltje-mosje', { options: fits.map((m) => m.uid), from: 'field' });
    },
    keyMos(s, f) {
      const p = s.current, m = E.findMos(s, f.choice);
      attachTool(s, p, f, f.keyTool, m.mos);
    },
    stepNext(s, f) { f.order.push(f.choice); stepTop(s, s.current, f); }
  });
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
