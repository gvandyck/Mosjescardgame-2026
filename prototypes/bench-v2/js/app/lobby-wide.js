/* Bench v2: the desktop Home (handoff 08, 22 Dec 2026). Live since 7 Dec as the simpler desktop Lobby; the 22 Dec handoff
   gives it the hero, the showcase, and three cards under them: Daily challenge | Daily spin | Account worth.
   Desktop only (≥1100px); phones keep the old Lobby. MosjesLobbyWide.on() · .page(...) the whole grid · .glory(me) the
   showcase · .challenge(me) · .worth(me) the worth card (js/app/worth-chart.js, worth-log.js). */
(function (global, Shell, Save) {
  'use strict';
  const esc = Shell.esc;
  const wide = global.matchMedia ? global.matchMedia('(min-width: 1100px)') : null;
  const num = (n) => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const ART = (p) => (global.UI ? global.UI.ART_BASE : '../../') + p;
  const cards = () => (global.MOSJES_DECK && global.MOSJES_DECK.cards) || [];
  const cardById = (id) => cards().find((c) => c.id === id) || null;

  /* Your showcase: the featured slab, drawn by the game (holo on), on a blurred picture of its own card. */
  function glory(me) {
    const S = global.MosjesSlabs, s = S.featured();
    const q = (me.slabVault && me.slabVault.grading) || [], now = Date.now(), back = q.filter((g) => S.backAt(g) <= now).length;
    const head = '<h2 class="hm-card-title">Your showcase</h2>';
    if (!s) return '<section class="hm-card hm-show is-empty" data-glory>' + head + '<p class="hm-support">No slabs yet.</p>' +
      '<a class="btn" href="#slabs">Slab a card</a></section>';
    const c = cardById(s.cardId), bg = c && c.art ? '<img class="hm-show-art" src="' + esc(ART(c.art)) + '" alt="" aria-hidden="true">' : '';
    const bar = back ? '<div class="hm-grade-bar"><span class="hm-grade-text">' + back + ' back from grading</span>' +
        '<a class="hm-grade-btn" href="#slabs">See grade</a></div>'
      : q.length ? '<div class="hm-grade-bar"><span class="hm-grade-text">' + q.length + ' at the grader</span></div>' : '';
    return '<section class="hm-card hm-show" data-glory>' + bg + '<div class="hm-show-tint" aria-hidden="true"></div>' +
      '<div class="hm-show-light" aria-hidden="true"></div>' + head +
      '<button class="hm-slab" data-peek="' + esc(s.id) + '" aria-label="Look at your showcase slab">' + S.slab(s, { width: '330px', holo: true }) + '</button>' + bar + '</section>';
  }

  /* Daily challenge: 5 Eclipse packs fanned out, cut off by the card. Same rules as the challenge bar (rewards.js). */
  const FAN = [[162, 48, -12], [125, 32, -6], [88, 26, 0], [51, 32, 6], [14, 48, 12]];
  function challenge(me) {
    const R = global.MosjesRewards, wins = R.wins(me.daily.challenge, R.day(new Date())), done = wins >= R.CHALLENGE_WINS;
    const waiting = done && (me.packs[R.PACK] || 0) > 0;
    const href = waiting ? '#packs' : done ? '' : '#game/bot';
    const steps = '<span class="hm-steps" role="img" aria-label="' + wins + ' of ' + R.CHALLENGE_WINS + ' wins">' +
      Array.from({ length: R.CHALLENGE_WINS }, (x, i) => '<i' + (i < wins || done ? ' class="on"' : '') + '></i>').join('') + '</span>';
    const pack = global.MosjesEclipse ? global.MosjesEclipse.face(global.MosjesEclipse.config) : '';
    const fan = FAN.map((f) => '<span class="hm-pack" style="right:' + f[0] + 'px;top:' + f[1] + 'px;transform:rotate(' + f[2] + 'deg)">' + pack + '</span>').join('');
    const tag = href ? 'a' : 'section';
    return '<' + tag + ' class="hm-card hm-chal' + (done ? ' done' : '') + '" data-challenge' + (href ? ' href="' + href + '"' : '') + '>' +
      '<span class="hm-fan" aria-hidden="true">' + fan + '</span>' +
      '<div class="hm-chal-top"><h2 class="hm-card-title">Daily challenge</h2>' +
      '<p class="hm-big">' + R.CHALLENGE_PACKS + ' packs</p><p class="hm-support">Win ' + R.CHALLENGE_WINS + ' battles</p></div>' +
      '<div class="hm-chal-bot">' + steps + '<p class="hm-support"><b>' + (done ? R.CHALLENGE_WINS + ' of ' + R.CHALLENGE_WINS : wins + ' of ' + R.CHALLENGE_WINS) + '</b> wins</p></div></' + tag + '>';
  }

  /* Account worth: the total, the change and the timeline (no split here; the split stays in the Profile). */
  const Log = () => global.MosjesWorthLog;
  const sig = (w) => [global.MosjesWorth.ready(), global.MosjesWorth.complete(), w.total, w.slabs.coins, w.cards.coins, w.coins, JSON.stringify(Log().list())].join('|');
  const daysAgo = (day) => Math.max(1, Math.round((Date.parse(new Date().toLocaleDateString('en-CA')) - Date.parse(day)) / 86400000));
  function worth(me) {
    const w = global.MosjesWorth.of(me), ready = global.MosjesWorth.ready(), complete = global.MosjesWorth.complete();
    if (complete) Log().record(w.total);
    const log = Log().list();
    const diff = complete && log.length > 1 ? w.total - log[0][1] : 0, ago = diff ? daysAgo(log[0][0]) : 0;
    const price = (n) => (ready ? num(n) : '…');
    return '<a class="hm-card hm-worth" href="#profile" data-sig="' + esc(sig(w)) + '"><h2 class="hm-card-title">Account worth</h2>' +
      '<p class="hm-big">' + price(w.total) + '</p>' +
      (diff ? '<p class="hm-support ' + (diff > 0 ? 'up' : 'down') + '">' + (diff > 0 ? '▲ ' : '▼ ') + num(Math.abs(diff)) + ' in ' + ago + (ago === 1 ? ' day' : ' days') + '</p>' : '') +
      '<div class="hm-worth-line">' + global.MosjesWorthChart.html(log) + '</div></a>';
  }

  /* The whole desktop Home below the top bar and the trader banner. hero = the hero html (js/app/home-hero.js). */
  function page(hero, me) {
    return '<div class="home-grid">' + hero + glory(me) + challenge(me) +
      '<section class="hm-card hm-spin" data-wheel-box></section>' + worth(me) + '</div>';
  }

  /* Hover, focus or tap a day on the timeline: the card's title and number show that day (handoff 08: no tooltip).
     Leaving goes back to today. The day's text comes from its own tooltip markup (worth-chart.js). */
  function pointDay(el, ev) {
    const card = el.querySelector('.hm-worth'); if (!card) return;
    const day = ev.target.closest && ev.target.closest('.wc-day');
    const title = card.querySelector('.hm-card-title'), big = card.querySelector('.hm-big'), sub = card.querySelector('.hm-support');
    if (!card.dataset.today) card.dataset.today = JSON.stringify([title.textContent, big.textContent, sub ? sub.textContent : '']);
    const now = JSON.parse(card.dataset.today);
    if (!day) { title.textContent = now[0]; big.textContent = now[1]; if (sub) sub.textContent = now[2]; return; }
    const [date, value, change] = [...day.querySelectorAll('em small, em b')].map((n) => n.textContent);
    title.textContent = 'Worth on ' + (date === 'Today' ? 'today' : date);
    big.textContent = value;
    if (sub) sub.textContent = change || '';
  }

  /* The panel follows the numbers for as long as you are on the Home. */
  let stop = null;
  function follow(el) {
    if (stop) stop();
    el.onmouseover = (ev) => pointDay(el, ev);
    el.onmouseout = (ev) => { if (!ev.relatedTarget || !ev.relatedTarget.closest || !ev.relatedTarget.closest('.wc-day')) pointDay(el, ev); };
    el.onfocusin = (ev) => pointDay(el, ev);
    const again = () => {
      const box = Shell.current() === 'dashboard' && el.querySelector('.hm-worth');
      if (box && box.dataset.sig !== sig(global.MosjesWorth.of(Save.me()))) box.outerHTML = worth(Save.me());
    };
    const offWorth = global.MosjesWorth.follow(again), offLog = Log().follow(again);
    stop = () => { offWorth(); offLog(); };
  }

  /* Dragging the window across the desktop width: draw the Home that belongs to it. */
  if (wide && wide.addEventListener) wide.addEventListener('change', () => { if (Shell.current() === 'dashboard') Shell.showNow('dashboard'); });

  global.MosjesLobbyWide = { on: () => !!(wide && wide.matches), page, glory, challenge, worth, follow };
})(window, window.Shell, window.MosjesSave);
