/* Bench v2 game screen: state, dispatch and the main loop (pop-ups → end screen → bot → pass cover → prompts). */
(function (UI, E, B) {
  'use strict';
  E.setDeck(window.MOSJES_DECK);

  /* One UI state. The game itself is st.g (E.apply returns the next one). */
  UI.st = { mode: 'bot', limit: 0, seedText: '', g: null, viewer: 0, pick: null, sheetOpen: null, ended: false, rating: {}, botTimer: null, actions: [], errors: [] };
  const BOT = 1, BOT_DELAY = 650;

  UI.startGame = function (seed) {
    const st = UI.st;
    UI.clearPopups();
    clearTimeout(st.botTimer); st.botTimer = null;
    st.g = E.newGame({ seed: seed || undefined, names: ['Speler 1', 'Speler 2'], turnLimit: st.limit });
    st.viewer = 0; st.pick = null; st.ended = false; st.rating = {}; st.actions = []; st.errors = [];
    gameView();
    UI.closeSheet();
    UI.render();
    UI.tick();
  };

  /* The app shell (js/app/) shows the game as the #game route. */
  function gameView() { if (window.Shell && window.Shell.current() !== 'game') window.Shell.showNow('game'); }

  /* Leaving the #game route: stop the bot, pop-ups and sheets, and drop the game. */
  UI.leaveGame = function () {
    const st = UI.st;
    UI.clearPopups(); clearTimeout(st.botTimer); st.botTimer = null;
    UI.closeSheet();
    st.g = null; st.pick = null; st.ended = false;
    document.getElementById('app').innerHTML = '';
  };
  UI.toDashboard = function () { if (window.Shell) window.Shell.go(window.Shell.home()); };

  UI.dispatch = function (action) {
    const st = UI.st, prev = st.g, actor = E.actor(prev);
    let next;
    try { next = E.apply(prev, action); } catch (e) {
      st.errors.push('Turn ' + prev.turn + ' P' + actor + ' ' + JSON.stringify(action) + ' refused: ' + e.message);
      UI.toast(e.message); return false;
    }
    st.actions.push(action); // with the seed, this replays the game exactly (UI.debugReport)
    st.g = next;
    st.pick = null;
    UI.queuePopups(prev, next, action, actor);
    UI.render();
    UI.tick();
    return true;
  };

  UI.render = function () {
    if (UI.st.g) UI.renderBoard();
  };

  /* What happens next, in order. Called after every change and when a pop-up or cover closes. */
  UI.tick = function () {
    const st = UI.st, s = st.g;
    if (!s) return;
    if (UI.popupsBusy()) { UI.showPopups(); return; }
    if (s.phase === 'over') { if (!st.ended && !st.sheetOpen) UI.showEnd(false); return; }
    if (st.ended) return;
    const actor = E.actor(s);
    if (st.mode === 'bot' && actor === BOT) {
      if (st.sheetOpen && st.sheetOpen !== 'sheet') UI.closeSheet();
      if (!st.botTimer) st.botTimer = setTimeout(botStep, BOT_DELAY);
      return;
    }
    if (st.mode === 'hot' && actor !== st.viewer) {
      st.pick = null;
      if (st.sheetOpen !== 'cover') { UI.render(); UI.coverSheet(actor); }
      return;
    }
    if (st.sheetOpen) return;
    const q = s.queue[0];
    if (q && q.player === st.viewer) {
      if (q.type === 'chooseActive') UI.chooseActiveSheet();
      else if (q.type === 'promote') UI.promoteSheet();
      else if (q.type === 'react') UI.reactSheet();
    }
  };

  function botStep() {
    const st = UI.st;
    st.botTimer = null;
    const s = st.g;
    if (!s || s.phase === 'over' || st.mode !== 'bot' || E.actor(s) !== BOT || UI.popupsBusy() || st.ended) { UI.tick(); return; }
    if (st.sheetOpen === 'sheet') { st.botTimer = setTimeout(botStep, 400); return; } // let the player finish reading
    let a = B.next(s, BOT);
    if (!a) a = { type: 'endTurn' };
    if (!UI.dispatch(a) && a.type !== 'endTurn') UI.dispatch({ type: 'endTurn' });
  }

  /* Board clicks. In targeting mode a tile tap picks; otherwise it opens the inspect sheet. */
  UI.bind(document.getElementById('app'), {
    mos: (uid) => {
      const p = UI.st.pick;
      if (p) {
        if (p.targets.indexOf(uid) < 0) { UI.toast('Pick one of the pulsing Mosjes'); return; }
        UI.st.pick = null;
        UI.render();
        p.done(uid);
        return;
      }
      UI.inspectMos(uid);
    },
    cancelPick: () => UI.flow.cancelPick(),
    inspectHand: (el) => { if (!UI.st.pick) UI.inspectHand(el.dataset.uid); },
    inspectPlace: () => { if (UI.st.g.place) UI.readCard(UI.st.g.place.id); },
    attack: (el) => UI.flow.attack(+el.dataset.i),
    retreat: () => UI.flow.retreat(),
    ability: () => UI.flow.ability(),
    endTurn: () => { UI.st.pick = null; UI.dispatch({ type: 'endTurn' }); },
    log: () => UI.logSheet(),
    copyDebug: () => UI.copyDebug(),
    menu: () => UI.menuSheet()
  });

  /* Playwright hooks (read-only peeks plus a seeded start); harmless in normal play. */
  window.__bench = {
    st: UI.st, E,
    start: (seed, mode, limit) => { UI.st.mode = mode || 'bot'; UI.st.limit = limit || 0; UI.startGame(seed); },
    /* Rebuild a game from the Replay line of a debug report: { seed, mode, limit, actions }. */
    replay: (r) => {
      const st = UI.st;
      UI.clearPopups(); clearTimeout(st.botTimer); st.botTimer = null;
      st.mode = r.mode || 'hot'; st.limit = r.limit || 0;
      let g = E.newGame({ seed: r.seed, names: ['Speler 1', 'Speler 2'], turnLimit: st.limit });
      r.actions.forEach((a) => { g = E.apply(g, a); });
      st.g = g; st.actions = r.actions.slice(); st.errors = []; st.pick = null; st.ended = false;
      st.viewer = st.mode === 'bot' ? 0 : E.actor(g);
      gameView();
      UI.closeSheet(); UI.render(); UI.tick();
    }
  };

  /* The app shell (js/app/boot.js) opens the start screen when the #game route is entered. */
})(window.UI, window.MosjesEngine, window.MosjesBot);
