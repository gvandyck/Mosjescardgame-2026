/* Bench v2 Slab Market: the dev panel (playtests only). A small "Market dev" button bottom-left on the market screens,
   the Slab Vault and the dashboard; it opens: the market clock, +6 h, +1 day, next Monday, start Trending (the admin button),
   bots on/off, and reset the market on this device.
   On with ?dev (stays on for this device; ?dev=0 turns it off) or with godmode (js/app/godmode.js).
   Online (the shared market) only the admin sees it, and then it moves the market for EVERY friend (Gandalf, 3 Dec). */
(function (global, Shell) {
  'use strict';
  const KEY = 'mosjes.market.dev', HOUR = 3600e3;
  const q = new URLSearchParams(global.location.search);
  try { if (q.has('dev')) { if (q.get('dev') === '0') localStorage.removeItem(KEY); else localStorage.setItem(KEY, '1'); } } catch (e) { /* private mode */ }
  const online = () => global.MosjesSave.mode === 'cloud';
  const on = () => {
    if (online() && !global.MosjesSave.cloud.isAdmin()) return false;
    try { if (localStorage.getItem(KEY) === '1') return true; } catch (e) { /* ignore */ }
    return !!(global.MosjesGodmode && global.MosjesGodmode.on());
  };
  const ROUTES = ['market', 'market-deals', 'market-card', 'market-trades', 'market-history', 'market-swap', 'slabs', 'slab', 'slab-sell', 'dashboard', 'trader'];
  const M = () => global.MarketService;
  let open = false;

  function draw() {
    let el = document.getElementById('mk-dev');
    const show = on() && ROUTES.includes(Shell.current()) && M() && M().dev;
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('aside'); el.id = 'mk-dev'; el.setAttribute('aria-label', 'Market dev panel'); document.body.appendChild(el); el.onclick = click; el.onchange = () => {}; }
    if (!open) { el.className = 'mk-dev closed'; el.innerHTML = '<button class="btn small" data-dev="open">Market dev</button>'; return; }
    const st = M().dev.state(), now = M().now(), t = st.trending;
    const friends = global.MosjesMarketWorld ? global.MosjesMarketWorld.friends() : [];
    el.className = 'mk-dev glass';
    el.innerHTML = '<div class="mk-dev-hd"><b>Market dev' + (online() ? ' · shared' : '') + '</b><button class="btn ghost small" data-dev="close" aria-label="Close the dev panel">×</button></div>' +
      '<p class="mk-sub" data-dev-clock>' + new Date(now).toLocaleString('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' (Amsterdam)' +
      (st.offset ? ' · +' + Math.round(st.offset / HOUR) + ' h' : '') + '</p>' +
      '<div class="row"><button class="btn small" data-dev="h6">+6 h</button><button class="btn small" data-dev="d1">+1 day</button><button class="btn small" data-dev="mon">Next deals</button></div>' +
      '<div class="row"><select data-dev-friend aria-label="Friend to trend"><option value="">Random friend</option>' + friends.map((f) => '<option>' + Shell.esc(f) + '</option>').join('') + '</select>' +
      '<button class="btn small primary" data-dev="trend">Start Trending</button></div>' +
      (t && now < t.ends ? '<p class="mk-sub">Trending: ' + Shell.esc(t.friend) + '</p>' : '') +
      '<div class="row"><button class="btn small" data-dev="bots" aria-pressed="' + !!st.bots + '">Bots: ' + (st.bots ? 'on' : 'off') + '</button>' +
      '<button class="btn small" data-dev="reset">Reset market</button></div>' +
      (online() ? '<p class="mk-sub">Online: every button changes the market for all friends.</p>' : '');
  }
  async function click(ev) {
    const b = ev.target.closest('[data-dev]');
    if (!b) return;
    const k = b.dataset.dev, D = M().dev;
    if (k === 'open' || k === 'close') { open = k === 'open'; return draw(); }
    if (k === 'h6') await D.jump(6 * HOUR);
    if (k === 'd1') await D.jump(24 * HOUR);
    if (k === 'mon') await D.nextMonday();
    if (k === 'trend') await M().startTrending(document.querySelector('[data-dev-friend]').value || null);
    if (k === 'bots') await D.bots(!D.state().bots);
    if (k === 'reset') {
      const html = online() ? '<p>Prices, Heat, the clock and today’s deals start over for EVERY friend. Coins, slabs and listings stay.</p>'
        : '<p>Prices, deals, offers, listings and sales on this device start over. Your coins and slabs stay.</p>';
      if (!(await global.MosjesConfirm.open({ title: 'Reset the market?', html, ok: 'Reset' }))) return;
      await D.reset();
    }
    Shell.showNow(Shell.current());
    draw();
  }
  global.addEventListener('hashchange', () => setTimeout(draw, 0));
  global.addEventListener('load', () => setTimeout(draw, 0));
  global.MosjesMarketDev = { on, draw };
})(window, window.Shell);
