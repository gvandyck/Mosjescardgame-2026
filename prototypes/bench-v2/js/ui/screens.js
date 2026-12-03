/* Bench v2 game screen: start screen and end screen (ratings + Copy summary). */
(function (UI, E) {
  'use strict';
  const esc = UI.esc;

  const seg = UI.seg;
  /* My deck that can't be played yet: say so (you then play your starter deck). Deck-builder, 2 Dec. */
  function deckHint(st) {
    const D = window.MosjesDeck, S = window.MosjesSave, me = S && S.current() && S.me();
    if (st.mode === 'watch' || !D || !me || !Array.isArray(me.deck)) return '';
    const k = D.check(me);
    return k.ok ? '<p class="hint">You play your own deck: ' + k.size + ' cards.</p>'
      : '<p class="hint">Your deck can’t be played yet (' + esc(k.reasons.join(' ')) + '). You play your starter deck instead. Fix it in the Collection: Edit deck.</p>';
  }

  UI.showStart = function () {
    UI.clearPopups();
    UI.st.g = null; UI.st.pick = null; UI.st.ended = false; UI.st.auto = null;
    document.getElementById('app').innerHTML = '';
    const st = UI.st;
    const draw = () => {
      const h = '<p class="eyebrow">Bench v2 · playtest prototype</p><h1 class="title">MOSJES</h1>' +
        '<label class="fld">Mode</label>' + seg('mode', [['bot', 'Player vs Bot'], ['watch', 'Bot vs Bot'], ['pvp', 'PVP · soon']], st.mode) +
        (st.mode === 'watch' ? '<label class="fld">Speed</label>' + seg('speed', UI.SPEED_NAMES, st.speed) : '') +
        '<label class="fld">Deck</label>' + seg('deck', [['mine', st.mode === 'watch' ? 'Starter decks' : 'My deck'], ['random', 'Random deck']], st.deckMode || 'mine') +
        (st.deckMode === 'random' ? '<p class="hint">Both sides get their own random deck from all cards, also ones you don’t have.</p>' : deckHint(st)) +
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
        mode: (el) => {
          st.seedText = document.getElementById('seed').value;
          if (el.dataset.v === 'pvp') { UI.toast(UI.PVP_SOON); return; }
          st.mode = el.dataset.v; draw();
        },
        speed: (el) => { st.seedText = document.getElementById('seed').value; st.speed = el.dataset.v; draw(); },
        deck: (el) => { st.seedText = document.getElementById('seed').value; st.deckMode = el.dataset.v; draw(); },
        limit: (el) => { st.seedText = document.getElementById('seed').value; st.limit = +el.dataset.v; draw(); },
        home: () => UI.toDashboard(),
        start: () => { if (st.mode !== 'bot' && st.mode !== 'watch') st.mode = 'bot'; st.seedText = document.getElementById('seed').value.trim(); UI.closeSheet(); UI.startGame(st.seedText); }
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
      'Mode: ' + UI.modeName(st.mode) + ' · Seed: ' + s.seed + ' · Turn limit: ' + (s.turnLimit ? s.turnLimit + ' each' : 'off'),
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
      const youWon = st.mode === 'bot' || st.auto ? s.winner === 0 : null;
      head = (youWon === null ? esc(s.players[s.winner].name) + ' wins!' : st.auto ? (youWon ? 'Your deck wins!' : 'Your deck lost') : youWon ? 'You win!' : 'The bot wins') + '</h2><p>' + esc(s.reason);
    } else if (st.auto && s.phase === 'over') head = 'A draw</h2><p>' + esc(s.reason);
    else head = (stopped ? 'Stopped' : 'Time’s up') + '</h2><p>' + esc(s.reason || 'Stopped before the end.');
    const rate = (key, label) => '<label class="fld">' + label + '</label>' + seg('rate', [1, 2, 3, 4, 5].map((n) => [key + ':' + n, String(n)]), key + ':' + (r[key] || 0));
    const draw = () => {
      const h = '<p class="eyebrow">Game over</p><h2>' + head + '</p>' + reward() + '<p>' + s.turn + ' turns · ' + mins + ' min · KOs ' + s.players.map((p) => esc(p.name) + ' ' + p.ko.length + '/3').join(' · ') + '</p>' +
        rate('fun', 'Fun') + rate('choices', 'Meaningful choices') + rate('wait', 'Waiting time (5 = no waiting)') +
        '<label class="fld">Best moment<input id="best" value="' + esc(r.best || '') + '"></label>' +
        '<label class="fld">Biggest annoyance<input id="annoy" value="' + esc(r.annoy || '') + '"></label>' +
        '<textarea id="summary" class="summary" rows="8" readonly hidden></textarea>' +
        '<div class="row"><button class="btn primary" data-do="copy">Copy summary</button><button class="btn" data-do="again">Play again</button></div>' +
        (st.auto && window.Shell ? '<div class="row"><button class="btn primary" data-do="opponents">Pick another opponent</button></div>' : '') +
        (window.Shell ? '<div class="row"><button class="btn" data-do="home">Back to the dashboard</button></div>' : '') +
        '<div class="row"><button class="btn ghost" data-do="board">Back to the board</button><button class="btn ghost" data-do="newGame">New game</button></div>';
      UI.openSheet(h, {
        rate: (el) => { keep(); const [k, n] = el.dataset.v.split(':'); r[k] = +n; draw(); },
        copy: () => { keep(); copy(UI.summaryText()).then((ok) => UI.toast(ok ? 'Summary copied. Paste it into the chat.' : 'Select the text above and copy it.')); },
        again: () => { keep(); UI.closeSheet(); UI.startGame(''); },
        board: () => { keep(); UI.closeSheet(); },
        home: () => { keep(); UI.closeSheet(); UI.toDashboard(); },
        opponents: () => { keep(); UI.closeSheet(); window.Shell.go('autobattle'); },
        newGame: () => { keep(); UI.closeSheet(); UI.showStart(); }
      }, { dismiss: false, center: true, cls: 'end', kind: 'end' });
    };
    /* What this game added to the save (js/app/boot.js fills st.reward when a Player vs Bot game ends). */
    const n = (k, one, many) => k + ' ' + (k === 1 ? one : many || one + 's');
    function reward() {
      const w = st.reward;
      if (w && w.auto) return '<p class="reward">' + (w.capped ? 'No coins: you had your 10 paid fights today. ' : '<b>+' + w.coins + ' coins</b> · ') +
        w.total + ' coins now · ' + n(w.left, 'paid fight') + ' left today</p>' + wear();
      if (!w) return st.mode === 'watch' ? '<p class="reward none">Bot vs Bot games don’t count for coins or wins.</p>' : wear();
      return '<p class="reward"><b>+' + w.coins + ' coins</b> · ' + w.total + ' coins now · ' + n(w.wins, 'win') + ', ' + n(w.losses, 'loss', 'losses') + '</p>' + wear();
    }
    /* Cards of yours that got a little damaged this game (js/app/wear.js). */
    const PART = { centering: 'centering', corners: 'corners', surface: 'surface', print: 'print' };
    function wear() {
      const list = st.wear;
      if (!list) return '';
      if (!list.length) return '<p class="wear-note">Your cards came through this game without a scratch.</p>';
      return '<p class="wear-note"><b>Wear:</b> ' + list.map((x) => esc(E.defs[x.id].name) + ' (' + PART[x.part] + ' ' + x.from + ' → ' + x.to + ')').join(', ') + '</p>';
    }
    const keep = () => { const b = document.getElementById('best'), a = document.getElementById('annoy'); if (b) r.best = b.value.trim(); if (a) r.annoy = a.value.trim(); };
    draw();
  };
})(window.UI, window.MosjesEngine);
