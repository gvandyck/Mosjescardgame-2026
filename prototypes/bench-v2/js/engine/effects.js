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
        if (f.cancelled === 'jammertje') { pl.deck.push(f.card); E.log(s, E.nm(f.card) + ' is cancelled and goes to the bottom of the deck.', { p: f.p }); }
        else { pl.discard.push(f.card); E.log(s, E.nm(f.card) + ' is cancelled.', { p: f.p }); }
        s.flow = null; return;
      }
      f.stage = 'done';
      E.PIECIES[f.card.id].run(s, f);
    },
    kanhet(s, f) { f.stage = 'done'; E.PIECIES[f.card.id].after(s, f); },
    chosen(s, f) { f.stage = 'done'; E.PIECIES[f.card.id].after(s, f); },
    done(s, f) {
      if (!f.keep) s.players[f.p].discard.push(f.card);
      s.flow = null;
      E.checkKOs(s);
    }
  };

  /* Run one step of the flow. */
  E.advance = function (s) {
    const f = s.flow;
    const steps = f.kind === 'attack' ? E.ATTACK_STEPS : PIECIE_STEPS;
    const step = steps[f.stage];
    if (!step) throw new Error('Unknown step ' + f.kind + '/' + f.stage);
    step(s, f);
  };
})(globalThis.MosjesEngine = globalThis.MosjesEngine || {});
