/* Bench v2: the friends in your menu (Gandalf, 25 Dec 2026: "Show Online Friends directly above by their account name";
   "clicking on them opens options: Challnge & Visit (their profile obvs)"). Who is online: js/app/live/live-friends.js.
   Only listens while the menu is open. MosjesMeFriends: start(changed), stop(), html(), tap(button, then). */
(function (global) {
  'use strict';
  const F = () => global.MosjesLiveFriends, Store = () => global.MosjesLiveStore;
  let end = null, open = '', asking = '';
  let redraw = () => {};
  const sent = new Set();   // challenged from this menu; the match list says so too, a moment later

  function start(changed) {
    redraw = changed;
    if (Store() && Store().ready()) end = F().watch(changed);
  }
  function stop() { if (end) end(); end = null; open = ''; sent.clear(); }

  const games = () => (global.MosjesLiveWatch && global.MosjesLiveWatch.games()) || [];
  const between = (a, b) => games().find((m) => m.status === 'open' && m.players[0] === a && m.players[1] === b);
  function duo(f) {
    const me = Store().uid(), key = 'data-me-key="fight" data-me-fight="' + global.Shell.esc(f.uid) + '"';
    const fight = between(f.uid, me) ? '<button type="button" class="btn" ' + key + '>Play</button>'
      : sent.has(f.uid) || between(me, f.uid) ? '<button type="button" class="btn" ' + key + ' disabled>Challenged</button>'
        : '<button type="button" class="btn" ' + key + '>Challenge</button>';
    return '<div class="me-duo">' + fight + '<button type="button" class="btn" data-me-key="visit" data-me-visit="' + global.Shell.esc(f.uid) + '">Visit</button></div>';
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

  async function fight(uid, then) {
    const f = F().find(uid), ask = between(uid, Store().uid());
    if (!f || asking) return;
    if (ask) { then(() => global.MosjesLiveActions.join(ask), true); return; }
    asking = uid;
    const id = await global.MosjesLiveActions.invite({ uid, name: f.name.slice(0, 20) });
    asking = '';
    if (!id) return;
    if (end) sent.add(uid);
    global.UI.toast('Challenge sent to ' + global.MosjesLiveRules.clean(f.name) + '.');
    redraw();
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
