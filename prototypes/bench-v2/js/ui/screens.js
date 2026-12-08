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
        (st.deckMode === 'random' ? '' : deckHint(st)) +
        '<label class="fld">Seed<input id="seed" inputmode="text" autocomplete="off" placeholder="Empty = random" value="' + esc(st.seedText || '') + '"></label>' +
        '<label class="fld">Turn limit (each)</label>' + seg('limit', [[0, 'Off'], [5, '5'], [10, '10']], st.limit) +
        '<button class="btn primary" data-do="start">Start</button>' +
        (window.Shell ? '<button class="btn ghost" data-do="home">Back to Home</button>' : '') +
        '<p class="label">How to play</p><ul class="rules">' +
        '<li>Knock Out <b>3</b> of their Mosjes to win. Only the Actives fight; up to 3 wait on de Bank.</li>' +
        '<li>Each turn: draw 1, attach <b>1 Energy</b>, put Mosjes on de Bank, play Piecies and 1 Place, retreat once.</li>' +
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
        home: () => { UI.closeSheet(); if (window.Shell) UI.toDashboard(); else UI.showStart(); }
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
      return '<p class="wear-note"><b>Wear:</b> ' + list.map((x) => esc(E.defs[x.id].name) + ' (' + PART[x.part] + ' ' + x.from + ' → ' + x.to + ')').join(', ') + '</p>';
    }
    draw();
  };
})(window.UI, window.MosjesEngine);
