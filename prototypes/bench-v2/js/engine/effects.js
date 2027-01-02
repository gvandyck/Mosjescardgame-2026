/* Bench v2 engine: the flow runner. An attack or a Piecie runs step by step in s.flow; each step may put a question in the
   queue (a Snelle, DJ's reroll, a choice). E.advance runs the next step once the queue is empty (actions.js: settle). */
(function (E) {
  'use strict';

  /* Playing a Piecie: the cost is paid, then the opponent may answer (Jensen!, Jammertje Gepakt! on a tool), then it works. */
  E.startPiecie = function (s, p, card, a) {
    s.flow = { kind: 'piecie', stage: 'trigger', p, card, a };
  };

  const PIECIE_STEPS = {
    trigger(s, f) { f.stage = 'effect'; E.offerReact(s, E.other(f.p), 'piecie', { tool: E.isTool(f.card) }); },
    effect(s, f) {
      if (f.cancelled) {
        const pl = s.players[f.p];
        f.card = E.plain(f.card);
        if (f.cancelled === 'jammertje') { pl.deck.push(f.card); E.log(s, E.nm(f.card) + ' is cancelled and goes to the bottom of the deck.', { p: f.p }); }
        else { pl.discard.push(f.card); E.log(s, E.nm(f.card) + ' is cancelled.', { p: f.p }); }
        s.flow = null; E.afterPiecie(s, f.p); return;
      }
      /* Dubbele Temmings (9 Dec): its player may answer their own Piecie that is not a tool. Stay here until answered. */
      if (!f.askedTwice) { f.askedTwice = true; if (!E.isTool(f.card) && E.offerReact(s, f.p, 'ownPiecie', {})) return; }
      f.stage = 'done';
      if (f.card.x2 && !E.PIECIES[f.card.id].ownX2) (f.more = f.more || []).unshift('Dubbele Dosis');
      E.PIECIES[f.card.id].run(s, f);
    },
    kanhet(s, f) { f.stage = 'done'; E.PIECIES[f.card.id].after(s, f); },
    chosen(s, f) { f.stage = 'done'; E.PIECIES[f.card.id].after(s, f); },
    done(s, f) {
      /* f.more: the cards that make it work once more (Dubbele Dosis, Dubbele Temmings). */
      while (f.more && f.more.length && !f.keep) if (E.again(s, f, f.more.shift())) return;
      /* Gevalletje Klakkeloos: the opponent may answer a Piecie that made its player draw. */
      if (f.drew && !f.klak) { f.klak = true; if (E.offerReact(s, E.other(f.p), 'drew', { n: f.drew })) return; }
      if (!f.keep) s.players[f.p].discard.push(E.plain(f.card));
      s.flow = null;
      E.afterPiecie(s, f.p);
      E.checkKOs(s);
    }
  };
  /* Other flows (9 Dec: set abilities, Turblow): E.FLOWS[kind] = { stage: fn(s, f) }. */
  E.FLOWS = E.FLOWS || {};

  /* Run one step of the flow. */
  E.advance = function (s) {
    const f = s.flow;
    const steps = f.kind === 'attack' ? E.ATTACK_STEPS : f.kind === 'piecie' ? PIECIE_STEPS : E.FLOWS[f.kind];
    const step = steps[f.stage];
    if (!step) throw new Error('Unknown step ' + f.kind + '/' + f.stage);
    step(s, f);
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
