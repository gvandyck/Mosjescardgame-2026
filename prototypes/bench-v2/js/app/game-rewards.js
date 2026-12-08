/* Bench v2: what a finished game pays (Gandalf, 7 Dec 2026: "playing a game should reward at least 200, a 0-3 win earns
   you 1 free Pack. Daily challenge: win 3 games - 5 free packs"). Player vs Bot and Auto battle; Bot vs Bot and hot-seat
   don't count. Win 200 coins, loss or draw 0. A 3-0 win: 1 free booster. The 3rd win of a day: 5 free boosters, once.
   Auto battle only gives any of this in its first 10 fights of a day (autobattle-rules.js); Player vs Bot has no limit.
   Save: p.daily.challenge = { day: 'YYYY-MM-DD', wins: 0-3 }; a new day starts at midnight on your own clock.
   Loaded in the browser and in the unit tests (vm), so: no DOM, no save, no clock of its own. */
(function (G) {
  'use strict';
  const R = {
    COINS: { win: 200, loss: 0, draw: 0 },
    PACK: 'obby-crew',
    PERFECT_PACKS: 1,
    CHALLENGE_WINS: 3,
    CHALLENGE_PACKS: 5,
    /* The local calendar day ('2026-12-07'). */
    day(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
    /* You (seat 0) took 3 Knock Outs and they took none. */
    perfect: (s) => s.winner === 0 && s.players[0].ko.length >= 3 && s.players[1].ko.length === 0,
    /* Today's wins toward the challenge. challenge = p.daily.challenge or undefined. */
    wins: (challenge, today) => (challenge && challenge.day === today ? challenge.wins || 0 : 0),
    /* Pay a finished game into a player copy (in a changeMe) → what it earned, for the game-over screen.
       result: 'win' | 'loss' | 'draw'; perfect: a 3-0 win; mode: 'bot' (default) | 'auto'. */
    give(p, result, perfect, today, mode) {
      const before = R.wins(p.daily.challenge, today);
      const wins = Math.min(R.CHALLENGE_WINS, before + (result === 'win' ? 1 : 0));
      const coins = R.COINS[result] || 0;
      const three = result === 'win' && !!perfect;
      const done = before < R.CHALLENGE_WINS && wins === R.CHALLENGE_WINS;
      const packs = (three ? R.PERFECT_PACKS : 0) + (done ? R.CHALLENGE_PACKS : 0);
      G.MosjesLedger.change(p, coins, mode === 'auto' ? 'auto' : 'win');
      if (packs) p.packs[R.PACK] = (p.packs[R.PACK] || 0) + packs;
      if (wins) p.daily.challenge = { day: today, wins };
      G.MosjesLedger.event(p, 'game', { mode: mode || 'bot', result });
      return { coins, packs, perfect: three, challenge: done };
    }
  };
  G.MosjesRewards = R;
})(typeof window !== 'undefined' ? window : globalThis);
