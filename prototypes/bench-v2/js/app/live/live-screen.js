/* Bench v2 app shell: #play, "Play a friend" (Gandalf, 14 Dec 2026: Play = another player, both on their own phones).
   Invite a friend from the list, or send a link; "Your games" lists every match you're in, so a paused one is picked
   up any time. An invite link is this page with ?play=<id>: after signing in you land here and are asked to join. */
(function (global, Shell, Save, L, Store, Game, Side, Actions, Friends) {
  'use strict';
  const esc = Shell.esc, doc = global.document;
  const query = () => new URLSearchParams(global.location.search);
  let box = null, stops = [], games = null, broken = false, shown = '', invite = null, busy = false, past = false;   // past: History is open

  /* ----- the invite link ----- */
  const link = (id) => global.location.origin + global.location.pathname + '?' + (query().has('emulator') ? 'emulator&' : '') + 'play=' + id;
  function dropParam() {
    const u = new URL(global.location.href);
    u.searchParams.delete('play');
    global.history.replaceState(global.history.state, '', u.pathname + u.search + u.hash);
  }
  function shareBox(id) {
    const url = link(id), text = 'Play MOSJES with me: ' + url;
    return '<div class="live-share"><input readonly value="' + esc(url) + '" aria-label="Invite link">' +
      (global.navigator.share ? '<button class="btn primary" data-do="share" data-id="' + esc(id) + '">Send</button>' : '') +
      '<a class="btn' + (global.navigator.share ? '' : ' primary') + '" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">WhatsApp</a>' +
      '<button class="btn" data-do="copy" data-id="' + esc(id) + '">Copy link</button></div>';
  }

  /* ----- the page ----- */
  const WORDS = {
    asked: (r, m) => (L.isRematch(m.id) ? 'Wants a rematch' : 'Wants to play you'),
    yours: (r, m) => 'Your turn · turn ' + m.turn, theirs: (r) => 'Waiting for ' + r.them, ready: () => 'Ready to play',
    invite: (r, m) => (m.toName ? 'Invited, not joined yet' : 'Nobody has joined yet'), won: () => 'You won', lost: () => 'You lost', draw: () => 'A draw'
  };
  function row(m) {
    const r = L.row(m, Store.uid());
    const other = r.seat === 0 ? m.guest : m.host;
    const name = r.them || 'Link invite';
    const uid = m.players[1 - r.seat], Pics = global.MosjesPics;
    const pic = uid ? Pics.friend(uid, name, '', other && other.look, 60000) : Pics.html({}, '?');
    const byLink = r.kind === 'invite' && !m.toName;
    const cancel = (label) => '<button class="btn ghost" data-do="cancel" data-id="' + esc(m.id) + '">' + label + '</button>';
    const play = r.kind === 'yours' || r.kind === 'ready';
    const btn = r.kind === 'asked' ? '<button class="btn primary" data-do="take" data-id="' + esc(m.id) + '">Play</button>' + cancel('Decline')
      : r.kind === 'invite'
        ? (byLink && shown !== m.id ? '<button class="btn primary" data-do="send" data-id="' + esc(m.id) + '">Send link</button>' : '') + cancel('Cancel')
        : (m.status === 'playing' ? '<button class="btn live-leave" data-do="leave" data-id="' + esc(m.id) + '">Leave</button>' : '') +
          '<button class="btn' + (play ? ' primary' : '') + '" data-do="open" data-id="' + esc(m.id) + '">' + (play ? 'Play' : 'Look') + '</button>';
    return '<li class="live-row" data-kind="' + r.kind + '" data-id="' + esc(m.id) + '"><div class="live-line">' + pic +
      '<span class="live-who"><b>' + esc(name) + '</b><small>' + esc(WORDS[r.kind](r, m)) + '</small></span><span class="live-btns">' + btn + '</span></div>' +
      (byLink && shown === m.id ? shareBox(m.id) : '') + '</li>';
  }

  function inviteCard() {
    if (!invite) return '';
    const m = invite.match;
    if (!m) return '<section class="glass live-box live-invite"><p>' + esc(invite.note || 'Opening the invite…') + '</p>' +
      (invite.note ? '<button class="btn" data-do="notNow">OK</button>' : '') + '</section>';
    return '<section class="glass live-box live-invite"><p class="eyebrow">Invite</p><h2>' + esc(L.clean(m.host.name)) + ' wants to play you</h2>' +
      '<div class="live-actions"><button class="btn primary big" data-do="join">Play</button><button class="btn" data-do="notNow">Not now</button></div></section>';
  }

  function draw() {
    if (!box || Shell.current() !== 'play') return;
    const me = Save.me(), d = Side.deck(), head = global.MosjesHead.bar({ title: 'Play a friend', coins: me.coins });
    const all = games ? L.sort(games, Store.uid()) : [];
    const open = all.filter((m) => m.status !== 'done'), done = all.filter((m) => m.status === 'done').slice(0, 5);
    box.innerHTML = '<div class="shell-page live">' + head + inviteCard() +
      '<section class="glass live-box">' +
      (d.reasons ? '<p><b>Your deck can’t be played yet.</b> ' + d.reasons.map(esc).join(' ') + '</p><button class="btn primary" data-do="deck">Fix my deck</button>'
        : '<h3>Friends</h3><p>A win pays ' +
          global.MosjesLivePay.COINS.win + ' coins and a pack.</p>' + Friends.html(games) +
          '<button class="btn" data-do="invite"' + (busy ? ' disabled' : '') + '>Invite by link</button>') +
      '</section>' + (!broken && !open.length && done.length ? '' : '<section class="glass live-box"><h3>Your games</h3>' +
      (broken ? '<p class="dmuted">Your games did not load. Check your connection.</p>' : !games ? '<p class="dmuted">Loading…</p>'
        : open.length ? '<ul>' + open.map(row).join('') + '</ul>' : '<p class="dmuted">No games yet.</p>') + '</section>') +
      history(done) + '</div>';
  }
  /* Finished games: their own card, closed until you click it (Gandalf, 2 Jan 2027: "history and collapsed card"). */
  function history(done) {
    if (broken || !done.length) return '';
    return '<section class="glass live-box live-past"><h3><button type="button" class="live-fold" data-do="history" aria-expanded="' + past + '">History</button></h3>' +
      (past ? '<ul>' + done.map(row).join('') + '</ul>' : '') + '</section>';
  }
  function fold() { past = !past; draw(); const b = box && box.querySelector('.live-fold'); if (b) b.focus({ preventScroll: true }); }

  /* ----- what you tap ----- */
  function newInvite() {
    const s = Side.side();
    if (!s || busy) return;
    busy = true; draw();
    Store.create(s).then((id) => { shown = id; })
      .catch((e) => { console.warn('[live] invite', e && e.code); global.UI.toast('The invite could not be made.'); })
      .then(() => { busy = false; draw(); });
  }
  /* The invite of the link you opened. */
  function join() {
    const m = invite && invite.match;
    if (!m) return;
    Actions.join(m).then((ok) => { invite = null; dropParam(); if (!ok) draw(); });
  }
  const byId = (id) => (games || []).find((x) => x.id === id);
  function copy(id) {
    const c = global.navigator.clipboard;
    (c ? c.writeText(link(id)) : Promise.reject(new Error('no clipboard')))
      .then(() => global.UI.toast('Link copied'), () => global.UI.toast('Hold the link to copy it'));
  }
  /* Leave a running game from the list (Gandalf, 2 Jan 2027): the same as Give up in the match, and it asks first. */
  async function leaveGame(id) {
    const m = byId(id);
    if (!m) return;
    const early = m.turn < global.MosjesLivePay.EARLY_TURN;
    const yes = await global.MosjesConfirm.open({ title: 'Leave this game?', ok: 'Leave', cancel: 'Keep playing', safe: true,
      html: '<p>' + (early ? 'It only just started, so nothing counts.' : esc(L.row(m, Store.uid()).them) + ' wins this game.') + '</p>' });
    if (yes) Store.giveUp(id, L.seat(m, Store.uid())).catch(() => global.UI.toast('That did not work. Try again.'));
  }
  const ACTIONS = {
    invite: newInvite, join,
    ask: (uid) => { const f = Friends.find(uid); if (f) Actions.invite({ uid: f.uid, name: f.name.slice(0, 20) }); },
    take: (id) => { const m = byId(id); if (m) Actions.join(m); },
    notNow: () => { invite = null; dropParam(); draw(); },
    deck: () => global.MosjesCollection.editDeck(),
    send: (id) => { shown = id; draw(); },
    cancel: (id) => { Store.cancel(id).catch(() => global.UI.toast('That did not work.')); },
    share: (id) => { global.navigator.share({ text: 'Play MOSJES with me', url: link(id) }).catch(() => {}); },
    copy, leave: leaveGame, history: fold,
    open: (id) => { const m = byId(id); if (m) Game.open(m); }
  };

  function arrived(list) { games = list; broken = false; draw(); }

  /* An invite link was opened: what is it? */
  function readInvite(id) {
    invite = { id };
    Store.get(id).then((m) => {
      if (!m) invite = { note: 'That game isn’t open any more.' };
      else if (m.players[0] === Store.uid() && m.status === 'open') { invite = null; shown = m.id; dropParam(); }
      else if (m.status === 'open') invite = { id, match: m };
      else if (m.players.indexOf(Store.uid()) >= 0) { invite = null; dropParam(); if (Game.open(m)) return; }
      else invite = { note: 'That game isn’t open any more.' };
      draw();
    }).catch(() => { invite = { note: 'The invite did not load. Check your connection.' }; draw(); });
  }

  function render(el) {
    box = el;
    if (!Store.ready()) {
      el.innerHTML = '<div class="shell-page live">' + global.MosjesHead.bar({ title: 'Play a friend', coins: Save.me().coins }) +
        '<section class="glass live-box"><p>Playing a friend needs the online game: sign in with Google.</p></section></div>';
      return;
    }
    games = null; broken = false;
    el.onclick = (ev) => {
      const b = ev.target.closest('[data-do]');
      if (b && ACTIONS[b.dataset.do]) ACTIONS[b.dataset.do](b.dataset.id);
    };
    const id = query().get('play');
    if (id) readInvite(id); else invite = null;
    draw();
    stops = [Friends.watch(draw), Store.mine(arrived, () => { broken = true; draw(); })];
  }
  function leave() { stops.forEach((s) => s()); stops = []; box = null; shown = ''; past = false; }

  Shell.route('play', { render, leave, needsPlayer: true });

  /* Opened by an invite link: once you're signed in and on Home, go to the invite. */
  let sent = false;
  new global.MutationObserver(() => {
    if (sent || doc.body.dataset.route !== 'dashboard' || !query().get('play')) return;
    sent = true;
    Shell.go('play');
  }).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
})(window, window.Shell, window.MosjesSave, window.MosjesLiveRules, window.MosjesLiveStore, window.MosjesLiveGame,
  window.MosjesLiveSide, window.MosjesLiveActions, window.MosjesLiveFriends);
