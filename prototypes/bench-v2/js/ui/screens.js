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
    let head;
    if (s.phase === 'over' && s.winner !== null && s.winner !== undefined) {
      const youWon = st.mode === 'bot' || st.auto ? s.winner === 0 : null;
      head = (youWon === null ? esc(s.players[s.winner].name) + ' wins!' : st.auto ? (youWon ? 'Your deck wins!' : 'Your deck lost') : youWon ? 'You win!' : 'The bot wins') + '</h2><p>' + esc(s.reason);
    } else if (st.auto && s.phase === 'over') head = 'A draw</h2><p>' + esc(s.reason);
    else head = (stopped ? 'Stopped' : 'Time’s up') + '</h2><p>' + esc(s.reason || 'Stopped before the end.');
    /* Two choices only: Play again, Home (Gandalf, 6 Dec: KISS). */
    const draw = () => {
      const h = '<p class="eyebrow">Game over</p><h2>' + head + '</p>' + reward() + xpGain() + '<p>' + s.turn + ' turns · ' + mins + ' min · KOs ' + s.players.map((p) => esc(p.name) + ' ' + p.ko.length + '/3').join(' · ') + '</p>' +
        '<div class="row"><button class="btn primary" data-do="again">Play again</button><button class="btn" data-do="home">Home</button></div>';
      UI.openSheet(h, {
        again: () => { UI.closeSheet(); UI.startGame(''); },
        home: () => { UI.closeSheet(); UI.toDashboard(); }
      }, { dismiss: false, center: true, cls: 'end', kind: 'end' });
    };
    /* What this game added to the save (st.reward: js/app/boot.js for Player vs Bot, autobattle-play.js for Auto battle). */
    const n = (k, one, many) => k + ' ' + (k === 1 ? one : many || one + 's');
    function earned(w) {
      const bits = [w.coins ? '<b>+' + w.coins + ' coins</b>' : 'No coins'];
      if (w.perfect) bits.push('<b>+1 pack</b> for 3-0');
      if (w.challenge) bits.push('<b>+5 packs</b> Daily challenge');
      return bits.join(' · ') + ' · ';
    }
    function reward() {
      const w = st.reward;
      if (w && w.auto) return '<p class="reward">' + (w.capped ? 'No coins: you had your 10 paid fights today. ' : earned(w)) +
        w.total + ' coins now · ' + n(w.left, 'paid fight') + ' left today</p>' + wear();
      if (!w) return st.mode === 'watch' ? '<p class="reward none">Bot vs Bot games don’t count for coins or wins.</p>' : wear();
      return '<p class="reward">' + earned(w) + w.total + ' coins now · ' + n(w.wins, 'win') + ', ' + n(w.losses, 'loss', 'losses') + '</p>' + wear();
    }
    /* The XP this game gave, and your level line (js/app/level-ui.js). */
    function xpGain() {
      const w = st.reward, U = window.MosjesLevelUI;
      return U && w && w.level ? U.earned(w.xp, w.level) : '';
    }
    /* Cards of yours that got a little damaged this game (js/app/wear.js). */
    const PART = { centering: 'centering', corners: 'corners', surface: 'surface', print: 'print' };
    function wear() {
      const list = st.wear;
      if (!list) return '';
      if (!list.length) return '<p class="wear-note">Your cards came through this game without a scratch.</p>';
      return '<p class="wear-note"><b>Wear:</b> ' + list.map((x) => esc(window.MosjesMarketUI.cardName(x.id)) + ' (' + PART[x.part] + ' ' + x.from + ' → ' + x.to + ')').join(', ') + '</p>';
    }
    draw();
  };
})(window.UI, window.MosjesEngine);
