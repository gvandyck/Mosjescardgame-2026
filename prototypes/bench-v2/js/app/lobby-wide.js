/* Bench v2: the simpler desktop Lobby (Gandalf, 7 Dec 2026: "1 slab showed in glory, and the wheel below it" + an
   account worth "line" for motivation). Live since 7 Dec. Desktop only, phones keep the old Lobby.
   MosjesLobbyWide.on() · .glory(me) the showcase slab · .worth(me) the worth panel, with one point a day
   (js/app/worth-log.js). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const wide = global.matchMedia ? global.matchMedia('(min-width: 1100px)') : null;
  const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  function glory(me) {
    const S = global.MosjesSlabs, s = S.featured();
    const q = (me.slabVault && me.slabVault.grading) || [], now = Date.now(), back = q.filter((g) => S.backAt(g) <= now).length;
    const grader = back ? '<a class="dglory-grader back" href="#slabs">' + back + ' back from grading!</a>'
      : q.length ? '<a class="dglory-grader" href="#slabs">' + q.length + ' at the grader</a>' : '';
    if (!s) return '<section class="glass dglory empty"><p class="eyebrow">Your showcase</p><p>No slabs yet.</p><a class="btn" href="#slabs">Slab a card</a>' + grader + '</section>';
    return '<section class="glass dglory"><div class="dglory-hd"><p class="eyebrow">Your showcase</p>' + grader + '</div>' +
      '<button class="dglory-slab" data-peek="' + esc(s.id) + '" aria-label="Look at your showcase slab">' + S.slab(s, { width: 'var(--glory-w)', holo: true }) + '</button></section>';
  }

  /* Until the prices are in (js/app/profile-worth.js ready) the slab and total numbers are '…'. A history point is only
     written for a complete number. */
  const Log = () => global.MosjesWorthLog;
  const sig = (w) => [global.MosjesWorth.ready(), global.MosjesWorth.complete(), w.total, w.slabs.coins, w.cards.coins, w.coins, JSON.stringify(Log().list())].join('|');
  const daysAgo = (day) => Math.max(1, Math.round((Date.parse(new Date().toLocaleDateString('en-CA')) - Date.parse(day)) / 86400000));
  function worth(me) {
    const w = global.MosjesWorth.of(me), ready = global.MosjesWorth.ready(), complete = global.MosjesWorth.complete();
    if (complete) Log().record(w.total);
    const log = Log().list();
    const diff = complete && log.length > 1 ? w.total - log[0][1] : 0, ago = diff ? daysAgo(log[0][0]) : 0;
    const price = (n) => (ready ? num(n) : '…');
    const line = global.MosjesMarketUI.spark(log.map((x) => [Date.parse(x[0]), x[1]]), 600, 90);
    const part = (label, n) => '<span><small>' + label + '</small><b>' + n + '</b></span>';
    return '<a class="glass dworth" href="#profile" data-sig="' + esc(sig(w)) + '"><div class="dworth-n"><p class="eyebrow">Account worth</p>' +
      '<p class="dworth-big">' + global.MosjesTopBar.COIN + price(w.total) + '</p>' +
      (diff ? '<p class="dworth-diff ' + (diff > 0 ? 'up' : 'down') + '">' + (diff > 0 ? '▲ ' : '▼ ') + num(Math.abs(diff)) + ' in ' + ago + (ago === 1 ? ' day' : ' days') + '</p>' : '') + '</div>' +
      '<div class="dworth-line">' + line + '<div class="dworth-parts">' + part('Slabs', price(w.slabs.coins)) + part('Cards', num(w.cards.coins)) + part('Coins', num(w.coins)) + '</div></div></a>';
  }

  /* The panel follows the numbers for as long as you are on the Lobby. */
  let stop = null;
  function follow(el) {
    if (stop) stop();
    const again = () => {
      const box = Shell.current() === 'dashboard' && el.querySelector('.dworth');
      if (box && box.dataset.sig !== sig(global.MosjesWorth.of(Save.me()))) box.outerHTML = worth(Save.me());
    };
    const offWorth = global.MosjesWorth.follow(again), offLog = Log().follow(again);
    stop = () => { offWorth(); offLog(); };
  }

  /* Dragging the window across the desktop width: draw the Lobby that belongs to it. */
  if (wide && wide.addEventListener) wide.addEventListener('change', () => { if (Shell.current() === 'dashboard') Shell.showNow('dashboard'); });

  global.MosjesLobbyWide = { on: () => !!(wide && wide.matches), glory, worth, follow };
})(window, window.Shell, window.MosjesSave);
