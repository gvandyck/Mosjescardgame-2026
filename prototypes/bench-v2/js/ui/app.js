/* Bench v2 game screen: state, dispatch and the main loop (pop-ups → end screen → bot → pass cover → prompts). */
(function (UI, E, B) {
  'use strict';
  E.setDeck(window.MOSJES_DECK);

  /* One UI state. The game itself is st.g (E.apply returns the next one). */
  /* mode: 'bot' (Player vs Bot), 'watch' (Bot vs Bot), 'hot' (one phone, two players: test hook only).
     speed: how long Bot vs Bot pop-ups stay (UI.SPEEDS). reward: what this game added to the save (set by js/app/boot.js). */
  UI.st = { mode: 'bot', limit: 0, speed: 'regular', g: null, viewer: 0, pick: null, sheetOpen: null, ended: false, rating: {}, botTimer: null, actions: [], errors: [], reward: null };
  const BOT = 1, BOT_DELAY = 650;
  /* The bot thinks ahead (js/bot-think.js) while it waits for its move: bites of BITE ms, so nothing on the screen stands still, and
     never longer than THINK_MAX after the start of the wait. */
  const BITE = 12, THINK_MAX = 1400;
  /* Bot vs Bot speeds: how long a card's pop-up stays, times the normal time. Only that (Gandalf, 24 Dec): card pulls,
     placements and the wait before a bot move keep their normal time at every speed. */
  UI.SPEEDS = { vslow: 2.5, slow: 1.6, regular: 1, fast: 0.3 };
  UI.SPEED_NAMES = [['vslow', 'Very slow'], ['slow', 'Slow'], ['regular', 'Regular'], ['fast', 'Fast']];
  /* Saved on this device, set in your menu (js/app/me-settings.js). */
  const SPEED_KEY = 'mosjes.bench.botSpeed';
  UI.botSpeed = function (v) { if (!UI.SPEEDS[v]) return; UI.st.speed = v; try { localStorage.setItem(SPEED_KEY, v); } catch (e) { /* private mode */ } };
  try { const v = localStorage.getItem(SPEED_KEY); if (UI.SPEEDS[v]) UI.st.speed = v; } catch (e) { /* private mode */ }
  UI.watching = () => UI.st.mode === 'watch';
  UI.pace = () => (UI.watching() ? UI.SPEEDS[UI.st.speed] || 1 : 1);
  /* Does a bot make this player's moves? */
  UI.isBot = (p) => UI.st.mode === 'watch' || (UI.st.mode === 'bot' && p === BOT);

  /* The names in the game: the logged-in player vs "Bot" (no player logged in: the old Speler 1 / 2). */
  UI.names = function (mode) {
    const me = window.MosjesSave && window.MosjesSave.current();
    if (UI.st.auto) return UI.st.auto.names;   // Auto battle: you vs the opponent's deck (js/app/autobattle-play.js)
    if (mode === 'watch') return ['Bot 1', 'Bot 2'];
    const you = me ? me.name : 'Speler 1';
    return mode === 'bot' ? [you, 'Bot'] : [you, 'Speler 2'];
  };

  /* Which deck each side plays: you play your starter deck (picked after sign-up), the other side the other starter.
     No starter yet (or Bot vs Bot): Sterke Jongens vs Gamekamer. A test can set UI.st.decks.
     UI.st.deckMode 'random' (Home's way out of an unplayable deck): both sides get their own random deck (Gandalf, 2 Dec). */
  UI.decks = function (mode) {
    if (UI.st.auto) return UI.st.auto.decks;
    if (UI.st.decks) return UI.st.decks;
    if (UI.st.deckMode === 'random') return ['random', 'random'];
    const starters = (E.deck.decks || []).filter((d) => d.starter).map((d) => d.id);
    const me = window.MosjesSave && window.MosjesSave.current();
    const mine = mode !== 'watch' && me && me.starterDeck && starters.indexOf(me.starterDeck.id) >= 0 ? me.starterDeck.id : starters[0];
    const bot = starters.find((id) => id !== mine) || mine;
    // You play the deck you built (deck-builder, 2 Dec) when it can be played; else your starter deck.
    const D = window.MosjesDeck;
    if (mode !== 'watch' && me && D) { D.sync(); const p = window.MosjesSave.me(); if (D.check(p).ok) return [{ id: 'my-deck', cards: D.counts(p), finishes: D.finishes(p) }, bot]; }
    return [mine, bot];
  };

  UI.startGame = function (seed) {
    const st = UI.st;
    UI.clearPopups(); UI.clearFx();
    clearTimeout(st.botTimer); st.botTimer = null;
    st.decksUsed = UI.decks(st.mode);   // kept for the debug report's Replay line (your own deck is a card list)
    st.g = E.newGame({ seed: seed || undefined, names: UI.names(st.mode), decks: st.decksUsed,
      turnLimit: st.auto ? window.MosjesAutoRules.TURN_LIMIT : st.limit, tieBreak: st.auto ? 'ko' : null });
    st.viewer = 0; st.pick = null; st.sel = null; st.logOpen = false; st.ended = false; st.rating = {}; st.actions = []; st.errors = []; st.reward = null; st.recorded = false; st.wear = null; st.fxOverDone = false;
    st.spots = {};   // where the Mosjes lie on de Bank (js/ui/bank-spots.js)
    if (window.MosjesWear) window.MosjesWear.reset();
    if (window.MosjesBattleRecord) window.MosjesBattleRecord.reset();
    gameView();
    UI.closeSheet();
    UI.render();
    if (UI.onGameStart) UI.onGameStart();
    UI.tick();
  };

  /* The app shell (js/app/) shows the game as the #game route. */
  function gameView() { if (window.Shell && window.Shell.current() !== 'game') window.Shell.showNow('game'); }
  UI.inGame = () => !!(UI.st.g && UI.st.g.phase !== 'over' && !UI.st.ended);

  /* Leaving the #game route: stop the bot, pop-ups and sheets, and drop the game. */
  UI.leaveGame = function () {
    const st = UI.st;
    /* Already won or lost, with the last moments still playing (Back, or a menu tap): save the result before it goes. */
    if (st.g && st.g.phase === 'over' && !st.recorded && !st.ended) { st.recorded = true; if (UI.onGameOver) UI.onGameOver(st.g); }
    UI.clearPopups(); UI.clearFx(); clearTimeout(st.botTimer); st.botTimer = null;
    UI.closeSheet();
    st.g = null; st.pick = null; st.ended = false; st.auto = null;
    document.getElementById('app').innerHTML = '';
  };
  UI.toDashboard = function () { if (window.Shell) window.Shell.go(window.Shell.home()); };

  /* result: the board after this move as your friend's game has it (only js/app/live/live-game.js, when the two run different
     versions of the game). It counts; this game's own sum only says where the turn switches. */
  UI.dispatch = function (action, result) {
    const st = UI.st, prev = st.g, actor = E.actor(prev);
    if (st.ended) return false;   // the result is in: the board is only there to look at
    let next, before = null; // before: the board just before an attack ended the turn
    try { next = E.apply(prev, action, (s) => { before = s; }); } catch (e) {
      if (!result) {
        st.errors.push('Turn ' + prev.turn + ' P' + actor + ' ' + JSON.stringify(action) + ' refused: ' + e.message);
        UI.toast(e.message); return false;
      }
    }
    if (result) { next = result; if (result.turn === prev.turn) before = null; }
    st.actions.push(action); // with the seed, this replays the game exactly (UI.debugReport)
    if (window.MosjesWear) window.MosjesWear.track(prev, next, action, actor);   // which of your cards were played (wear, 2 Dec)
    if (window.MosjesBattleRecord) window.MosjesBattleRecord.track(prev, next, action, actor);   // cards played, for the battle record (9 Dec)
    st.g = next;
    st.pick = null;
    st.held = before;
    const shown = before || next; // an attack that ends the turn: the switch shows after it (js/ui/turn-hold.js)
    UI.queuePopups(prev, shown, action, actor);
    UI.queueFx(prev, shown, action, actor); // effects: detected from the diff, before the render (old DOM still measurable)
    UI.render();
    UI.playFx(); // played on the new DOM; the engine already moved on (D-08)
    UI.tick();
    return true;
  };

  /* The Skip to the result button (phone and desktop): busy while the rest of the fight is played (js/app/autobattle-play.js). */
  UI.skipBtn = function (cls) {
    const busy = UI.st.skipping && UI.st.skipping === UI.st.g;
    return '<button class="' + cls + '" data-do="skip"' + (busy ? ' disabled>Playing the fight…' : '>Skip to the result') + '</button>';
  };

  UI.render = function () {
    if (UI.st.g) UI.withHeld(UI.renderBoard);
  };

  /* What happens next, in order. Called after every change and when a pop-up or cover closes. */
  UI.tick = function () {
    const st = UI.st, s = st.g;
    if (!s) return;
    if (UI.fxBusy()) return; // the runner calls UI.tick when the effects queue drains
    if (UI.popOn || UI.popQueue.length) { UI.showPopups(); return; }
    if (st.held) { UI.releaseTurn(); return; } // the attack is finished: now the turn switches
    if (s.phase === 'over') {
      if (!st.recorded) { st.recorded = true; if (UI.onGameOver) UI.onGameOver(s); }
      if (!st.fxOverDone) { st.fxOverDone = true; if (UI.fxOver && UI.fxOver(s)) return; } // 75-06: win/lose moment first
      if (!st.ended && !st.sheetOpen) UI.showEnd(false);
      return;
    }
    if (st.ended) return;
    const actor = E.actor(s);
    if (UI.isBot(actor)) {
      if (st.sheetOpen && st.sheetOpen !== 'sheet') UI.closeSheet();
      if (!st.botTimer) botWait(s, actor, BOT_DELAY * (UI.animMode() === 'fast' ? 0.5 : 1));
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
      else if (q.type === 'reroll') UI.rerollSheet();
      else if (q.type === 'double') UI.doubleSheet();
      else if (q.type === 'choose') UI.chooseSheet();
    }
  };

  /* Wait `delay`, thinking meanwhile; then the move. Every wait is st.botTimer, so leaving the game stops it. */
  function botWait(s, actor, delay) {
    const st = UI.st, t0 = Date.now(), job = B.thinker(s, actor);
    const bite = () => {
      const done = job.more(BITE), t = Date.now() - t0;
      if ((done && t >= delay) || t >= Math.max(delay, THINK_MAX)) { botStep(s, job); return; }
      st.botTimer = setTimeout(bite, done ? delay - t : 4);
    };
    st.botTimer = setTimeout(bite, 4);
  }

  function botStep(seen, job) {
    const st = UI.st;
    st.botTimer = null;
    const s = st.g;
    if (!s || s.phase === 'over' || !UI.isBot(E.actor(s)) || UI.popupsBusy() || UI.fxBusy() || st.ended) { UI.tick(); return; }
    if (st.sheetOpen === 'sheet') { st.botTimer = setTimeout(() => botStep(seen, job), 400); return; } // let the player finish reading
    let a = s === seen ? job.move() : B.next(s, E.actor(s));   // another board than the one it thought about: the quick bot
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
      if (UI.isDesk()) { UI.deskTile(uid); return; }   // desktop: your Mosje is selected first (js/ui/desk-input.js)
      UI.inspectMos(uid);
    },
    cancelPick: () => UI.flow.cancelPick(),
    inspectHand: (el) => { if (!UI.st.pick) UI.inspectHand(el.dataset.uid); },
    handCard: (el, ev) => UI.deskHandClick(el, ev),   // desktop fan: a tap lifts first on touch, then the pop-up
    logOpen: () => UI.deskLogOpen(),
    logClose: () => UI.deskLogClose(),
    copyLog: (el) => UI.copyLog(el),
    logFilter: (el) => UI.deskLogFilter(el.dataset.v),
    lastTurn: (el) => UI.deskLogOpen(+el.dataset.t),
    inspectPlace: (el) => { const c = E.placeOf(UI.st.g, +el.dataset.p); if (c) UI.readCard(E.faceId(c), null, () => document.querySelector('#app [data-place="' + el.dataset.p + '"] .dplacecard')); },
    welloe: (el) => UI.welloeSheet(+el.dataset.p),
    deck: () => UI.deckSheet(),
    attack: (el) => UI.flow.attack(+el.dataset.i),
    retreat: () => UI.flow.retreat(),
    ability: (el) => UI.flow.ability(el.dataset.uid, el.dataset.key),
    endTurn: () => { if (UI.watching()) return; UI.st.pick = null; UI.dispatch({ type: 'endTurn' }); },
    log: () => UI.logSheet(),
    result: () => UI.endBack(),
    copyDebug: () => UI.copyDebug(),
    skip: () => { if (UI.skipToEnd) UI.skipToEnd(); }
  });

  /* Playwright hooks (read-only peeks plus a seeded start); harmless in normal play. */
  window.__bench = {
    st: UI.st, E,
    start: (seed, mode, limit, decks) => { UI.st.mode = mode || 'bot'; UI.st.limit = limit || 0; UI.st.decks = decks || UI.st.decks || null; UI.startGame(seed); },
    /* How long Bot vs Bot pop-ups stay: 'vslow' | 'slow' | 'regular' | 'fast'. */
    speed: (v) => { UI.st.speed = v; },
    /* Animations setting 'normal' | 'fast' | 'off', and the effects test hooks (freeze / skip the current moment). */
    anim: (v) => UI.animSetting(v),
    fxHold: (on) => UI.fxHold(on),
    fxSkip: () => UI.fxSkip(),
    /* Rebuild a game from the Replay line of a debug report: { seed, mode, limit, actions }. */
    replay: (r) => {
      const st = UI.st;
      UI.clearPopups(); UI.clearFx(); clearTimeout(st.botTimer); st.botTimer = null;
      st.mode = r.mode || 'hot'; st.limit = r.limit || 0; st.decksUsed = r.decks || null;
      let g = E.newGame({ seed: r.seed, names: UI.names(st.mode), decks: r.decks || ['obby-crew', 'obby-crew'], turnLimit: st.limit });
      const start = g;
      r.actions.forEach((a) => { g = E.apply(g, a); });
      UI.bankRebuild(E, start, r.actions);
      st.g = g; st.actions = r.actions.slice(); st.errors = []; st.pick = null; st.ended = false;
      st.recorded = true; st.fxOverDone = true; st.reward = null; // a rebuilt game never counts for coins or stats
      st.viewer = st.mode === 'bot' ? 0 : E.actor(g);
      gameView();
      UI.closeSheet(); UI.render(); UI.tick();
    }
  };

})(window.UI, window.MosjesEngine, window.MosjesBot);
