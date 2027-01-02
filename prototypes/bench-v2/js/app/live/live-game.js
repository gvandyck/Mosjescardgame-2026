/* Bench v2 friend match: the board. Your moves are played here and sent; your friend's arrive and go through the same
   UI.dispatch, so the pop-ups and effects are the same as in any game. UI.st.mode = 'live', UI.st.viewer = your seat.
   It wraps the game screen's own functions instead of changing them. Leaving loses nothing: the match stays in the
   database and "Your games" (live-screen.js) opens it again. */
(function (global, UI, E, Shell, Save, L, Store) {
  'use strict';
  const CATCH_UP = 12;   // more missed moves than this: show the board as it is now instead of playing them all
  const PROBLEM = {
    move: 'The two phones don’t agree about the last move.',
    deck: 'A deck in this game has a card this phone doesn’t know. Reload the page.',
    state: 'The saved board of this game can’t be read.',
    gone: 'This game was removed.',
    lost: 'The connection to this game stopped. Open it again from Friend games.'
  };
  const version = () => global.__liveVersion || (global.document.querySelector('meta[name="build"]') || {}).content || 'dev';
  const esc = (s) => UI.esc(s);
  const base = { dispatch: UI.dispatch, tick: UI.tick, start: UI.startGame, leave: UI.leaveGame, battleLeave: UI.battleLeave, battleActs: UI.battleActs, end: UI.showEnd, copy: UI.copyDebug, name: UI.modeName };
  let live = null;   // { id, match, keys: moves played here, stop, replaying, halted, told }
  let timer = null;

  const them = () => UI.st.g.players[E.other(UI.st.viewer)].name;
  const myLook = (side) => (side && side.look) || {};

  function close() {
    clearTimeout(timer);
    if (!live) return;
    if (live.stop) live.stop();
    live = null;
    UI.st.live = null;
    delete global.document.body.dataset.live;
    if (UI.st.mode === 'live') UI.st.mode = 'bot';
  }

  /* Where the Mosjes lie on de Bank is the table's own memory (js/ui/bank-spots.js), not part of the stored board:
     walk the match's moves once more to get it back. Never stops a match. */
  function bankSpots(match) {
    try { UI.bankRebuild(E, L.start(E, match), (match.moves || []).map((m) => JSON.parse(m.a))); } catch (e) { UI.st.spots = {}; }
  }

  /* Show a joined match on the board. → false when it can't be shown. */
  function open(match) {
    const r = L.load(E, match, version());
    if (r.error) { UI.toast(PROBLEM[r.error]); return false; }
    close();
    const st = UI.st, seat = L.seat(match, Store.uid());
    UI.clearPopups(); UI.clearFx(); clearTimeout(st.botTimer); st.botTimer = null;
    live = { id: match.id, match, keys: r.keys, stop: null, replaying: false, halted: '', told: false };
    Object.assign(st, { mode: 'live', auto: null, live: { id: match.id, uid: match.players[1 - seat], look: myLook(seat === 0 ? match.guest : match.host) }, g: r.g, viewer: seat,
      pick: null, ended: false, rating: {}, actions: [], errors: [], reward: null, recorded: false, wear: null, fxOverDone: false, decksUsed: null });
    if (r.g.phase === 'over' || match.status === 'done') { st.recorded = true; st.fxOverDone = true; }   // looking back: no fanfare
    if (global.MosjesWear) global.MosjesWear.reset();
    if (global.MosjesBattleRecord) global.MosjesBattleRecord.reset();
    global.document.body.dataset.live = '1';   // no "Copy for Claude": it would show your friend's hand (css/screens/live.css)
    if (Shell.current() !== 'game') Shell.showNow('game');
    UI.closeSheet();
    bankSpots(match);
    UI.render();
    live.stop = Store.watch(match.id, update);
    UI.tick();
    return true;
  }

  /* The match changed in the database. */
  function update(match, lost) {
    if (!live) return;
    if (!match) { halt(lost && lost !== 'permission-denied' ? 'lost' : 'gone'); return; }
    if (match.id !== live.id) return;
    live.match = match;
    const same = live.keys.every((k, i) => match.moves[i] && L.moveKey(match.moves[i]) === k);
    if (!same) { if (!match.pending) reload(match); return; }   // a move of yours was refused: take the database's game
    UI.tick();
  }

  /* Take the whole board from the match again (refused move, many missed moves, another version). */
  function reload(match) {
    const r = L.load(E, match, version());
    if (r.error) { halt(r.error); return; }
    live.match = match;
    live.keys = r.keys;
    UI.clearPopups(); UI.clearFx(); UI.closeSheet();
    Object.assign(UI.st, { g: r.g, pick: null, ended: false });
    bankSpots(match);
    UI.render();
    UI.tick();
  }

  /* Your friend plays another version of the game: the board in the match is the real one, but the move is still shown, from
     the difference between the two boards (Gandalf, 2 Jan 2027: a Knock Out came without the attack). Moves before the
     last one are played here first (pump); one this version can't play is shown together with what came after it. */
  function takeOver(match) {
    const r = L.load(E, match, version());
    if (r.error) { halt(r.error); return; }
    let action;
    try { action = JSON.parse(match.moves[match.moves.length - 1].a); } catch (e) { reload(match); return; }
    live.keys = r.keys;
    UI.closeSheet();
    live.replaying = true;
    try { if (!UI.dispatch(action, r.g)) reload(match); } catch (e) { console.warn('[live] move not shown', e && e.message); reload(match); } finally { if (live) live.replaying = false; }
  }

  function halt(why) {
    if (!live || live.halted) return;
    live.halted = why;
    UI.clearPopups(); UI.closeSheet();
    UI.st.pick = null;
    UI.openSheet('<p class="eyebrow">Friend match</p><h2>This game can’t go on</h2><p>' + esc(PROBLEM[why]) + '</p>' +
      '<div class="row"><button class="btn primary" data-do="games">Friend games</button><button class="btn" data-do="home">Home</button></div>',
    exits(), { dismiss: false, center: true, cls: 'end', kind: 'end' });
  }

  const exits = () => ({ games: () => { UI.closeSheet(); Shell.go('play'); }, home: () => { UI.closeSheet(); UI.toDashboard(); } });

  /* Your friend's next move, or their giving up. → true when the normal loop must wait for this. */
  function pump() {
    const st = UI.st, match = live.match;
    if (live.halted || UI.fxBusy() || UI.popupsBusy()) return false;
    const missed = match.moves.length - live.keys.length;
    if (missed > 0) {
      if (st.sheetOpen === 'sheet') { clearTimeout(timer); timer = setTimeout(() => UI.tick(), 400); return true; }   // let them read
      const move = match.moves[live.keys.length];
      if (move.v !== version() && !live.told) { live.told = true; UI.toast('Your games are different versions. Both reload the page.'); }
      if (missed > CATCH_UP) { reload(match); return true; }
      const r = L.read(E, st.g, move);
      if (match.moves.some((m) => m.v !== version()) && (missed === 1 || !r)) { takeOver(match); return true; }
      if (!r) { halt('move'); return true; }
      live.keys.push(L.moveKey(move));
      live.replaying = true;
      try { UI.dispatch(r.action); } finally { if (live) live.replaying = false; }
      return true;
    }
    if (match.status === 'done' && match.end === 'giveup' && !st.ended) {
      UI.closeSheet();
      endSheet();
      return true;
    }
    return false;
  }

  /* A move the database refused (your friend gave up first, or you moved on another phone). */
  function refused(id, e) {
    console.warn('[live] move refused', e && e.code);
    if (!live || live.id !== id) return;
    UI.toast('That move did not count.');
    Store.get(id).then((m) => { if (m && live && live.id === id) reload(m); });
  }

  UI.dispatch = function (action, result) {
    const st = UI.st;
    if (!live || st.mode !== 'live' || live.replaying) return base.dispatch(action, result);
    const match = live.match;
    if (live.halted || match.status !== 'playing' || match.moves.length > live.keys.length || E.actor(st.g) !== st.viewer) return false;
    const actor = st.viewer, id = live.id;
    if (!base.dispatch(action)) return false;
    const patch = L.after(E, live.match, UI.st.g, action, actor, version());
    live.match = Object.assign({}, live.match, patch);
    live.keys.push(L.moveKey(patch.moves[patch.moves.length - 1]));
    Store.send(id, patch).catch((e) => refused(id, e));
    if (global.navigator.onLine === false) UI.toast('No connection: your move is sent when you’re back online.');
    return true;
  };

  UI.tick = function () {
    if (live && UI.st.mode === 'live' && UI.st.g && pump()) return;
    base.tick();
  };

  UI.startGame = function (seed) { close(); base.start(seed); };
  UI.leaveGame = function () { base.leave(); close(); };
  UI.modeName = (mode) => (mode === 'live' ? 'Friend match' : base.name(mode));
  UI.copyDebug = function () { if (live) { UI.toast('Not in a friend match.'); return undefined; } return base.copy(); };

  function endSheet() {
    const st = UI.st, s = st.g, match = live.match, gave = match.end === 'giveup';
    const winner = gave ? match.winner : s.winner, name = them();
    const head = winner === null || winner === undefined ? 'A draw' : winner === st.viewer ? 'You win!' : gave ? 'You gave up' : esc(name) + ' wins';
    const why = gave ? (winner === st.viewer ? name + ' gave up.' : name + ' wins.') : s.reason;
    st.ended = true;
    const look = gave ? { mood: winner === st.viewer ? 'win' : 'loss', art: null } : UI.endLook(s, st.viewer);
    UI.openEnd({
      eyebrow: 'Friend match', title: head, why: esc(why),
      got: global.MosjesLiveReward.view(global.MosjesLiveReward.claim(Object.assign({}, match, { status: 'done' })), name),
      mood: look.mood, art: look.art,
      stats: [['Turns', String(s.turn)], ['KOs', s.players[st.viewer].ko.length + '–' + s.players[1 - st.viewer].ko.length]],
      buttons: '<button class="btn primary" data-do="rematch">Rematch</button><button class="btn" data-do="games">Friend games</button><button class="btn" data-do="home">Home</button>'
    }, Object.assign({ rematch: () => global.MosjesLiveActions.rematch(match) }, exits()));
  }
  UI.showEnd = function (stopped) { if (live) endSheet(); else base.end(stopped); };

  function giveUpSheet() {
    UI.openSheet('<h2>Give up?</h2><p>' + esc(them()) + ' wins this game.</p>' +
      '<div class="row"><button class="btn primary" data-do="keep">Keep playing</button><button class="btn" data-do="yes">Give up</button></div>', {
      keep: () => { UI.closeSheet(); UI.tick(); },
      yes: () => { UI.closeSheet(); Store.giveUp(live.id, UI.st.viewer).catch(() => UI.toast('That did not work. Try again.')); }
    }, { center: true });
  }

  /* In your menu during a friend match: leaving keeps the game waiting; giving up asks first. */
  UI.battleLeave = () => (live ? exits().games() : base.battleLeave());
  UI.battleActs = () => (!live ? base.battleActs() : [['log', 'Battle log', UI.openLog]].concat(live.match.status === 'playing' ? [['giveUp', 'Give up', giveUpSheet]] : []));

  global.MosjesLiveGame = { open, version, current: () => (live ? { id: live.id, moves: live.keys.length, halted: live.halted } : null) };
})(window, window.UI, window.MosjesEngine, window.Shell, window.MosjesSave, window.MosjesLiveRules, window.MosjesLiveStore);
