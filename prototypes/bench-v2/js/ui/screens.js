/* Bench v2 game screen: start screen and end screen (ratings + Copy summary). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  function seg(name, options, current) {
    return '<div class="seg" role="group">' + options.map(([val, label]) =>
      '<button data-do="' + name + '" data-v="' + val + '" class="' + (String(val) === String(current) ? 'on' : '') + '" aria-pressed="' + (String(val) === String(current)) + '">' + esc(label) + '</button>').join('') + '</div>';
  }

  UI.showStart = function () {
    UI.clearPopups();
    UI.st.g = null; UI.st.pick = null; UI.st.ended = false;
    document.getElementById('app').innerHTML = '';
    const st = UI.st;
    const draw = () => {
      const h = '<p class="eyebrow">Bench v2 · playtest prototype</p><h1 class="title">MOSJES</h1>' +
        '<label class="fld">Mode</label>' + seg('mode', [['bot', 'vs Bot'], ['hot', 'Hot-seat']], st.mode) +
        '<label class="fld">Seed<input id="seed" inputmode="text" autocomplete="off" placeholder="Empty = random" value="' + esc(st.seedText || '') + '"></label>' +
        '<label class="fld">Turn limit (each)</label>' + seg('limit', [[0, 'Off'], [5, '5'], [10, '10']], st.limit) +
        '<button class="btn primary" data-do="start">Start</button>' +
        (window.Shell ? '<button class="btn ghost" data-do="home">Back to the dashboard</button>' : '') +
        '<p class="label">How to play</p><ul class="rules">' +
        '<li>Knock Out <b>3</b> of their Mosjes to win. Only the Actives fight; up to 3 wait on the Bench.</li>' +
        '<li>Each turn: draw 1, attach <b>1 Energy</b>, Bench Mosjes, play Piecies and 1 Place, retreat once.</li>' +
        '<li>Attacks need the Energy pips shown (white = any). Nothing is spent. <b>Attacking ends your turn.</b></li>' +
        '<li>Piecies and Snelle cost Energy: discard that many attached Energy from your Mosjes.</li>' +
        '<li>Physical beats Digital beats Creative beats Physical: +20. Tap any card to read it.</li></ul>';
      UI.openSheet(h, {
        mode: (el) => { st.seedText = document.getElementById('seed').value; st.mode = el.dataset.v; draw(); },
        limit: (el) => { st.seedText = document.getElementById('seed').value; st.limit = +el.dataset.v; draw(); },
        home: () => UI.toDashboard(),
        start: () => { st.seedText = document.getElementById('seed').value.trim(); UI.closeSheet(); UI.startGame(st.seedText); }
      }, { dismiss: false, center: true, cls: 'start', kind: 'start' });
    };
    draw();
  };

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
      'Mode: ' + (st.mode === 'bot' ? 'vs Bot' : 'Hot-seat') + ' · Seed: ' + s.seed + ' · Turn limit: ' + (s.turnLimit ? s.turnLimit + ' each' : 'off'),
      'Result: ' + result,
      'Turns: ' + s.turn + ' · Minutes: ' + mins + ' · KOs: ' + s.players.map((p) => p.name + ' ' + p.ko.length + '/3').join(', '),
      'Retreats: ' + x.retreats + ' · The Protector: ' + x.protector + ' · Ff Haaltje Nemen: ' + x.haaltje + ' · Hocus Pocus rolls: ' + x.hocus + ' · Energy paid for cards: ' + x.paid,
      'Fun: ' + (r.fun || '-') + '/5 · Meaningful choices: ' + (r.choices || '-') + '/5 · Waiting time: ' + (r.wait || '-') + '/5',
      'Best moment: ' + (r.best || '-'),
      'Biggest annoyance: ' + (r.annoy || '-')].join('\n');
  };

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => fallback(text));
    return Promise.resolve(fallback(text));
  }
  function fallback(text) {
    const ta = document.getElementById('summary');
    if (!ta) return false;
    ta.value = text; ta.hidden = false; ta.focus(); ta.select();
    try { return document.execCommand('copy'); } catch (e) { return false; }
  }

  /* stopped: true when the player chose Stop and rate. */
  UI.showEnd = function (stopped) {
    const st = UI.st, s = st.g;
    if (!s) return;
    st.ended = true;
    st.rating = st.rating || {};
    const r = st.rating;
    const mins = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
    let head;
    if (s.phase === 'over' && s.winner !== null && s.winner !== undefined) {
      const youWon = st.mode === 'bot' ? s.winner === 0 : null;
      head = (youWon === null ? esc(s.players[s.winner].name) + ' wins!' : youWon ? 'You win!' : 'The bot wins') + '</h2><p>' + esc(s.reason);
    } else head = (stopped ? 'Stopped' : 'Time’s up') + '</h2><p>' + esc(s.reason || 'Stopped before the end.');
    const rate = (key, label) => '<label class="fld">' + label + '</label>' + seg('rate', [1, 2, 3, 4, 5].map((n) => [key + ':' + n, String(n)]), key + ':' + (r[key] || 0));
    const draw = () => {
      const h = '<p class="eyebrow">Game over</p><h2>' + head + '</p><p>' + s.turn + ' turns · ' + mins + ' min · KOs ' + s.players.map((p) => esc(p.name) + ' ' + p.ko.length + '/3').join(' · ') + '</p>' +
        rate('fun', 'Fun') + rate('choices', 'Meaningful choices') + rate('wait', 'Waiting time (5 = no waiting)') +
        '<label class="fld">Best moment<input id="best" value="' + esc(r.best || '') + '"></label>' +
        '<label class="fld">Biggest annoyance<input id="annoy" value="' + esc(r.annoy || '') + '"></label>' +
        '<textarea id="summary" class="summary" rows="8" readonly hidden></textarea>' +
        '<div class="row"><button class="btn primary" data-do="copy">Copy summary</button><button class="btn" data-do="again">Play again</button></div>' +
        '<div class="row"><button class="btn ghost" data-do="board">Back to the board</button><button class="btn ghost" data-do="newGame">New game</button></div>';
      UI.openSheet(h, {
        rate: (el) => { keep(); const [k, n] = el.dataset.v.split(':'); r[k] = +n; draw(); },
        copy: () => { keep(); copy(UI.summaryText()).then((ok) => UI.toast(ok ? 'Summary copied. Paste it into the chat.' : 'Select the text above and copy it.')); },
        again: () => { keep(); UI.closeSheet(); UI.startGame(''); },
        board: () => { keep(); UI.closeSheet(); },
        newGame: () => { keep(); UI.closeSheet(); UI.showStart(); }
      }, { dismiss: false, center: true, cls: 'end', kind: 'end' });
    };
    const keep = () => { const b = document.getElementById('best'), a = document.getElementById('annoy'); if (b) r.best = b.value.trim(); if (a) r.annoy = a.value.trim(); };
    draw();
  };
})(window.UI, window.MosjesEngine);
