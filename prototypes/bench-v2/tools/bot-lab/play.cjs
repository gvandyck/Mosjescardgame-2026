/* Bot lab: one fight, like an Auto battle (30 turns each, then the most Knock Outs wins). bots = [the bot of seat 0, of seat 1];
   pair = [deck, deck]. Returns the end state (winner null = a draw). */
module.exports = function play(E, bots, seed, pair) {
  let s = E.newGame({ seed, names: ['A', 'B'], decks: pair, turnLimit: 30, tieBreak: 'ko' });
  for (let i = 0; i < 5000 && s.phase !== 'over'; i++) {
    const p = E.actor(s), a = bots[p].next(s, p) || { type: 'endTurn' };
    s.log = [];
    try { s = E.apply(s, a); } catch (e) { s = E.apply(s, { type: 'endTurn' }); }
  }
  return s;
};
