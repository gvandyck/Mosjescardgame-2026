/* Bench v2 game screen: the board (docs/proto-bench-v2/board-phone.html, mockups/01-board-final.jpg).
   Bottom = the player holding the phone (UI.st.viewer), top = the opponent. */
(function (UI, E, R) {
  'use strict';
  const esc = UI.esc;

  function koTrack(n, label) {
    let h = '';
    for (let i = 0; i < 3; i++) h += '<span' + (i < n ? ' class="on"' : '') + '></span>';
    return h + (label ? '<small>KO ' + n + '/3</small>' : '');
  }

  function tileFor(s, m, side, big) {
    const pick = UI.st.pick;
    const target = !!(pick && pick.targets.indexOf(m.uid) >= 0);
    const isActive = s.players[side].active === m;
    return UI.tile(s, m, {
      width: big ? 'var(--aw)' : 'var(--bw)', active: isActive, them: side !== UI.st.viewer, target,
      dim: !!(pick && !target), tilt: UI.tilt(m.uid, isActive ? 'active' : 'bench')
    });
  }

  /* De Bank: three spots, each with the Mosje that lies on it or empty (js/ui/bank-spots.js: a Mosje keeps its spot). */
  function benchRow(s, side) {
    return UI.bankSpots(s, side).map((m) => (m ? tileFor(s, m, side, false) : '<div class="tile empty" style="--tw:var(--bw)">De Bank</div>')).join('');
  }

  function activeRow(s, side) {
    const m = s.players[side].active;
    return m ? tileFor(s, m, side, true) : '<div class="tile empty" style="--tw:var(--aw)">Active</div>';
  }

  /* Lasting notes about Places and Snelle (Op Slot, Shhh popo komt!). */
  function lastingNotes(s) {
    const blocked = s.players.filter((pl) => pl.noSnelleUntil >= s.turn);
    /* Both players at once: one line, so there are never more than two notes (the phone keeps room for two). */
    const opSlot = blocked.length > 1 ? '<small class="lasting">Op Slot: nobody can play Snelle</small>'
      : blocked.map((pl) => '<small class="lasting">Op Slot: ' + esc(pl.name) + ' can’t play Snelle</small>').join('');
    /* Lichten Aan!: who can't attack, and for how many of their turns. */
    const dark = s.players.map((pl, i) => [pl, E.lightsLeft(s, i)]).filter((x) => x[1]);
    const lights = dark.length > 1 ? '<small class="lasting">Lichten Aan!: nobody can attack</small>'
      : dark.map(([pl, n]) => '<small class="lasting">Lichten Aan!: ' + esc(pl.name) + ' can’t attack (' + n + ' left)</small>').join('');
    return lights + ((s.lasting || []).filter((l) => l.id === 'shhh-popo').length ? '<small class="lasting">Shhh, popo komt!: no Places played or destroyed</small>' : '') + opSlot;
  }

  /* One player's Active with their Place slot on its left and their deck above their Welloe pile on its right.
     Every part has its own fixed spot in the row, filled or empty, so nothing moves when a Place or a pile changes. */
  function fieldRow(s, side) {
    return '<div class="frow">' + UI.placeSlot(s, side, 'fplace') + '<div class="activeRow">' + activeRow(s, side) + '</div>' +
      '<div class="fpiles">' + UI.deckPile(s, side) + UI.welloePile(s, side) + '</div></div>';
  }

  function banner(s) {
    const st = UI.st, v = st.viewer;
    if (st.pick) {
      return '<div class="banner pick" role="status"><span class="bmain">' + esc(st.pick.prompt) + '</span>' +
        '<button class="cancel" data-do="cancelPick">Cancel</button></div>';
    }
    if (s.phase === 'over' || st.ended) return '<div class="banner you over">Game over' + UI.endBackBtn('cancel') + '</div>';
    if (s.phase === 'setup') return '<div class="banner you">Setup <small>Choosing Actives</small></div>';
    const actor = E.actor(s), side = actor === v ? 'you' : 'them';   // blue is you, red is them, also when the bot plays your side
    if (UI.st.auto) return '<div class="banner ' + side + ' auto">' + esc(s.players[actor].name) + '’s turn <small>Turn ' + s.turn + ' of ' + s.turnLimit * 2 + ' · Auto battle</small>' +
      UI.skipBtn('cancel') + '</div>';
    if (UI.watching()) return '<div class="banner ' + side + '">' + esc(s.players[actor].name) + '’s turn <small>Turn ' + s.turn + ' · Bot vs Bot</small></div>';
    if (s.current === v && actor === v) {
      const pl = s.players[v];
      const open = E.mosjesOf(pl).filter((m) => !m.energyAttached).length;
      const bits = ['Turn ' + s.turn, open ? 'Attach Energy (' + open + ' Mosje' + (open === 1 ? '' : 's') + ' free)' : 'All Mosjes have Energy'];
      if (pl.retreated) bits.push('Retreated ✓');
      return '<div class="banner you">Your turn <small>' + esc(bits.join(' · ')) + '</small></div>';
    }
    if (actor === v) return '<div class="banner pick">Your answer <small>' + esc(s.players[s.current].name) + '’s turn</small></div>';
    return '<div class="banner them">' + esc(s.players[actor].name) + '’s turn <small>Turn ' + s.turn + '</small></div>';
  }

  /* "Their last turn": every log line from the opponent's most recent turn. */
  UI.recapLines = function (s, opp) {
    let t = -1;
    s.log.forEach((l) => { if (l.big && l.p === opp && /^Turn \d+:/.test(l.text)) t = l.t; });
    if (t < 0) return [];
    return s.log.filter((l) => l.t === t && !/^Turn \d+:/.test(l.text) && !/ends the turn\.$/.test(l.text)).map((l) => l.text);
  };

  function actionPanel(s) {
    const v = UI.st.viewer, opp = E.other(v), pl = s.players[v];
    let h = '';
    const recap = UI.recapLines(s, opp);
    if (recap.length) {
      h += '<div class="recap"><b>Their last turn:</b> ' + esc(recap.slice(-6).join(' ')) + '</div>';
    }
    if (s.phase !== 'main' || !pl.active || UI.watching()) return h ? '<section class="sheet glass" aria-label="Actions">' + h + '</section>' : '';
    const mine = E.inMain(s, v);
    const atks = E.attackInfo(s, v);
    const dmg = (c) => (c ? (c.total === null ? c.range[0] + (c.either ? '/' : '–') + c.range[1] : c.total) : '');
    const score = (x) => (x.calc ? (x.calc.total === null ? x.calc.range[1] / 2 : x.calc.total) : 0);
    const best = atks.filter((x) => x.ok).sort((a, b) => score(b) - score(a))[0];
    /* A button that is off says why inside itself (Gandalf, 24 Dec); nothing while it isn't your turn. */
    const off = (reason, cost) => (mine && reason ? UI.whyOff(reason, pl.active.energy, cost) : '');
    h += '<div class="acts">';
    atks.forEach((x) => {
      const ko = x.calc && (x.calc.ko ? '<em>KO</em>' : x.calc.canKo ? '<em>KO?</em>' : '');
      h += '<button class="btn act' + (x === best ? ' primary' : '') + '" data-do="attack" data-i="' + x.index + '"' + (x.ok ? '' : ' disabled') + '>' +
        '<span class="pips">' + UI.pips(E.attackCost(pl.active.energy, x.atk.cost)) + '</span><span>' + esc(x.atk.name) + off(x.reason, x.atk.cost) + '</span><b>' + dmg(x.calc) + '</b>' + (ko || '') + '</button>';
    });
    const ri = E.retreatInfo(s, v);
    h += '<button class="btn ghost act" data-do="retreat"' + (ri.ok ? '' : ' disabled') + '><span>' + UI.retreatLabel(ri, pl.active) + off(ri.reason) + '</span></button>';
    E.abilities(s, v).forEach((ab) => {
      const who = E.nm(ab), label = ab.short || 'draw 1';
      h += '<button class="btn ghost act" data-do="ability" data-uid="' + ab.uid + '"' + (ab.key ? ' data-key="' + ab.key + '"' : '') + (ab.ok ? '' : ' disabled') + '><span>' + esc(who) + ': ' + esc(label) + off(ab.reason) + '</span></button>';
    });
    h += '</div>';
    const shown = best || atks[atks.length - 1];
    if (shown && shown.calc && s.players[opp].active) {
      h += '<p class="math">' + UI.mathBits(E.mathLine(shown.calc), 'you') + ' vs ' +
        esc(E.nm(s.players[opp].active)) + ' ' + shown.calc.hpLeft + ' HP left</p>';
    }
    return '<section class="sheet glass" aria-label="Actions">' + h + '</section>';
  }

  /* Desktop only (hidden on the phone by CSS): the log stays open in the side column, newest first. */
  function sideLog(s) {
    const v = UI.st.viewer;
    return '<section class="sidelog glass" aria-label="Log"><p class="label">Log</p><div class="log">' + s.log.slice().reverse().map((l) =>
      '<div class="' + (l.p === v ? 'me' : 'them') + (l.big ? ' big' : '') + '">' + esc(l.text) + '</div>').join('') + '</div></section>';
  }

  function hand(s) {
    const v = UI.st.viewer, pl = s.players[v];
    if (!pl.hand.length) return '<section class="hand" aria-label="Your hand"><p class="empty">No cards in hand</p></section>';
    const myTurn = E.inMain(s, v) && !UI.watching();
    return '<section class="hand" aria-label="Your hand">' + pl.hand.map((c) => {
      const ok = myTurn && E.playInfo(s, v, c).ok;
      return '<button class="handbtn' + (myTurn && !ok ? ' dim' : '') + (UI.pileHeld(c.uid) ? ' coming' : '') + '" data-do="inspectHand" data-uid="' + c.uid + '" data-holo=".6">' + UI.holoFace(c, 'var(--hw)') + '</button>';
    }).join('') + '</section>';
  }

  /* Shared with the desktop layout (js/ui/desk-*.js). */
  UI.board = { koTrack, benchRow, activeRow, lastingNotes };

  UI.renderBoard = function () {
    if (UI.isDesk && UI.isDesk()) { UI.renderDesk(); return; }
    document.getElementById('app').classList.remove('desk');
    const s = UI.st.g, v = UI.st.viewer, opp = E.other(v), them = s.players[opp], me = s.players[v];
    const myTurn = E.inMain(s, v) && !UI.st.pick && !UI.watching();
    const html =
      '<header class="bar glass top"><div class="who">' + window.MosjesPics.seat(opp, them.name, 'av-bar them') + '<div><b>' + esc(them.name) + '</b>' +
      '<small>Hand <strong>' + them.hand.length + '</strong></small></div></div>' + UI.foeHand(s, opp) +
      '<div class="ko" aria-label="Their Knock Outs: ' + them.ko.length + ' of 3">' + koTrack(them.ko.length) +
      window.MosjesMeMenu.chip({ cls: 'me-pic', pic: 'av-bar' }) + '</div></header>' +   // your menu (js/app/me-menu.js)
      '<section class="zone them" aria-label="Opponent"' + window.MosjesPics.mat(opp) + '><div class="bench">' + benchRow(s, opp) + '</div>' + fieldRow(s, opp) + '</section>' +
      '<section class="mid" aria-label="Turn">' + banner(s) + '<div class="notes">' + lastingNotes(s) + '</div></section>' +
      '<section class="zone you" aria-label="You"' + window.MosjesPics.mat(v) + '>' + fieldRow(s, v) + '<div class="bench">' + benchRow(s, v) + '</div></section>' +
      '<aside class="side">' + actionPanel(s) + sideLog(s) + '</aside>' + hand(s) +
      '<footer class="bar glass bottom"><div class="you-side">' + window.MosjesPics.seat(v, me.name, 'av-bar you') +
      '<div class="ko mine" aria-label="Your Knock Outs: ' + me.ko.length + ' of 3">' + koTrack(me.ko.length, true) + '</div></div>' +
      '<button class="btn" data-do="log">Log</button>' +
      (UI.st.ended ? '' : '<button class="btn' + (myTurn && E.attackInfo(s, v).some((x) => x.ok) ? '' : ' primary') + '" data-do="endTurn"' + (myTurn ? '' : ' disabled') + '>End turn</button>') + '</footer>';   // one main button: the best attack while you can attack (19 Dec)
    const app = document.getElementById('app');
    const scroll = app.querySelector('.hand') ? app.querySelector('.hand').scrollLeft : 0;
    app.innerHTML = html;
    if (app.querySelector('.hand')) app.querySelector('.hand').scrollLeft = scroll;
  };
})(window.UI, window.MosjesEngine, window.MosjesCards);
