/* Bench v2 Auto battle: start a fight, skip to the result, and pay out when it ends (Gandalf, 3 Dec 2026; rules in autobattle-rules.js).
   A fight is a Bot vs Bot game ('watch' mode, with its speed buttons) plus UI.st.auto = { opp, names, decks }:
   seat 0 = your deck, seat 1 = the opponent's. app.js reads st.auto for the names, decks, turn limit and tie-break. */
(function (global, Save) {
  'use strict';
  const R = global.MosjesAutoRules;
  const UI = global.UI, E = global.MosjesEngine, B = global.MosjesBot;
  const SKIP_BITE = 24, SKIP_MAX = 8000;   // ms

  const P = {
    /* Fight one opponent from MosjesAutoPool.list(). Your deck must be playable (the screen checks first). */
    fight(opp) {
      const D = global.MosjesDeck;
      D.sync();
      const me = Save.me();
      UI.st.auto = { opp, names: [me.name, opp.kind === 'friend' ? opp.name : 'Bot · ' + opp.deckName],
        decks: [{ id: 'my-deck', cards: D.counts(me), finishes: D.finishes(me) }, { id: 'opp:' + opp.key, cards: opp.cards }] };
      UI.st.mode = 'watch';
      UI.startGame('');
    },
    /* Play the rest of the fight without showing it, then show the end. Both sides think ahead (the light version, bot-think.js) in
       small bites, so the page keeps working; after SKIP_MAX the quick bot plays on, so a slow phone never waits long. The wait is
       st.botTimer, so leaving the game stops it, and the fight then stands where it stood. Returns a promise: done. */
    skip() {
      const st = UI.st;
      if (!st.g || st.g.phase === 'over' || (st.skipping === st.g && st.botTimer)) return Promise.resolve();
      clearTimeout(st.botTimer); st.botTimer = null;
      UI.clearPopups(); UI.closeSheet();
      const from = st.g, moves = [], t0 = Date.now();
      let s = from, job = null;
      st.skipping = from;
      UI.render();   // the button says it is busy
      /* One move on s. false = the fight is over (or stuck). */
      function play(a) {
        const actor = E.actor(s);
        let next;
        a = a || { type: 'endTurn' };
        try { next = E.apply(s, a); } catch (e) {
          if (a.type === 'endTurn') return false;
          a = { type: 'endTurn' };
          try { next = E.apply(s, a); } catch (e2) { return false; }
        }
        moves.push([s, next, a, actor]);
        s = next;
        return s.phase !== 'over' && moves.length < 20000;
      }
      function finish() {
        moves.forEach(([was, next, a, actor]) => {
          st.actions.push(a);
          if (global.MosjesWear) global.MosjesWear.track(was, next, a, actor);
          if (global.MosjesBattleRecord) global.MosjesBattleRecord.track(was, next, a, actor);
        });
        st.botTimer = null; st.skipping = null;
        st.g = s; st.pick = null;
        UI.render(); UI.tick();
      }
      return new Promise((done) => {
        const bite = () => {
          if (st.g !== from) { done(); return; }   // another game started meanwhile
          const t = Date.now();
          let on = true;
          while (on && Date.now() - t < SKIP_BITE) {
            if (Date.now() - t0 > SKIP_MAX) { on = play(B.next(s, E.actor(s))); continue; }
            job = job || B.thinker(s, E.actor(s), B.THINK_FAST);
            if (job.more(SKIP_BITE)) { on = play(job.move()); job = null; }
          }
          if (on) { st.botTimer = setTimeout(bite, 0); return; }
          finish(); done();
        };
        st.botTimer = setTimeout(bite, 0);
      });
    },
    /* The fight ended (boot.js UI.onGameOver): wear, rewards (10 paid fights a day), your stats, both decks' records. */
    over(s) {
      const auto = UI.st.auto, result = R.result(s.winner), today = R.day(new Date());
      let pay = null, got = null, worn = [], xp = [];
      const me = Save.changeMe((p) => {
        if (global.MosjesWear) worn = global.MosjesWear.apply(p, null, s.players[0].deckId === 'my-deck');
        pay = R.payout(p.daily.auto, result, today);
        p.daily.auto = pay.auto;
        const W = global.MosjesRewards;
        if (!pay.capped) xp = global.MosjesLevel.collect(() => { got = W.give(p, result, W.perfect(s), today, 'auto'); });
        const a = Object.assign({ wins: 0, losses: 0, draws: 0 }, p.stats.auto);
        a[result === 'win' ? 'wins' : result === 'loss' ? 'losses' : 'draws'] += 1;
        p.stats.auto = a;
      });
      if (!me) return;
      UI.st.wear = worn;
      UI.st.reward = Object.assign({ auto: true, result, coins: 0, packs: 0, capped: pay.capped, left: pay.left, total: me.coins, xp, level: global.MosjesLevel.info(me) }, got);
      if (global.MosjesAutoPool) global.MosjesAutoPool.record(auto.opp, result);
    }
  };
  UI.skipToEnd = P.skip;
  global.MosjesAutoPlay = P;
})(window, window.MosjesSave);
