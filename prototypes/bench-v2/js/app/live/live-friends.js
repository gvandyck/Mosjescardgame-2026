/* Bench v2 friend match: the friend list on "Play a friend": everyone else who plays, who is online first.
   MosjesLiveFriends: watch(changed) → stop(); html(games) → the list; find(uid); online() → who is online now (js/app/me-friends.js). */
(function (global, Shell, L, Store) {
  'use strict';
  const esc = Shell.esc;
  let people = null, online = {}, watching = 0;   // two may watch at once: the friend screen and your menu

  function watch(changed) {
    if (!watching++) { people = null; online = {}; }
    const stops = [
      global.MosjesShare.watchList((list) => { people = list; changed(); }),
      Store.watchOnline((map) => { online = map; changed(); })
    ];
    /* Somebody who closes the game sends nothing: their dot goes out on the clock. */
    const t = global.setInterval(changed, 30000);
    return () => { watching--; stops.forEach((s) => s()); global.clearInterval(t); };
  }

  const list = () => L.friends(people || [], online, Date.now());
  const find = (uid) => list().find((f) => f.uid === uid) || null;

  const onlineNow = () => list().filter((f) => f.online);

  /* One button: Play when they asked you, else Invite (Invited while yours waits). */
  function button(f, invited, asked) {
    if (asked) return '<button class="btn primary" data-do="take" data-id="' + esc(asked.id) + '">Play</button>';
    return '<button class="btn' + (f.online && !invited ? ' primary' : '') + '" data-do="ask" data-id="' + esc(f.uid) + '"' +
      (invited ? ' disabled>Invited' : '>Invite') + '</button>';
  }
  function row(f, games) {
    const name = L.clean(f.name), me = Store.uid();
    const open = games.filter((m) => m.status === 'open' && m.players.length === 2);
    const invited = open.some((m) => m.players[0] === me && m.players[1] === f.uid);
    const asked = open.find((m) => m.players[0] === f.uid && m.players[1] === me);
    const pic = global.MosjesPics.friend(f.uid, name, '', f.look, 60000);
    return '<li class="live-row live-friend" data-friend="' + esc(f.uid) + '"' + (f.online ? ' data-online' : '') + '><div class="live-line">' + pic +
      '<span class="live-who"><b>' + esc(name) + '</b><small>' + (f.online ? 'Online' : 'Offline') + '</small></span><span class="live-btns">' +
      button(f, invited, asked) + '</span></div></li>';
  }

  function html(games) {
    if (!people) return '<p class="dmuted">Loading…</p>';
    const all = list();
    return all.length ? '<ul>' + all.map((f) => row(f, games || [])).join('') + '</ul>'
      : '<p class="dmuted">Nobody else plays yet.</p>';
  }

  global.MosjesLiveFriends = { watch, html, find, online: onlineNow };
})(window, window.Shell, window.MosjesLiveRules, window.MosjesLiveStore);
