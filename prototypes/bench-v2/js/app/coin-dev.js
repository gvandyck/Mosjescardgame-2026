/* Bench v2: the coin dev panel (coin sinks phase 0). A "Coins dev" button: your coins in and out per day, and everyone's
   last 7 days. On with ?dev or godmode, like the Market dev panel; online only for the accounts on the allowlist
   (admin switch on or off). A playtest tool, not a game screen. */
(function (global, Shell, Save) {
  'use strict';
  const ROUTES = ['dashboard', 'profile', 'slabs', 'store', 'market'];
  const flag = () => { try { return localStorage.getItem('mosjes.market.dev') === '1'; } catch (e) { return false; } };
  const on = () => (Save.mode !== 'cloud' || Save.cloud.onAdminList()) && (flag() || !!(global.MosjesGodmode && global.MosjesGodmode.on()));
  const days = () => global.MosjesSinks.ledger.shareDays;
  const reasons = (by) => Object.keys(by).sort((a, b) => Math.abs(by[b]) - Math.abs(by[a]))
    .map((r) => Shell.esc(r) + ' ' + (by[r] > 0 ? '+' : '') + by[r]).join(' · ') || 'nothing yet';
  let open = false, everyone = null;

  function level(me) {
    if (!global.MosjesLevel || !me.xp) return '';
    const v = global.MosjesLevel.info(me);
    return '<p class="mk-sub" data-coin-level><b>Level ' + v.level + '</b> · ' + v.into + ' / ' + v.need + ' XP (' + v.total + ' total)<br>' +
      'Duelist ' + v.split.duelist + '% · Trader ' + v.split.trader + '% · Collector ' + v.split.collector + '%' + (v.title ? ' · ' + Shell.esc(v.title) : '') + '</p>';
  }
  function body(me) {
    const s = global.MosjesLedger.sum(me.ledger, days());
    return level(me) + '<p class="mk-sub">You, last ' + days() + ' days: <b>+' + s.in + '</b> in · <b>−' + s.out + '</b> out</p>' +
      '<table><tr><th>Day</th><th>In</th><th>Out</th></tr>' +
      s.days.map((d) => '<tr><td>' + d.day.slice(5) + '</td><td>' + d.in + '</td><td>' + d.out + '</td></tr>').join('') + '</table>' +
      '<p class="mk-sub">' + reasons(s.by) + '</p>' +
      '<button class="btn small" data-coin="all">Everyone, ' + days() + ' days</button>' +
      (everyone ? (everyone.error ? '<p class="mk-sub">' + Shell.esc(everyone.error) + '</p>'
        : everyone.rows.map((r) => '<p class="mk-sub"><b>' + Shell.esc(r.name) + '</b> +' + r.in + ' · −' + r.out + '<br>' + reasons(r.by) + '</p>').join('')) : '');
  }
  function draw() {
    let el = document.getElementById('coin-dev');
    const me = ROUTES.indexOf(Shell.current()) >= 0 && Save.current() && on() && Save.me();
    if (!me) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('aside'); el.id = 'coin-dev'; el.setAttribute('aria-label', 'Coins dev panel'); document.body.appendChild(el); el.onclick = click; }
    el.className = open ? 'coin-dev glass' : 'coin-dev';
    el.innerHTML = open ? '<div class="mk-dev-hd"><b>Coins dev</b><button class="btn ghost small" data-coin="close" aria-label="Close">×</button></div>' + body(me)
      : '<button class="btn small" data-coin="open">Coins dev</button>';
  }
  async function click(ev) {
    const b = ev.target.closest('[data-coin]');
    if (!b) return;
    if (b.dataset.coin === 'all') {
      everyone = await global.MosjesLedgerShare.all().then((rows) => ({ rows }), () => ({ error: 'Not allowed, or the new rules are not deployed yet.' }));
    } else open = b.dataset.coin === 'open';
    draw();
  }
  global.addEventListener('hashchange', () => setTimeout(draw, 0));
  global.addEventListener('load', () => setTimeout(draw, 0));
  global.MosjesCoinDev = { on, draw };
})(window, window.Shell, window.MosjesSave);
