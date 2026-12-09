/* Bench v2 app shell: the game as a route, then start the router. Loaded last.
   Screen 4 (game link-up): the links that start a game straight away, the "Leave this game?" question on the
   phone's Back button, and rewards + wins/losses for a finished Player vs Bot game (docs/proto-bench-v2/screens/HANDOFF-04-game-link.md). */
(function (global, Shell, UI, Save) {
  'use strict';
  let autoStart = null; // 'bot' | 'watch' when the game was opened by #game/bot or #game/watch

  /* #game shows the game's own #app. Entering opens the start screen unless a game is already running
     (or a #game/<mode> link asked for a game straight away); leaving stops the game (bot, pop-ups, sheets). */
  Shell.route('game', {
    game: true,
    enter: () => {
      if (autoStart) { UI.st.mode = autoStart; autoStart = null; UI.startGame(''); return; }
      if (!UI.st.g && UI.st.sheetOpen !== 'start') UI.showStart();
    },
    leave: () => { guard = false; UI.leaveGame(); }
  });
  /* #game/bot and #game/watch start that game at once; #game/pvp opens the start screen with "coming soon".
     They hand over to #game (the address bar then says #game), so Back and Play again work as usual. */
  ['bot', 'watch', 'pvp'].forEach((mode) => Shell.route('game/' + mode, {
    game: true,
    enter: () => {
      if (mode !== 'pvp') autoStart = mode;
      Shell.showNow('game');
      if (mode === 'pvp') UI.toast(UI.PVP_SOON);
    }
  }));

  /* ---------- Back button: ask before dropping a running game ----------
     While a game runs there is one extra history entry with the same address (#game). Back removes it: the address
     doesn't change, so the router does nothing and we ask. Stay puts the entry back; Leave goes home. */
  let guard = false;
  function arm() {
    if (guard || Shell.current() !== 'game') return;
    history.pushState({ benchGuard: true }, '', location.hash);
    guard = true;
  }
  UI.onGameStart = arm;
  global.addEventListener('popstate', () => {
    if (!guard || Shell.current() !== 'game' || location.hash !== '#game') return; // the router handles real route changes
    guard = false;
    if (UI.inGame()) askLeave();
    else Shell.showNow(Shell.home());
  });
  function askLeave() {
    const counts = UI.st.mode === 'bot' || !!UI.st.auto;
    const h = '<p class="eyebrow">' + UI.esc(UI.modeName(UI.st.mode)) + '</p><h2>Leave this game?</h2>' +
      '<p>' + (counts ? 'It won’t count: no coins, no win and no loss.' : 'The bots stop playing.') + '</p>' +
      '<div class="row"><button class="btn primary" data-do="stay">Stay</button><button class="btn" data-do="leave">Leave</button></div>';
    UI.openSheet(h, {
      stay: () => { UI.closeSheet(); arm(); UI.render(); UI.tick(); },
      leave: () => { UI.closeSheet(); Shell.showNow(Shell.home()); }
    }, { dismiss: false, center: true, cls: 'leave' }); // kind 'sheet': the bot waits while this is open
  }

  /* ---------- A finished game → the save ---------- */
  /* Player vs Bot: coins, free packs, the Daily challenge (js/app/game-rewards.js) and stats; stopped or left games give nothing. Player vs Bot and hot-seat: your played cards can wear (js/app/wear.js, Gandalf 2 Dec). */
  /* Every card id in a player's game state (deck, hand, discard, field, attached cards…). */
  function cardIds(pl) {
    const out = [], E = global.MosjesEngine, walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (typeof o.id === 'string' && o.uid != null && E.def(o.id)) out.push(o.id);
      Object.keys(o).forEach((k) => { if (typeof o[k] === 'object') walk(o[k]); });
    };
    walk(pl);
    return out;
  }
  UI.onGameOver = function (s) {
    if (global.MosjesBattles) global.MosjesBattles.finished(s);   // battle tracking (9 Dec): every kind of fight, never throws, never waits
    if (UI.st.auto && global.MosjesAutoPlay) { global.MosjesAutoPlay.over(s); heat(s); return; }   // Auto battle (3 Dec)
    const mode = UI.st.mode, wears = (mode === 'bot' || mode === 'hot') && global.MosjesWear;
    if (!Save.current() || (mode !== 'bot' && !wears)) return;
    const result = s.winner === 0 ? 'win' : s.winner === 1 ? 'loss' : 'draw';
    const R = global.MosjesRewards;
    let worn = [], got = null, xp = [];
    const me = Save.changeMe((p) => {
      if (wears) worn = global.MosjesWear.apply(p, null, s.players[0].deckId === 'my-deck');
      if (mode !== 'bot') return;
      p.stats.games += 1;
      if (result === 'win') p.stats.wins += 1;
      if (result === 'loss') p.stats.losses += 1;
      xp = global.MosjesLevel.collect(() => { got = R.give(p, result, R.perfect(s), R.day(new Date()), 'bot'); });
    });
    UI.st.wear = worn;
    /* Slab Market meta bonus (2 Dec): every card in the winning deck gets a little Heat. */
    heat(s);
    if (mode === 'bot') UI.st.reward = Object.assign({ result, total: me.coins, wins: me.stats.wins, losses: me.stats.losses, xp, level: global.MosjesLevel.info(me) }, got);
  };

  function heat(s) { if (global.MarketService && (s.winner === 0 || s.winner === 1)) global.MarketService.battleWon(cardIds(s.players[s.winner])); }

  Save.start(Shell.boot);
})(window, window.Shell, window.UI, window.MosjesSave);
