/* Bench v2 game screen: end screen (ratings + Copy summary). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  function stats(s) {
    const count = (re) => s.log.filter((l) => re.test(l.text)).length;
    return {
      retreats: count(/ retreats /), protector: count(/ plays The Protector!/), haaltje: count(/ plays Ff Haaltje Nemen!/),
      hocus: count(/^Hocus Pocus dice/), paid: s.log.filter((l) => / discards \d+ Energy to pay/.test(l.text)).reduce((n, l) => n + +l.text.match(/discards (\d+)/)[1], 0)
    };
  }

  UI.summaryText = function () {
    const st = UI.st, s = st.g, r = st.rating, x = stats(s);
    const mins = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
    const result = s.winner === null || s.winner === undefined ? (s.reason || 'Stopped before the end') : s.players[s.winner].name + ' won: ' + s.reason;
    return ['MOSJES Bench v2 playtest · ' + new Date().toISOString().slice(0, 10),
      'Mode: ' + UI.modeName(st.mode) + ' · Seed: ' + s.seed + ' · Turn limit: ' + (s.turnLimit ? s.turnLimit + ' each' : 'off'),
      'Result: ' + result,
      'Turns: ' + s.turn + ' · Minutes: ' + mins + ' · KOs: ' + s.players.map((p) => p.name + ' ' + p.ko.length + '/3').join(', '),
      'Retreats: ' + x.retreats + ' · The Protector: ' + x.protector + ' · Ff Haaltje Nemen: ' + x.haaltje + ' · Hocus Pocus rolls: ' + x.hocus + ' · Energy paid for cards: ' + x.paid,
      'Fun: ' + (r.fun || '-') + '/5 · Meaningful choices: ' + (r.choices || '-') + '/5 · Waiting time: ' + (r.wait || '-') + '/5',
      'Best moment: ' + (r.best || '-'),
      'Biggest annoyance: ' + (r.annoy || '-')].join('\n');
  };

  /* stopped: true when the player chose Stop and rate. */
  UI.showEnd = function (stopped) {
    const st = UI.st, s = st.g;
    if (!s) return;
    st.ended = true;
    st.rating = st.rating || {};
    const mins = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
    let title, why = s.reason;
    if (s.phase === 'over' && s.winner !== null && s.winner !== undefined) {
      const youWon = st.mode === 'bot' || st.auto ? s.winner === 0 : null;
      title = youWon === null ? s.players[s.winner].name + ' wins!' : st.auto ? (youWon ? 'Your deck wins!' : 'Your deck lost') : youWon ? 'You win!' : 'The bot wins';
    } else if (st.auto && s.phase === 'over') title = 'A draw';
    else { title = stopped ? 'Stopped' : 'Time’s up'; why = s.reason || 'Stopped before the end.'; }
    /* What this game added to the save (st.reward: js/app/boot.js for Player vs Bot, autobattle-play.js for Auto battle). */
    const n = (k, one, many) => k + ' ' + (k === 1 ? one : many || one + 's');
    function got() {
      const w = st.reward;
      if (!w) return st.mode === 'watch' ? { none: true, notes: ['Bot vs Bot games don’t count for coins or wins.'] } : { wear: st.wear };
      const tiles = [], notes = [];
      if (w.coins) tiles.push(['+' + UI.num(w.coins), 'coins']);
      if (w.perfect) tiles.push(['+1', 'pack for 3-0']);
      if (w.challenge) tiles.push(['+5', 'packs Daily challenge']);
      if (w.auto && w.capped) notes.push('No coins: you had your 10 paid fights today.');
      notes.push((w.coins || w.capped ? '' : 'No coins · ') + UI.num(w.total) + ' coins now · ' +
        (w.auto ? n(w.left, 'paid fight') + ' left today' : n(w.wins, 'win') + ', ' + n(w.losses, 'loss', 'losses')));
      return { tiles, notes, xp: w.xp, level: w.level, wear: st.wear };
    }
    /* Two choices only: Play again, Home (Gandalf, 6 Dec: KISS). */
    UI.openSheet(UI.endPanel({
      eyebrow: 'Game over', title: esc(title), why: esc(why), got: got(),
      facts: s.turn + ' turns · ' + mins + ' min · KOs ' + s.players.map((p) => esc(p.name) + ' ' + p.ko.length + '/3').join(' · '),
      buttons: '<button class="btn primary" data-do="again">Play again</button><button class="btn" data-do="home">Home</button>'
    }), {
      again: () => { UI.closeSheet(); UI.startGame(''); },
      home: () => { UI.closeSheet(); UI.toDashboard(); }
    }, { dismiss: false, center: true, cls: 'end', kind: 'end' });
  };
})(window.UI, window.MosjesEngine);
