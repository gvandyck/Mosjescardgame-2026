/* Bench v2 app shell: #play, "Play a friend" (Gandalf, 14 Dec 2026: Play = another player, both on their own phones).
   Make an invite and send its link; "Your games" lists every match you're in, so a paused one is picked up any time.
   An invite link is this page with ?play=<id>: after signing in you land here and are asked to join. */
(function (global, Shell, Save, L, Store, Game) {
  'use strict';
  const esc = Shell.esc, doc = global.document;
  const query = () => new URLSearchParams(global.location.search);
  let box = null, stop = null, games = null, broken = false, shown = '', invite = null, busy = false;
  const mine = new Set();   // your invites seen open: when one is taken while you look, the game opens

  /* ----- your deck, as your friend's phone gets it ----- */
  function deck() {
    const D = global.MosjesDeck;
    D.sync();
    const p = Save.me();
    if (Array.isArray(p.deck)) {
      const k = D.check(p);
      return k.ok ? { cards: D.counts(p), finishes: D.finishes ? D.finishes(p) : {}, size: k.size } : { reasons: k.reasons };
    }
    const s = (global.MOSJES_DECK.decks || []).find((d) => p.starterDeck && d.id === p.starterDeck.id);
    return s ? { cards: s.cards, finishes: {}, size: Object.values(s.cards).reduce((a, b) => a + b, 0) } : { reasons: ['You have no deck yet.'] };
  }
  function side() {
    const p = Save.me(), d = deck(), worn = p.flex && global.MosjesFlexShop ? global.MosjesFlexShop.worn(p) : {};
    if (d.reasons) return null;
    return { name: p.name, cards: d.cards, finishes: d.finishes,
      look: { sleeve: worn.sleeve || '', mat: worn.mat || '', pic: worn.pic || '', frame: worn.frame || '' } };
  }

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
    yours: (r, m) => 'Your turn · turn ' + m.turn, theirs: (r) => 'Waiting for ' + r.them, ready: () => 'Ready to play',
    invite: () => 'Nobody has joined yet', won: () => 'You won', lost: () => 'You lost', draw: () => 'A draw'
  };
  function row(m) {
    const r = L.row(m, Store.uid());
    const other = r.seat === 0 ? m.guest : m.host;
    const name = r.them || 'Invite';
    const pic = other && global.MosjesPics ? global.MosjesPics.html(other.look || {}, name, 'av-row') : '<span class="avatar av-row">?</span>';
    const btn = r.kind === 'invite'
      ? '<button class="btn primary" data-do="send" data-id="' + esc(m.id) + '">Send link</button><button class="btn ghost" data-do="cancel" data-id="' + esc(m.id) + '">Cancel</button>'
      : '<button class="btn' + (r.kind === 'yours' || r.kind === 'ready' ? ' primary' : '') + '" data-do="open" data-id="' + esc(m.id) + '">' +
        (r.kind === 'yours' || r.kind === 'ready' ? 'Play' : 'Look') + '</button>';
    return '<li class="live-row" data-kind="' + r.kind + '" data-id="' + esc(m.id) + '"><div class="live-line">' + pic +
      '<span class="live-who"><b>' + esc(name) + '</b><small>' + esc(WORDS[r.kind](r, m)) + '</small></span><span class="live-btns">' + btn + '</span></div>' +
      (r.kind === 'invite' && shown === m.id ? shareBox(m.id) : '') + '</li>';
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
    const me = Save.me(), d = deck(), head = global.MosjesHead.bar({ title: 'Play a friend', coins: me.coins });
    const all = games ? L.sort(games, Store.uid()) : [];
    const open = all.filter((m) => m.status !== 'done'), done = all.filter((m) => m.status === 'done').slice(0, 5);
    box.innerHTML = '<div class="shell-page live">' + head + inviteCard() +
      '<section class="glass live-box">' +
      (d.reasons ? '<p><b>Your deck can’t be played yet.</b> ' + d.reasons.map(esc).join(' ') + '</p><button class="btn primary" data-do="deck">Fix my deck</button>'
        : '<p>Send a friend a link. You both play on your own phone, with your own deck (' + d.size + ' cards).</p>' +
          '<button class="btn primary big" data-do="invite"' + (busy ? ' disabled' : '') + '>Invite a friend</button>') +
      '</section><section class="glass live-box"><h3>Your games</h3>' +
      (broken ? '<p class="dmuted">Your games did not load. Check your connection.</p>' : !games ? '<p class="dmuted">Loading…</p>'
        : open.length + done.length ? '<ul>' + open.concat(done).map(row).join('') + '</ul>' : '<p class="dmuted">No games yet.</p>') +
      '</section></div>';
  }

  /* ----- what you tap ----- */
  function newInvite() {
    const s = side();
    if (!s || busy) return;
    busy = true; draw();
    Store.create(s).then((id) => { shown = id; mine.add(id); })
      .catch((e) => { console.warn('[live] invite', e && e.code); global.UI.toast('The invite could not be made.'); })
      .then(() => { busy = false; draw(); });
  }
  function join() {
    const s = side(), m = invite && invite.match;
    if (!m) return;
    if (!s) { global.UI.toast('Fix your deck first.'); return; }
    if (busy) return;
    busy = true;
    Store.join(m, s).then(() => Store.get(m.id)).then((now) => { invite = null; dropParam(); busy = false; if (!now || !Game.open(now)) draw(); })
      .catch((e) => { console.warn('[live] join', e && e.code); busy = false; invite = { note: 'That game isn’t open any more.' }; draw(); });
  }
  function copy(id) {
    const c = global.navigator.clipboard;
    (c ? c.writeText(link(id)) : Promise.reject(new Error('no clipboard')))
      .then(() => global.UI.toast('Link copied'), () => global.UI.toast('Hold the link to copy it'));
  }
  const ACTIONS = {
    invite: newInvite, join,
    notNow: () => { invite = null; dropParam(); draw(); },
    deck: () => global.MosjesCollection.editDeck(),
    send: (id) => { shown = shown === id ? '' : id; draw(); },
    cancel: (id) => { mine.delete(id); Store.cancel(id).catch(() => global.UI.toast('That did not work.')); },
    share: (id) => { global.navigator.share({ text: 'Play MOSJES with me', url: link(id) }).catch(() => {}); },
    copy,
    open: (id) => { const m = (games || []).find((x) => x.id === id); if (m) Game.open(m); }
  };

  /* The list changed. An invite of yours that was just taken opens at once. */
  function arrived(list) {
    games = list; broken = false;
    const taken = list.find((m) => mine.has(m.id) && m.status === 'playing' && m.joinedAt);
    list.forEach((m) => { if (m.status === 'open') mine.add(m.id); });
    if (taken && Shell.current() === 'play') { mine.delete(taken.id); if (Game.open(taken)) return; }
    draw();
  }

  /* An invite link was opened: what is it? */
  function readInvite(id) {
    invite = { id };
    Store.get(id).then((m) => {
      if (!m) invite = { note: 'That game isn’t open any more.' };
      else if (m.players.indexOf(Store.uid()) >= 0 && m.status === 'open') { invite = null; shown = m.id; dropParam(); }
      else if (m.players.indexOf(Store.uid()) >= 0) { invite = null; dropParam(); if (Game.open(m)) return; }
      else invite = { id, match: m };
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
    stop = Store.mine(arrived, () => { broken = true; draw(); });
  }
  function leave() { if (stop) stop(); stop = null; box = null; shown = ''; }

  Shell.route('play', { render, leave, needsPlayer: true });
  global.MosjesPlayLive = { start() { Shell.go('play'); } };

  /* Opened by an invite link: once you're signed in and on Home, go to the invite. */
  let sent = false;
  new global.MutationObserver(() => {
    if (sent || doc.body.dataset.route !== 'dashboard' || !query().get('play')) return;
    sent = true;
    Shell.go('play');
  }).observe(doc.body, { attributes: true, attributeFilter: ['data-route'] });
})(window, window.Shell, window.MosjesSave, window.MosjesLiveRules, window.MosjesLiveStore, window.MosjesLiveGame);
