/* Bench v2 bot: thinking ahead (Gandalf, 1 Jan 2027: "the Ai bot needs to be smart enough to actually be able to play combos/chains and
   think ahead"). For every move it can make now (bot-moves.js) and every combo it can start (bot-combos.js) it plays the next 4 turns in
   its head, both sides with the quick bot (bot.js), on boards with a guessed hand for the other side (bot-guess.js), and looks who is
   winning then (bot-score.js). The quick bot's own move stays, unless another one is clearly better.
   MosjesBot.think(state, p) → an action. MosjesBot.thinker(state, p) → the same in small bites, so the screen never stands still:
   { more(ms) → true when it is done, move() → the best move so far }. thinker(state, p, MosjesBot.THINK_FAST) is the light version for
   Auto battle's Skip to the result: about a third of the time, 57% against the quick bot where the full one gets 58%. Measure it with tools/bot-lab/think.cjs. */
(function (B, E) {
  'use strict';
  /* turns: how far it looks. first: boards for every move; rounds: [how many moves stay (a share or a number), more boards for those].
     z: how sure it must be to leave the quick bot's move. Less than min boards: it keeps the quick bot's move. */
  B.THINK = { turns: 4, first: 4, rounds: [[0.5, 6], [3, 12]], z: 1.5, min: 6, combos: true };
  B.THINK_FAST = { turns: 4, first: 2, rounds: [[4, 6]], z: 1.5, min: 6, combos: true };
  const key = (a) => JSON.stringify(a, Object.keys(a).sort());
  const kind = (x) => x.kind || x.type;
  const ends = (x) => kind(x) === 'attack' || kind(x) === 'endTurn', basics = (a) => a.type === 'bench' || a.type === 'attach';

  /* What p sees, as text: the same board always gives the same guesses, so the same move. */
  function view(s, p) {
    const m = (x) => [x.uid, x.damage, x.energy.map((e) => e.uid), x.tools.map((e) => e.uid)];
    return JSON.stringify([s.turn, p, s.players[p].hand.map((c) => c.uid), s.players.map((pl) => [pl.hand.length, pl.deck.length, pl.ko.length, E.mosjesOf(pl).map(m)]), s.queue.length, s.flow && s.flow.dice]);
  }

  /* Move a, then the steps of its combo, then the quick bot for both, until `turns` turns later. s is used up. */
  function playOut(s, p, a, rest, turns) {
    const start = s.turn, steps = (rest || []).slice();
    let m = a;
    for (let i = 0; i < 400; i++) {
      E.applyTo(s, m); s.log.length = 0;
      if (s.phase === 'over' || (s.turn >= start + turns && !s.queue.length)) break;
      const q = E.actor(s), mine = steps.length && q === p && s.turn === start && E.inMain(s, p);
      m = null;
      if (mine && ends(steps[0])) { const b = B.next(s, p); if (b && basics(b)) m = b; }   // Mosjes and Energy go down before the turn ends
      while (!m && mine && steps.length) m = B.stepMove(s, p, steps.shift());
      m = m || B.next(s, q) || { type: 'endTurn' };
    }
    return B.score(s, p) - (s.winner === p ? 0.001 * (s.turn - start) : 0);   // a win now is better than a win later
  }

  const mean = (c) => c.v.reduce((a, b) => a + b, 0) / c.v.length;
  /* Is c clearly better than the quick bot's move? Both were played on the same boards, so the differences count. */
  function better(c, base, P) {
    const n = Math.min(c.v.length, base.v.length), d = c.v.slice(0, n).map((v, i) => v - base.v[i]), avg = d.reduce((a, b) => a + b, 0) / n;
    if (n < P.min || avg <= 0) return false;
    if (Math.min.apply(null, c.v) > 0.99) return true;   // it always wins
    return avg > P.z * Math.sqrt(d.reduce((a, b) => a + (b - avg) * (b - avg), 0) / n / (n - 1));
  }

  B.thinker = function (s, p, how) {
    const P = how || B.THINK;
    const base = B.next(s, p) || { type: 'endTurn' }, list = B.moves(s, p), k0 = key(base), id = view(s, p);
    /* While the quick bot still has a Mosje or Energy to put down, ending the turn is never the better move. */
    const all = !list ? [] : [{ a: base, v: [] }].concat(list.filter((a) => key(a) !== k0 && !(basics(base) && ends(a))).map((a) => ({ a, v: [] })),
      P.combos && E.inMain(s, p) ? B.lines(s, p).map((l) => ({ a: l.a, rest: l.rest, combo: l.combo, v: [] })) : []);
    const plan = [[1, P.first]].concat(P.rounds);
    let live = all, round = 0, left = P.first, n = 0, done = all.length < 2;
    let w = '', at = 0;
    function one() {   // one move on one guessed board; every move still in the race gets the same boards
      if (!at) w = JSON.stringify(B.world(s, p, id + '#' + n++));
      const c = live[at];
      let v = 0;
      try { v = playOut(JSON.parse(w), p, c.a, c.rest, P.turns); } catch (e) { if (B.onThinkError) B.onThinkError(e, c.a, s); }
      c.v.push(v);
      if (++at < live.length) return;
      at = 0;
      if (--left) return;
      if (++round >= plan.length) { done = true; return; }
      const keep = plan[round][0], k = keep < 1 ? Math.ceil(live.length * keep) : keep;
      live = [live[0]].concat(live.slice(1).sort((a, b) => mean(b) - mean(a)).slice(0, k));
      left = plan[round][1];
    }
    const best = () => { const c = all.length && live[0].v.length ? B.top(live, mean) : null; return c && c !== live[0] && better(c, live[0], P) ? c : null; };
    return {
      more(ms) { const t = Date.now(); while (!done && Date.now() - t < ms) one(); return done; },
      move() { const c = best(); if (c && B.onPick) B.onPick(s, base, c, mean(c) - mean(live[0])); return c ? c.a : base; }
    };
  };
  B.think = function (s, p) { const t = B.thinker(s, p); t.more(Infinity); return t.move(); };
})(globalThis.MosjesBot = globalThis.MosjesBot || {}, globalThis.MosjesEngine);
