/* Bench v2: the friends in your menu (Gandalf, 25 Dec 2026: "Show Online Friends directly above by their account name";
   "clicking on them opens options: Challnge & Visit (their profile obvs)"; 26 Dec: Visit first, and "cancel from here by
   clicking the same button (challenge/cancel)"; 29 Dec: "you sure" before a challenge goes out). Who is online: js/app/live/live-friends.js.
   Only listens while the menu is open. MosjesMeFriends: start(changed), stop(), html(), tap(button, then). */
(function (global) {
  'use strict';
  const F = () => global.MosjesLiveFriends, Store = () => global.MosjesLiveStore;
  let end = null, open = '', asking = '';
  let redraw = () => {};
  const TWICE = 500;   // ms: the second click of a double click never undoes the first
  let last = 0;

  function start(changed) {
    redraw = changed;
    if (!Store() || !Store().ready()) return;
    const stops = [F().watch(changed), global.MosjesLiveWatch.listen(changed)];
    end = () => stops.forEach((s) => s());
  }
  function stop() { if (end) end(); end = null; open = ''; }

  const games = () => (global.MosjesLiveWatch && global.MosjesLiveWatch.games()) || [];
  const asks = (a, b) => games().filter((m) => m.status === 'open' && m.players[0] === a && m.players[1] === b);   // a challenged b
  function duo(f) {
    const me = Store().uid(), key = 'data-me-key="fight" data-me-fight="' + global.Shell.esc(f.uid) + '"';
    const word = asks(f.uid, me).length ? 'Play' : asks(me, f.uid).length ? 'Cancel' : 'Challenge';
    return '<div class="me-duo"><button type="button" class="btn" data-me-key="visit" data-me-visit="' + global.Shell.esc(f.uid) + '">Visit</button>' +
      '<button type="button" class="btn" ' + key + '>' + word + '</button></div>';
  }
  function row(f) {
    const name = global.MosjesLiveRules.clean(f.name), on = f.uid === open, id = global.Shell.esc(f.uid);
    return '<button type="button" class="me-item me-friend" data-me-key="' + id + '" data-me-friend="' + id + '" aria-expanded="' + on + '">' +
      global.MosjesPics.friend(f.uid, name, 'av-row', f.look, 60000) + '<span class="me-name">' + global.Shell.esc(name) + '</span><i class="me-dot" aria-hidden="true"></i></button>' + (on ? duo(f) : '');
  }
  function html() {
    const list = end ? F().online() : null;
    return '<a class="me-item" href="#friends" data-me-link data-me-key="all">Friends' + (list ? '<small>' + list.length + ' online</small>' : '') + '</a>' + (list || []).map(row).join('');
  }

  /* "You sure?" (Gandalf, 29 Dec 2026: "i keep misclicking"). The menu stays open behind it. The second click of a double
     click lands on whatever came or went under the mouse, so for half a second clicks do nothing. */
  function hush() {
    const eat = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    const on = ['mousedown', 'click'];   // mousedown: a double click selects a word of the title
    on.forEach((k) => global.addEventListener(k, eat, true));
    global.setTimeout(() => on.forEach((k) => global.removeEventListener(k, eat, true)), TWICE);
  }
  async function sure(name) {
    const answer = global.MosjesConfirm.open({ title: 'Challenge ' + name + '?', ok: 'Challenge' });
    hush();
    const yes = await answer;
    if (yes) hush();
    return yes;
  }

  async function fight(uid, then) {
    const f = F().find(uid), me = Store().uid(), ask = asks(uid, me)[0], mine = asks(me, uid), now = Date.now();
    if (!f || asking || now - last < TWICE) return;
    last = now;
    if (ask) { then(() => global.MosjesLiveActions.join(ask), true); return; }
    if (mine.length) {
      Promise.all(mine.map((m) => Store().cancel(m.id))).catch((e) => { console.warn('[live] cancel', e && e.code); global.UI.toast('That did not work.'); });
      return;
    }
    const name = global.MosjesLiveRules.clean(f.name);
    if (!(await sure(name))) return;
    last = Date.now();
    const theirs = asks(uid, me)[0];   // they asked you while you were thinking: that is the game
    if (theirs) { then(() => global.MosjesLiveActions.join(theirs), true); return; }
    if (asks(me, uid).length) return;
    asking = uid;
    const id = await global.MosjesLiveActions.invite({ uid, name: f.name.slice(0, 20) });
    asking = '';
    if (!id) return;
    global.UI.toast('Challenge sent to ' + name + '.');
  }
  /* A tap in the menu. → true when it was one of these. */
  function tap(b, then) {
    const d = b.dataset;
    if (d.meFriend) { open = open === d.meFriend ? '' : d.meFriend; redraw(); return true; }
    if (d.meVisit) { then(() => global.MosjesProfile.openFriend(d.meVisit), true); return true; }
    if (d.meFight) { fight(d.meFight, then); return true; }
    return false;
  }

  global.MosjesMeFriends = { start, stop, html, tap };
})(window);
