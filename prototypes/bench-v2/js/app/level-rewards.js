/* Bench v2: the reward track as a list (22 Dec 2026): levels 5 to 50, your level in the middle when it opens.
   Opened from the level line (Play) and the level card (Profile): any element with data-lvl-open.
   Three looks: got it (paid), the next one (with "1,200 XP to go"), later (darker). A mat with no art yet says "Coming soon".
   Draws only: the numbers come from js/app/level.js and js/app/level-reward.js. Looks: css/screens/level.css. */
(function (G) {
  'use strict';
  const doc = G.document;
  const esc = (s) => G.Shell.esc(s);
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  /* One row: the track line e, and its look. */
  function row(p, e, lvl, nextLevel, v) {
    const R = G.MosjesLevelRules, given = G.MosjesLevelReward.givenOf(p);
    const paid = e.mat ? !!given['mat:' + e.mat] : !!(given['coins:' + e.level] || given['packs:' + e.level]);
    const look = e.level === nextLevel ? 'next' : (e.level <= lvl ? 'got' : 'later');
    const now = e.level === lvl ? ' lvr-now' : '';
    /* Three fixed parts: the level, the reward, and one status (Got it / Coming soon / XP to go) that sits in its own place. */
    let body, status = '';
    if (e.mat) {
      const ready = G.MosjesPics.matReady(e.mat);
      body = '<div class="lvr-mat">' + (ready ? '<img src="' + esc(G.MosjesPics.art(e.mat)) + '" alt="" draggable="false">' : '') +
        '<span class="lvr-name">' + esc(e.name || e.mat) + '</span></div>';
      status = ready ? (paid ? 'Got it' : '') : 'Coming soon';
    } else {
      body = '<div class="lvr-small"><span class="lvr-name">' + esc(G.MosjesLevelReward.label(e)) + '</span></div>';
      status = paid ? 'Got it' : '';
    }
    let end = status ? '<small class="lvr-end">' + status + '</small>' : '';
    if (look === 'next') end = '<small class="lvr-end lvr-togo">' + num(R.toReach(e.level) - v.total) + ' XP to go</small>';
    return '<li class="lvr-row lvr-' + look + now + '" data-level="' + e.level + '"><b class="lvr-lvl">Level ' + e.level + '</b>' + body + end + '</li>';
  }

  /* The whole list as HTML, for p. */
  function list(p) {
    const v = G.MosjesLevel.info(p), track = G.MosjesSinks.levelTrack || [];
    const nxt = G.MosjesLevelReward.next(p), nextLevel = nxt ? nxt.level : -1;
    return '<ol class="lvr-list">' + track.map((e) => row(p, e, v.level, nextLevel, v)).join('') + '</ol>';
  }

  function close() { const el = doc.getElementById('lvl-rewards'); if (el) el.remove(); }

  function open() {
    const Save = G.MosjesSave;
    if (!Save || !Save.current || !Save.current()) return;
    close();
    const p = Save.me(), v = G.MosjesLevel.info(p);
    const el = doc.createElement('div');
    el.id = 'lvl-rewards';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Rewards');
    el.innerHTML = '<div class="lvr-box"><header class="lvr-head"><span class="lvl-kicker">Rewards</span><b>Level ' + v.level + '</b>' +
      '<small>' + num(v.into) + ' of ' + num(v.need) + ' XP</small></header>' + list(p) +
      '<button class="btn quiet lvr-close" type="button">Close</button></div>';
    const shut = () => close();
    el.querySelector('.lvr-close').onclick = shut;
    el.onkeydown = (ev) => { if (ev.key === 'Escape') shut(); };
    doc.body.appendChild(el);
    const now = el.querySelector('.lvr-now');
    /* Your level goes to the middle of the screen (the overlay is the scroll box, so scroll it directly). */
    if (now) el.scrollTop = now.offsetTop - (el.clientHeight - now.offsetHeight) / 2;
    el.querySelector('.lvr-close').focus({ preventScroll: true });
  }

  /* One click listener for every level line and card on the page. */
  doc.addEventListener('click', (ev) => {
    const hit = ev.target && ev.target.closest ? ev.target.closest('[data-lvl-open]') : null;
    if (!hit) return;
    ev.preventDefault();
    open();
  });

  G.MosjesLevelRewards = { open, close, list };
})(window);
