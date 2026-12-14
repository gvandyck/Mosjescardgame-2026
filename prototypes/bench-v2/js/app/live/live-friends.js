/* Bench v2 friend match: the friend list on "Play a friend": everyone else who plays, who is online first.
   MosjesLiveFriends: watch(changed) → stop(); html(games) → the list; find(uid). */
(function (global, Shell, L, Store) {
  'use strict';
  const esc = Shell.esc;
  let people = null, online = {};

  function watch(changed) {
    people = null; online = {};
    const stops = [
      global.MosjesShare.watchList((list) => { people = list; changed(); }),
      Store.watchOnline((map) => { online = map; changed(); })
    ];
    /* Somebody who closes the game sends nothing: their dot goes out on the clock. */
    const t = global.setInterval(changed, 30000);
    return () => { stops.forEach((s) => s()); global.clearInterval(t); };
  }

  const list = () => L.friends(people || [], online, Date.now());
  const find = (uid) => list().find((f) => f.uid === uid) || null;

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
    const pic = global.MosjesPics ? global.MosjesPics.html(f.look, name, 'av-row') : '<span class="avatar av-row">' + esc(Shell.initials(name)) + '</span>';
    return '<li class="live-row live-friend" data-friend="' + esc(f.uid) + '"' + (f.online ? ' data-online' : '') + '><div class="live-line">' + pic +
      '<span class="live-who"><b>' + esc(name) + '</b><small>' + (f.online ? 'Online' : 'Offline') + '</small></span><span class="live-btns">' +
      button(f, invited, asked) + '</span></div></li>';
  }

  function html(games) {
    if (!people) return '<p class="dmuted">Loading…</p>';
    const all = list();
    return all.length ? '<ul>' + all.map((f) => row(f, games || [])).join('') + '</ul>'
      : '<p class="dmuted">Nobody else plays yet. Send a link.</p>';
  }

  global.MosjesLiveFriends = { watch, html, find };
})(window, window.Shell, window.MosjesLiveRules, window.MosjesLiveStore);
