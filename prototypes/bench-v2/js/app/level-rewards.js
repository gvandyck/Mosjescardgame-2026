/* Bench v2: the reward track as ONE horizontal strip of small icons (23 Dec 2026): levels 5 to 75, your level in view when it opens.
   Opened from the level line (Play) and the level card (Profile): any element with data-lvl-open.
   Icons: a playmat = its art, coins = a coin with the amount, Duure packs = a pack with the count, an Auto opener speed = a label.
   Looks: reached levels in full colour, your level with a soft glow, later levels dimmed. Phone: a native side scroll (touch);
   desktop: the mouse wheel and arrow buttons. Draws only: the numbers come from js/app/level.js and js/app/level-reward.js.
   Looks: css/screens/level.css. */
(function (G) {
  'use strict';
  const doc = G.document;
  const esc = (s) => G.Shell.esc(s);
  const num = (n) => String(Math.max(0, Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const reduce = () => !!(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const COIN = '<svg class="lvr-ico" data-ico="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="currentColor"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.6"/></svg>';
  const PACK = '<svg class="lvr-ico" data-ico="pack" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor"/><path d="M4 9h16" stroke="rgba(0,0,0,.3)" stroke-width="1.6"/></svg>';
  const FAST = '<svg class="lvr-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l9 6-9 6zM12 6l9 6-9 6z" fill="currentColor"/></svg>';
  const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="%D" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* The other rewards of a line, as a small tag on its tile: a gold coin or a gold pack, then how many (level 70: a display case + 7 packs + 5x). */
  function tags(e, primary) {
    const t = [];
    if (primary !== 'coins' && e.coins) t.push(COIN + num(e.coins));
    if (primary !== 'packs' && e.packs) t.push(PACK + '×' + num(e.packs));
    return t.length ? '<small class="lvr-tag">' + t.join('') + '</small>' : '';
  }

  /* The icon tile of the track line e: its first reward is the picture (a playmat, coins, packs or a speed). */
  function tile(e) {
    if (e.case) {   // a display case; with a playmat on the same level they share the tile
      const box = '<img src="' + esc('img/case/' + e.case + '-s.webp') + '" alt="" draggable="false">';
      const mat = e.mat && G.MosjesPics.matReady(e.mat) ? '<img src="' + esc(G.MosjesPics.art(e.mat)) + '" alt="" draggable="false">' : '';
      return { cls: 'lvr-case' + (mat ? ' lvr-duo' : ''), html: mat + box + tags(e, 'case') };
    }
    if (e.mat) {
      const ready = G.MosjesPics.matReady(e.mat);
      return { cls: 'lvr-mat' + (ready ? '' : ' lvr-soon'),
        html: (ready ? '<img src="' + esc(G.MosjesPics.art(e.mat)) + '" alt="" draggable="false">' : '<i class="lvr-dot"></i>') + tags(e, 'mat') };
    }
    if (e.coins) return { cls: 'lvr-coins', html: COIN + '<b>' + num(e.coins) + '</b>' + tags(e, 'coins') };
    if (e.packs) return { cls: 'lvr-packs', html: PACK + '<b>×' + e.packs + '</b>' + tags(e, 'packs') };
    return { cls: 'lvr-none', html: '<i class="lvr-dot"></i>' };
  }

  /* One level: the icon, its level number under it (small), and the full reward text for screen readers. */
  function item(e, lvl) {
    const t = tile(e), look = e.level === lvl ? ' lvr-got lvr-now' : (e.level < lvl ? ' lvr-got' : ' lvr-later');
    const soon = e.mat && !G.MosjesPics.matReady(e.mat) ? ' (coming soon)' : '';
    return '<li class="lvr-item' + look + '" data-level="' + e.level + '">' +
      '<span class="lvr-sr">Level ' + e.level + ': ' + esc(G.MosjesLevelReward.label(e) + soon) + '</span>' +
      '<span class="lvr-tile ' + t.cls + '" aria-hidden="true">' + t.html + '</span>' +
      (e.speed ? '<span class="lvr-spd" aria-hidden="true">' + FAST + '<b>' + esc(e.speed) + '</b></span>' : '') +
      '<small class="lvr-num" aria-hidden="true">' + e.level + '</small></li>';
  }

  /* Under the strip: the next reward and how much XP to go (or nothing when you have it all). */
  function caption(nxt, v) {
    if (!nxt) return '<div class="lvr-next glass"><span>Every reward on the track is yours.</span></div>';
    const togo = G.MosjesLevelRules.toReach(nxt.level) - v.total;
    return '<div class="lvr-next glass"><span>' + esc(nxt.text) + '</span> <small class="lvr-togo">' + num(togo) + ' XP to go</small></div>';
  }

  /* The whole strip as HTML, for p. */
  function list(p) {
    const v = G.MosjesLevel.info(p), track = G.MosjesSinks.levelTrack || [];
    const nxt = G.MosjesLevelReward.next(p);
    return '<div class="lvr-strip">' +
      '<button class="lvr-arrow" type="button" data-dir="-1" aria-label="Earlier levels">' + CHEV.replace('%D', 'M15 5l-7 7 7 7') + '</button>' +
      '<div class="lvr-track" tabindex="0" aria-label="Reward track, levels 5 to 75"><ol class="lvr-line">' +
      track.map((e) => item(e, v.level)).join('') + '</ol></div>' +
      '<button class="lvr-arrow" type="button" data-dir="1" aria-label="Later levels">' + CHEV.replace('%D', 'M9 5l7 7-7 7') + '</button>' +
      '</div>' + caption(nxt, v);
  }

  function close() { const el = doc.getElementById('lvl-rewards'); if (el) el.remove(); }

  /* Your level goes to the middle of the strip, with no animation: it is already there when the track opens. */
  function centre(track, now) {
    const d = now.getBoundingClientRect().left - track.getBoundingClientRect().left;
    track.scrollLeft += d - (track.clientWidth - now.offsetWidth) / 2;
  }

  /* Wheel (desktop), arrow buttons and arrow keys move the strip sideways; the phone swipes it natively. */
  function wire(el) {
    const track = el.querySelector('.lvr-track');
    track.addEventListener('wheel', (ev) => {
      if (Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) return;
      ev.preventDefault();
      track.scrollLeft += ev.deltaY;
    }, { passive: false });
    track.addEventListener('keydown', (ev) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      track.scrollBy({ left: ev.key === 'ArrowLeft' ? -80 : 80, behavior: reduce() ? 'auto' : 'smooth' });
    });
    el.querySelectorAll('.lvr-arrow').forEach((b) => b.addEventListener('click', () => {
      track.scrollBy({ left: (+b.dataset.dir) * Math.round(track.clientWidth * 0.7), behavior: reduce() ? 'auto' : 'smooth' });
    }));
  }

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
      '<button class="btn primary lvr-close" type="button">Leave</button></div>';
    const shut = () => close();
    el.querySelector('.lvr-close').onclick = shut;
    el.onkeydown = (ev) => { if (ev.key === 'Escape') shut(); };
    doc.body.appendChild(el);
    wire(el);
    const track = el.querySelector('.lvr-track'), now = el.querySelector('.lvr-now');
    if (now) centre(track, now);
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
